import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { buildIndex, parseChangelog, parseCompatibility, parseFrontmatter, writeIndex } from './build-index.mjs';

const REPO = join(import.meta.dirname, '..');

const base = () => ({
  '.claude-plugin/marketplace.json': JSON.stringify({
    name: 'market',
    owner: { name: 'someone', url: 'https://github.com/someone' },
    plugins: [{ name: 'a', source: './plugins/a' }],
  }),
  'plugins/a/.claude-plugin/plugin.json': JSON.stringify({ name: 'a', version: '1.0.0', description: 'A' }),
});
const component = (name) => `---\nname: ${name}\ndescription: Does it\n---\n# Title\n`;

function fixture(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'build-index-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}
const frontmatter = (yaml) => parseFrontmatter(`---\n${yaml}\n---\nBody\n`).data;

test('frontmatter: scalars', () => {
  const data = frontmatter(
    [
      'plain: Use when: a, "b" and it\'s C#  # comment',
      'double: "say \\"hi\\": \\u0041\\n" # comment',
      "single: 'it''s: fine'",
      'flag: true',
      'wrapped: one',
      '  two',
      'below:',
      '  text: is a map',
    ].join('\n'),
  );
  assert.deepEqual(data, {
    plain: 'Use when: a, "b" and it\'s C#',
    double: 'say "hi": A\n',
    single: "it's: fine",
    flag: true,
    wrapped: 'one two',
    below: { text: 'is a map' },
  });
});

test('frontmatter: block scalars', () => {
  assert.equal(frontmatter('d: |\n  one: 1\n    two\n\n  three\nn: x').d, 'one: 1\n  two\n\nthree\n');
  assert.equal(frontmatter('d: >-\n  one\n  two\n\n  three\nn: x').d, 'one two\nthree');
});

test('frontmatter: lists and a nested map', () => {
  const data = frontmatter('a: [x, "y, z", \'w\']\nb:\n  - p:q\n  - "r"\nc:\n- s\nm:\n  tags: t, u\n  n: "1"\ne: []');
  assert.deepEqual(data, { a: ['x', 'y, z', 'w'], b: ['p:q', 'r'], c: ['s'], m: { tags: 't, u', n: '1' }, e: [] });
});

test('frontmatter: CRLF, body and missing block', () => {
  assert.deepEqual(parseFrontmatter('---\r\nname: x\r\n---\r\n\r\nBody\r\n---\r\n'), { data: { name: 'x' }, body: 'Body\n---' });
  assert.deepEqual(parseFrontmatter('# No frontmatter\n'), { data: {}, body: '# No frontmatter' });
});

test('changelog: released and unreleased versions', () => {
  const text = '# Changelog\n\n## [1.1.0] - Unreleased\n\n### Added\n\n- New\n\n## 1.0.0 - 2026-01-02\n\n- First\n';
  assert.deepEqual(parseChangelog(text), [
    { version: '1.1.0', date: null, released: false, notes: '### Added\n\n- New' },
    { version: '1.0.0', date: '2026-01-02', released: true, notes: '- First' },
  ]);
  assert.throws(() => parseChangelog('## 1.0.0\n', 'x/CHANGELOG.md'), /x\/CHANGELOG\.md: heading "## 1\.0\.0"/);
});

test('compatibility: only the first table', () => {
  const text = '# C\n\n| Component | Version |\n| :- | :- |\n| Node | >= 22 |\n| x | a \\| b |\n\n| Other | T |\n| - | - |\n| no | no |\n';
  assert.deepEqual(parseCompatibility(text), [
    { component: 'Node', version: '>= 22' },
    { component: 'x', version: 'a | b' },
  ]);
  assert.deepEqual(parseCompatibility('none'), []);
});

test('a plugin without components or optional files is valid', (t) => {
  const { index, releases, stats } = buildIndex(fixture(t, base()));
  assert.deepEqual(index.plugins[0].artifacts, []);
  assert.deepEqual(releases, []);
  assert.deepEqual(stats, { plugins: 1, agents: 0, skills: 0, commands: 0, hooks: 0, mcp: 0 });
});

test('finds every component type', (t) => {
  const root = fixture(t, {
    ...base(),
    'plugins/a/agents/one.md': '---\ndescription: One\ntools: Read, Bash(git log:*)\nmodel: sonnet\n---\nText\n',
    'plugins/a/skills/two/SKILL.md': '---\ndescription: Two\ndisable-model-invocation: true\n---\n',
    'plugins/a/commands/three.md': component('three'),
    'plugins/a/hooks/hooks.json': '{"hooks":{"PreToolUse":[]}}',
    'plugins/a/.mcp.json': '{"mcpServers":{"db":{"command":"x"}}}',
  });
  const { index, stats, bodies } = buildIndex(root);
  assert.deepEqual(stats, { plugins: 1, agents: 1, skills: 1, commands: 1, hooks: 1, mcp: 1 });
  assert.deepEqual(index.plugins[0].artifacts, [
    'a--agent--one', 'a--command--three', 'a--skill--two', 'a--hook--PreToolUse', 'a--mcp--db',
  ]);
  assert.deepEqual(index.artifacts[0], {
    id: 'a--agent--one',
    plugin: 'a',
    type: 'agent',
    name: 'one',
    description: 'One',
    source: 'plugins/a/agents/one.md',
    tools: ['Read', 'Bash(git log:*)'],
    model: 'sonnet',
    invocation: 'a:one',
    body: 'bodies/a--agent--one.md',
    search: 'Text',
  });
  assert.equal(index.artifacts[2].userOnly, true);
  assert.equal(bodies.get('bodies/a--agent--one.md'), 'Text\n');
});

test('releases are sorted: unreleased, then newest first', (t) => {
  const root = fixture(t, {
    ...base(),
    'plugins/a/CHANGELOG.md': '## 1.2.0 - Unreleased\n## 1.0.0 - 2026-01-01\n## 1.1.0 - 2026-02-01\n',
  });
  assert.deepEqual(buildIndex(root).releases.map((r) => r.version), ['1.2.0', '1.1.0', '1.0.0']);
});

test('errors name the file', (t) => {
  const fails = (files, pattern) => assert.throws(() => buildIndex(fixture(t, { ...base(), ...files })), pattern);
  fails({ 'plugins/a/agents/x.md': '# Nothing\n' }, /plugins\/a\/agents\/x\.md: cannot read "description"/);
  fails({ 'plugins/a/agents/x.md': component('../../x') }, /plugins\/a\/agents\/x\.md: name/);
  fails({ 'plugins/a/agents/x.md': component('s'), 'plugins/a/agents/y.md': component('s') }, /y\.md: .*used twice/);
  fails(
    { 'plugins/a/.claude-plugin/plugin.json': '{"name":"a","version":"1.0.0","dependencies":[{"name":"zz","version":"^1.0.0"}]}' },
    /plugins\/a\/.*dependency "zz" is not in the marketplace/,
  );
  const marketplace = JSON.parse(base()['.claude-plugin/marketplace.json']);
  marketplace.plugins[0].source = '../a';
  fails({ '.claude-plugin/marketplace.json': JSON.stringify(marketplace) }, /inside the repository/);
});

test('stale output is removed and other files are kept', (t) => {
  const root = fixture(t, { ...base(), 'out/bodies/old.md': 'old', 'out/favicon.svg': '<svg/>' });
  const out = join(root, 'out');
  writeIndex(out, buildIndex(root));
  assert.equal(existsSync(join(out, 'bodies/old.md')), false);
  assert.equal(existsSync(join(out, 'bodies/a.md')), true);
  assert.equal(existsSync(join(out, 'favicon.svg')), true);
  assert.equal(JSON.parse(readFileSync(join(out, 'stats.json'), 'utf8')).plugins, 1);
});

test('the real repository matches its manifests', () => {
  const { index, releases, bodies } = buildIndex(REPO);
  const read = (path) => JSON.parse(readFileSync(join(REPO, path), 'utf8'));
  const marketplace = read('.claude-plugin/marketplace.json');
  assert.deepEqual(index.plugins.map((p) => p.name), marketplace.plugins.map((p) => p.name));
  for (const plugin of index.plugins) {
    const manifest = read(`${plugin.source}/.claude-plugin/plugin.json`);
    for (const key of ['name', 'version', 'description', 'keywords', 'license', 'homepage', 'repository']) {
      assert.deepEqual(plugin[key], manifest[key], `${plugin.name}: ${key}`);
    }
    assert.deepEqual(plugin.dependencies, manifest.dependencies ?? []);
    assert.equal(manifest.repository, `https://github.com/${index.marketplace.repo}`);
    assert.ok(plugin.compatibility.length > 0);
    assert.ok(releases.some((r) => r.plugin === plugin.name && r.version === plugin.version));
  }
  for (const { source, body } of index.artifacts) {
    assert.ok(existsSync(join(REPO, source)));
    assert.ok(!bodies.get(body).startsWith('---'));
  }
});

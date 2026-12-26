import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { checkRepo, satisfiesCaret } from './check-repo.mjs';

const plugin = (name, version, dependencies) => ({
  [`plugins/${name}/.claude-plugin/plugin.json`]: JSON.stringify({ name, version, dependencies }),
  [`plugins/${name}/README.md`]: `# ${name}\n`,
  [`plugins/${name}/CHANGELOG.md`]: `# Changelog\n\n## ${version} - Unreleased\n`,
  [`plugins/${name}/COMPATIBILITY.md`]: '# Compatibility\n',
});
const marketplace = (...names) => ({
  '.claude-plugin/marketplace.json': JSON.stringify({
    name: 'm',
    plugins: names.map((name) => ({ name, source: `./plugins/${name}` })),
  }),
});
const base = () => ({
  ...marketplace('a', 'b'),
  ...plugin('a', '1.2.0'),
  ...plugin('b', '1.0.0', [{ name: 'a', version: '^1.0.0' }]),
});

/** Runs checkRepo on a temporary git repository; a null value omits the file. */
function check(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'check-repo-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync('git', ['init', '-q'], { cwd: root });
  for (const [path, content] of Object.entries(files)) {
    if (content === null) continue;
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return checkRepo(root);
}
function assertOnly(errors, pattern) {
  assert.equal(errors.length, 1, errors.join('\n'));
  assert.match(errors[0], pattern);
}

test('a valid repository has no errors', (t) => {
  assert.deepEqual(check(t, base()), []);
});

test('marketplace entries and plugin folders must match', (t) => {
  assertOnly(check(t, { ...base(), ...marketplace('b', 'a', 'c') }), /"c" has no folder/);
  assertOnly(check(t, { ...base(), ...plugin('c', '1.0.0') }), /plugins\/c: not listed/);
  const renamed = { 'plugins/b/.claude-plugin/plugin.json': '{"name":"x","version":"1.0.0"}' };
  assertOnly(check(t, { ...base(), ...renamed }), /must equal the folder/);
});

test('a marketplace entry must not carry a version', (t) => {
  const entry = { name: 'a', source: './plugins/a', version: '1.2.0' };
  const files = { ...plugin('a', '1.2.0'), '.claude-plugin/marketplace.json': JSON.stringify({ plugins: [entry] }) };
  assertOnly(check(t, files), /has a version/);
});

test('required files, semver and changelog heading', (t) => {
  assertOnly(check(t, { ...base(), 'plugins/a/COMPATIBILITY.md': null }), /COMPATIBILITY\.md is missing/);
  assertOnly(check(t, { ...base(), 'plugins/a/CHANGELOG.md': '## 1.2.0-beta\n## 1.2.01\n' }), /no heading for version 1\.2\.0/);
  assertOnly(check(t, { ...base(), ...plugin('b', '1.0') }), /not semver/);
});

test('dependency errors', (t) => {
  const withDep = (dep) => check(t, { ...base(), ...plugin('b', '1.0.0', [dep]) });
  assertOnly(withDep({ name: 'zzz', version: '^1.0.0' }), /not in this marketplace/);
  assertOnly(withDep({ name: 'a', version: '^2.0.0' }), /not satisfied/);
  assertOnly(withDep({ name: 'a', version: '~1.2.0' }), /needs a version range/);
  assertOnly(withDep('a'), /needs a version range/);
  assertOnly(withDep({ name: 'a', version: '^1.0.0', marketplace: 'other' }), /names a marketplace/);
});

test('dependency cycle', (t) => {
  const files = { ...base(), ...plugin('a', '1.2.0', [{ name: 'b', version: '^1.0.0' }]) };
  assertOnly(check(t, files), /cycle: a -> b -> a/);
});

// Values are joined at run time so that this file does not match the rules.
test('traces are reported without the value', (t) => {
  const secret = ['ghp', 'a1B2'.repeat(9)].join('_');
  const errors = check(t, { ...base(), 'notes.md': `ok\n${secret}\n` });
  assertOnly(errors, /^notes\.md:2: GitHub token$/);
  for (const value of [
    ['', 'home', 'alice', 'x'].join('/'),
    ['', 'Users', 'alice'].join('/'),
    ['C:', 'Users', 'alice'].join('\\'),
    ['sk', 'ant', 'api03', 'abcdefgh'].join('-'),
    ['github', 'pat', 'a1B2'.repeat(9)].join('_'),
    'AKI' + 'A' + 'ABCD'.repeat(4),
    ['-----BEGIN RSA', 'PRIVATE KEY-----'].join(' '),
  ]) {
    assert.equal(check(t, { ...base(), 'notes.md': value }).length, 1, value);
  }
});

test('text that only names the patterns is allowed', (t) => {
  const text = '/home/<user>, /Users/<user>, C:\\Users\\, sk-ant-, ghp_, github_pat_, AKIA..., https://x.dev/home/page';
  assert.deepEqual(check(t, { ...base(), 'plugins/a/notes.md': text }), []);
});

test('project names are rejected only under plugins/', (t) => {
  const name = 'Dev' + 'Digest';
  assert.deepEqual(check(t, { ...base(), 'notes.md': name }), []);
  assertOnly(check(t, { ...base(), 'plugins/a/notes.md': name }), /project-specific name/);
  assert.deepEqual(check(t, { ...base(), 'plugins/a/notes.md': 'dev-digest-ai-marketplace' }), []);
});

test('caret ranges', () => {
  assert.equal(satisfiesCaret('1.10.0', '^1.9.3'), true);
  assert.equal(satisfiesCaret('1.9.2', '^1.9.3'), false);
  assert.equal(satisfiesCaret('2.0.0', '^1.0.0'), false);
  assert.equal(satisfiesCaret('0.3.0', '^0.2.1'), false);
  assert.equal(satisfiesCaret('0.0.4', '^0.0.3'), false);
  assert.equal(satisfiesCaret('1.1.0-beta.1', '^1.0.0'), false);
  assert.equal(satisfiesCaret('1.0.0', '>=1.0.0'), null);
});

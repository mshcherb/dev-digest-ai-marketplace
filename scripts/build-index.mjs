#!/usr/bin/env node
// Builds the data files of the catalog site from the plugins on disk.
// Usage: node scripts/build-index.mjs [root] [outDir]
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const GENERATED = ['index.json', 'releases.json', 'stats.json', 'bodies'];
const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const KEY = /^([A-Za-z_][\w-]*):(?:\s+(.*))?$/;

const ESCAPES = { n: '\n', t: '\t', r: '\r', 0: '\0' };
const unescapeDouble = (s) =>
  s.replace(/\\(?:x([\da-fA-F]{2})|u([\da-fA-F]{4})|(.))/g, (_, x, u, c) =>
    x || u ? String.fromCharCode(parseInt(x ?? u, 16)) : (ESCAPES[c] ?? c));

/** One scalar or inline list; undefined when the syntax is not supported. */
function parseValue(raw) {
  const text = raw.trim();
  const double = /^"((?:[^"\\]|\\.)*)"\s*(?:#.*)?$/.exec(text);
  if (double) return unescapeDouble(double[1]);
  const single = /^'((?:[^']|'')*)'\s*(?:#.*)?$/.exec(text);
  if (single) return single[1].replaceAll("''", "'");
  const list = /^\[((?:"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\]"'])*)\]\s*(?:#.*)?$/.exec(text);
  if (list) {
    const items = list[1].match(/\s*(?:"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^,"'])+/g) ?? [];
    return items.filter((item) => item.trim()).map(parseValue);
  }
  const plain = text.replace(/(^|\s)#.*$/, '').trim();
  if (plain === '' || /^["'&*!{[|>%@`]/.test(plain)) return undefined;
  return plain === 'true' ? true : plain === 'false' ? false : plain;
}

/** Joins lines as YAML does: a line break is a space, an empty line is a line break. */
const fold = (lines) =>
  lines.reduce((out, line) => (line === '' ? `${out}\n` : out === '' || out.endsWith('\n') ? out + line : `${out} ${line}`), '');

function parseBlockScalar(header, lines) {
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.search(/\S/)));
  const content = lines.map((l) => l.slice(indent).trimEnd());
  const text = (header[0] === '|' ? content.join('\n') : fold(content)).replace(/\n+$/, '');
  return header.includes('-') || text === '' ? text : `${text}\n`;
}

function parseNested(lines) {
  const items = lines.map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  if (items.length === 0) return undefined;
  if (items.every((l) => /^-\s/.test(l))) return items.map((l) => parseValue(l.slice(1)));
  const pairs = items.map((l) => KEY.exec(l));
  if (pairs.every(Boolean)) return Object.fromEntries(pairs.map(([, key, value]) => [key, parseValue(value ?? '')]));
  return parseValue(fold(items));
}

/**
 * Reads the YAML subset used in agent and skill files. Unsupported values are
 * left out; the caller decides whether a missing key is an error.
 */
export function parseFrontmatter(source) {
  const text = source.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
  const match = /^---[ \t]*\n([\s\S]*?\n)?---[ \t]*(?:\n|$)/.exec(text);
  if (!match) return { data: {}, body: text.trim() };
  const data = {};
  const lines = (match[1] ?? '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const pair = KEY.exec(lines[i]);
    if (!pair) continue;
    const rest = (pair[2] ?? '').replace(/^#.*/, '').trim();
    const nested = [];
    while (i + 1 < lines.length && (/^\s*$|^\s/.test(lines[i + 1]) || (!rest && /^-\s/.test(lines[i + 1])))) {
      nested.push(lines[++i]);
    }
    let value;
    if (/^[|>][-+\d]*\s*(?:#.*)?$/.test(rest)) value = parseBlockScalar(rest, nested);
    else if (rest) value = parseValue(fold([rest, ...nested.map((l) => l.trim())]));
    else value = parseNested(nested);
    if (value !== undefined) data[pair[1]] = value;
  }
  return { data, body: text.slice(match[0].length).trim() };
}

/** Versions from the `## x.y.z - date|Unreleased` headings, in file order. */
export function parseChangelog(text, file = 'CHANGELOG.md') {
  const [, ...sections] = `\n${text.replaceAll('\r\n', '\n')}`.split(/\n## +/);
  const releases = [];
  for (const section of sections) {
    const [heading, ...notes] = section.split('\n');
    if (!/^\[?v?\d+\.\d+\.\d+/.test(heading)) continue;
    const match = /^\[?v?(\d+\.\d+\.\d+[\w.+-]*)\]?\s+[-–—]\s+(\d{4}-\d{2}-\d{2}|unreleased)\s*$/i.exec(heading);
    if (!match) throw new Error(`${file}: heading "## ${heading}" must be "## x.y.z - YYYY-MM-DD" or "## x.y.z - Unreleased"`);
    const date = /^\d/.test(match[2]) ? match[2] : null;
    releases.push({ version: match[1], date, released: date !== null, notes: notes.join('\n').trim() });
  }
  return releases;
}

/** Rows of the first two-column Markdown table. */
export function parseCompatibility(text) {
  const lines = text.replaceAll('\r\n', '\n').split('\n');
  const divider = lines.findIndex((l) => /^\s*\|?\s*:?-+:?\s*\|[\s|:-]*$/.test(l));
  const rows = [];
  for (let i = divider + 1; divider > 0 && lines[i]?.trim().startsWith('|'); i++) {
    const cells = lines[i].trim().replace(/^\||(?<!\\)\|$/g, '').split(/(?<!\\)\|/);
    const [component = '', version = ''] = cells.map((c) => c.trim().replaceAll('\\|', '|'));
    rows.push({ component, version });
  }
  return rows;
}

function readJson(root, path) {
  try {
    return JSON.parse(readFileSync(join(root, path), 'utf8'));
  } catch (e) {
    throw new Error(`${path}: ${e.code === 'ENOENT' ? 'file is missing' : `invalid JSON (${e.message})`}`);
  }
}

function checkName(name, where) {
  if (typeof name !== 'string' || !SAFE_NAME.test(name)) {
    throw new Error(`${where}: name ${JSON.stringify(name)} may contain only letters, digits, ".", "_" and "-"`);
  }
  return name;
}

const readText = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : '');
const list = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)) : []);
const jsonBlock = (value) => `\`\`\`json\n${JSON.stringify(value, null, 2)}\n\`\`\``;
const toolList = (value) => [value].flat().join(' ').match(/[^\s,(]+(?:\([^)]*\))?/g) ?? [];

function markdownComponents(root, dir) {
  const files = [];
  for (const [folder, type] of [['agents', 'agent'], ['commands', 'command']]) {
    for (const entry of list(join(root, dir, folder))) {
      if (entry.isFile() && entry.name.endsWith('.md')) {
        files.push({ type, source: `${dir}/${folder}/${entry.name}`, fallback: basename(entry.name, '.md') });
      }
    }
  }
  for (const entry of list(join(root, dir, 'skills'))) {
    const source = `${dir}/skills/${entry.name}/SKILL.md`;
    if (existsSync(join(root, source))) files.push({ type: 'skill', source, fallback: entry.name });
  }
  return files.map(({ type, source, fallback }) => {
    const { data, body } = parseFrontmatter(readFileSync(join(root, source), 'utf8'));
    if (typeof data.description !== 'string' || !data.description.trim()) {
      throw new Error(`${source}: cannot read "description" from the frontmatter`);
    }
    const tools = data.tools ?? data['allowed-tools'];
    return {
      type,
      name: typeof data.name === 'string' ? data.name : fallback,
      description: data.description.trim(),
      source,
      text: body,
      ...(tools !== undefined && { tools: toolList(tools) }),
      ...(typeof data.model === 'string' && { model: data.model }),
      ...(data['disable-model-invocation'] === true && { userOnly: true }),
    };
  });
}

function jsonComponents(root, dir) {
  const components = [];
  const hooksPath = `${dir}/hooks/hooks.json`;
  if (existsSync(join(root, hooksPath))) {
    const file = readJson(root, hooksPath);
    for (const [name, value] of Object.entries(file.hooks ?? {})) {
      const description = file.description ?? `Runs on the ${name} event.`;
      components.push({ type: 'hook', name, description, source: hooksPath, text: jsonBlock(value) });
    }
  }
  const mcpPath = `${dir}/.mcp.json`;
  if (existsSync(join(root, mcpPath))) {
    const file = readJson(root, mcpPath);
    for (const [name, value] of Object.entries(file.mcpServers ?? file)) {
      components.push({ type: 'mcp', name, description: `MCP server ${name}.`, source: mcpPath, text: jsonBlock(value) });
    }
  }
  return components;
}

/** Reads the repository; returns the three data objects and the body files. */
export function buildIndex(root) {
  const marketplacePath = '.claude-plugin/marketplace.json';
  const marketplace = readJson(root, marketplacePath);
  const owner = /^https:\/\/github\.com\/([\w-]+)\/?$/.exec(marketplace.owner?.url ?? '')?.[1];
  if (!owner) throw new Error(`${marketplacePath}: owner.url must be a GitHub profile URL`);
  checkName(marketplace.name, marketplacePath);

  const plugins = [];
  const artifacts = [];
  const releases = [];
  const bodies = new Map();
  const addBody = (id, text, where) => {
    const path = `bodies/${id}.md`;
    if (bodies.has(path)) throw new Error(`${where}: "${id}" is used twice`);
    bodies.set(path, `${text}\n`);
    return path;
  };

  for (const entry of marketplace.plugins ?? []) {
    checkName(entry.name, marketplacePath);
    if (typeof entry.source !== 'string') throw new Error(`${marketplacePath}: "${entry.name}" source must be a path`);
    const dir = relative(root, resolve(root, entry.source)).split(sep).join('/');
    if (dir === '' || dir.startsWith('..')) {
      throw new Error(`${marketplacePath}: "${entry.name}" source must be a folder inside the repository`);
    }
    const manifestPath = `${dir}/.claude-plugin/plugin.json`;
    const manifest = readJson(root, manifestPath);
    const { name } = manifest;
    if (name !== entry.name) throw new Error(`${manifestPath}: name must be "${entry.name}"`);

    const readme = readText(join(root, dir, 'README.md')).replaceAll('\r\n', '\n').trim();
    const body = addBody(name, readme, manifestPath);
    const ids = [];
    for (const { text, ...component } of [...markdownComponents(root, dir), ...jsonComponents(root, dir)]) {
      checkName(component.name, component.source);
      const id = `${name}--${component.type}--${component.name}`;
      const invocable = component.type !== 'hook' && component.type !== 'mcp';
      artifacts.push({
        id,
        plugin: name,
        ...component,
        ...(invocable && { invocation: `${name}:${component.name}` }),
        body: addBody(id, text, component.source),
        search: text,
      });
      ids.push(id);
    }
    plugins.push({
      name,
      version: manifest.version,
      description: manifest.description ?? '',
      owner: manifest.author?.name ?? marketplace.owner.name,
      keywords: manifest.keywords ?? [],
      license: manifest.license ?? null,
      homepage: manifest.homepage ?? null,
      repository: manifest.repository ?? null,
      source: dir,
      dependencies: manifest.dependencies ?? [],
      compatibility: parseCompatibility(readText(join(root, dir, 'COMPATIBILITY.md'))),
      artifacts: ids,
      body,
      search: readme,
    });
    const changelog = `${dir}/CHANGELOG.md`;
    for (const release of parseChangelog(readText(join(root, changelog)), changelog)) releases.push({ plugin: name, ...release });
  }

  const known = new Set(plugins.map((p) => p.name));
  for (const plugin of plugins) {
    for (const dep of plugin.dependencies) {
      if (!known.has(dep?.name)) {
        throw new Error(`${plugin.source}/.claude-plugin/plugin.json: dependency ${JSON.stringify(dep?.name ?? dep)} is not in the marketplace`);
      }
    }
  }

  // The sort is stable, so ties keep the marketplace and file order.
  const sortKey = (r) => r.date ?? '9999';
  releases.sort((a, b) => (sortKey(a) < sortKey(b) ? 1 : sortKey(a) > sortKey(b) ? -1 : 0));

  const count = (type) => artifacts.filter((a) => a.type === type).length;
  return {
    index: {
      marketplace: {
        name: marketplace.name,
        description: marketplace.description ?? '',
        owner: marketplace.owner,
        repo: `${owner}/${marketplace.name}`,
      },
      plugins,
      artifacts,
    },
    releases,
    stats: {
      plugins: plugins.length,
      agents: count('agent'),
      skills: count('skill'),
      commands: count('command'),
      hooks: count('hook'),
      mcp: count('mcp'),
    },
    bodies,
  };
}

/** Replaces the generated files in `outDir`; other files there are kept. */
export function writeIndex(outDir, { index, releases, stats, bodies }) {
  for (const path of GENERATED) rmSync(join(outDir, path), { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  for (const [name, value] of Object.entries({ index, releases, stats })) {
    writeFileSync(join(outDir, `${name}.json`), `${JSON.stringify(value)}\n`);
  }
  for (const [path, text] of bodies) {
    mkdirSync(dirname(join(outDir, path)), { recursive: true });
    writeFileSync(join(outDir, path), text);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(process.argv[2] ?? join(import.meta.dirname, '..'));
  const outDir = resolve(process.argv[3] ?? join(root, 'site/public'));
  try {
    const result = buildIndex(root);
    writeIndex(outDir, result);
    console.log(`build-index: ${JSON.stringify(result.stats)}`);
  } catch (e) {
    console.error(`error: ${e.message}`);
    process.exitCode = 1;
  }
}

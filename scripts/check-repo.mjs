#!/usr/bin/env node
// Repository rules that `claude plugin validate` does not cover.
// Usage: node scripts/check-repo.mjs [root]
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REQUIRED_FILES = ['README.md', 'CHANGELOG.md', 'COMPATIBILITY.md'];

const NUM = '(0|[1-9]\\d*)';
const PRE_ID = '(?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*)';
const SEMVER = new RegExp(
  `^${NUM}\\.${NUM}\\.${NUM}(?:-(${PRE_ID}(?:\\.${PRE_ID})*))?(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$`,
);
const CARET = new RegExp(`^\\^${NUM}\\.${NUM}\\.${NUM}$`);

// Each rule needs a real value after the prefix, so text that only names a
// pattern (this file, the docs) does not match.
const TRACE_RULES = [
  { name: 'absolute home path', re: /(?<![\w.-])\/(?:home|Users)\/[A-Za-z0-9_.-]+/ },
  { name: 'absolute home path', re: /\b[A-Za-z]:[\\/]{1,2}Users[\\/]{1,2}[A-Za-z0-9_.-]+/i },
  { name: 'Anthropic key', re: /sk-ant-[A-Za-z0-9_-]{8,}/ },
  { name: 'GitHub token', re: /ghp_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{16,}/ },
  { name: 'AWS access key', re: /AKIA[0-9A-Z]{16}/ },
  { name: 'private key', re: /-----BEGIN [A-Z ]*PRIVATE KEY/ },
];
const PROJECT_RULE = {
  name: 'project-specific name',
  re: /devdigest|reviewer-core|dev-digest(?!-ai-marketplace)/i,
};

/** True when `version` satisfies the caret `range`; null when the range is not `^x.y.z`. */
export function satisfiesCaret(version, range) {
  const r = CARET.exec(range);
  if (!r) return null;
  const v = SEMVER.exec(version);
  if (!v || v[4]) return false; // ranges do not match pre-releases
  const [a, b, c] = r.slice(1, 4).map(Number);
  const [x, y, z] = v.slice(1, 4).map(Number);
  if (x !== a) return false;
  if (a > 0) return y > b || (y === b && z >= c);
  if (y !== b) return false;
  return b > 0 ? z >= c : z === c;
}

function readJson(root, path, errors) {
  try {
    const value = JSON.parse(readFileSync(join(root, path), 'utf8'));
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
    errors.push(`${path}: must be a JSON object`);
  } catch (e) {
    errors.push(`${path}: ${e.code === 'ENOENT' ? 'file is missing' : `invalid JSON (${e.message})`}`);
  }
  return null;
}

function checkManifests(root, errors) {
  const pluginsDir = join(root, 'plugins');
  const folders = existsSync(pluginsDir)
    ? readdirSync(pluginsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
    : [];
  if (folders.length === 0) errors.push('plugins/: no plugin folders found');

  const marketplacePath = '.claude-plugin/marketplace.json';
  const marketplace = readJson(root, marketplacePath, errors);
  const listed = new Set();
  if (marketplace && !Array.isArray(marketplace.plugins)) {
    errors.push(`${marketplacePath}: "plugins" must be an array`);
  } else if (marketplace) {
    for (const entry of marketplace.plugins) {
      const name = entry?.name;
      if (typeof name !== 'string') {
        errors.push(`${marketplacePath}: an entry has no name`);
        continue;
      }
      if (listed.has(name)) errors.push(`${marketplacePath}: "${name}" is listed twice`);
      listed.add(name);
      if ('version' in entry) {
        errors.push(`${marketplacePath}: "${name}" has a version; set it only in plugin.json`);
      }
      if (!folders.includes(name)) errors.push(`${marketplacePath}: "${name}" has no folder plugins/${name}`);
      if (entry.source !== `./plugins/${name}`) {
        errors.push(`${marketplacePath}: "${name}" source must be "./plugins/${name}"`);
      }
    }
  }

  const manifests = new Map();
  for (const folder of folders) {
    const dir = `plugins/${folder}`;
    if (marketplace && !listed.has(folder)) errors.push(`${dir}: not listed in ${marketplacePath}`);
    for (const file of REQUIRED_FILES) {
      if (!existsSync(join(root, dir, file))) errors.push(`${dir}: ${file} is missing`);
    }
    const path = `${dir}/.claude-plugin/plugin.json`;
    const manifest = readJson(root, path, errors);
    if (!manifest) continue;
    manifests.set(folder, manifest);
    if (manifest.name !== folder) errors.push(`${path}: name "${manifest.name}" must equal the folder "${folder}"`);
    const { version } = manifest;
    if (typeof version !== 'string' || !SEMVER.test(version)) {
      errors.push(`${path}: version "${version}" is not semver`);
    } else if (existsSync(join(root, dir, 'CHANGELOG.md'))) {
      const escaped = version.replace(/[.+]/g, '\\$&');
      const heading = new RegExp(`^#{1,6}\\s+\\[?v?${escaped}(?![\\w.+-])`, 'm');
      if (!heading.test(readFileSync(join(root, dir, 'CHANGELOG.md'), 'utf8'))) {
        errors.push(`${dir}/CHANGELOG.md: no heading for version ${version}`);
      }
    }
  }
  return { manifests, listed };
}

function checkDependencies({ manifests, listed }, errors) {
  const graph = new Map();
  for (const [name, manifest] of manifests) {
    const where = `plugins/${name}/.claude-plugin/plugin.json`;
    const edges = [];
    graph.set(name, edges);
    const deps = manifest.dependencies ?? [];
    if (!Array.isArray(deps)) {
      errors.push(`${where}: "dependencies" must be an array`);
      continue;
    }
    for (const dep of deps) {
      const depName = typeof dep === 'string' ? dep : dep?.name;
      if (dep?.marketplace !== undefined) {
        errors.push(`${where}: dependency "${depName}" names a marketplace; only this marketplace is allowed`);
        continue;
      }
      if (!listed.has(depName) || !manifests.has(depName)) {
        errors.push(`${where}: dependency "${depName}" is not in this marketplace`);
        continue;
      }
      edges.push(depName);
      const range = dep?.version;
      const current = manifests.get(depName).version;
      const ok = typeof range === 'string' ? satisfiesCaret(String(current), range) : null;
      if (ok === null) {
        errors.push(`${where}: dependency "${depName}" needs a version range like ^1.2.3, got ${JSON.stringify(range)}`);
      } else if (!ok) {
        errors.push(`${where}: dependency "${depName}" ${range} is not satisfied by its current version ${current}`);
      }
    }
  }

  const done = new Set();
  const visit = (name, path) => {
    const start = path.indexOf(name);
    if (start !== -1) {
      errors.push(`dependency cycle: ${[...path.slice(start), name].join(' -> ')}`);
      return;
    }
    if (done.has(name)) return;
    for (const next of graph.get(name) ?? []) visit(next, [...path, name]);
    done.add(name);
  };
  for (const name of graph.keys()) visit(name, []);
}

function checkTraces(root, errors) {
  let files;
  try {
    files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (e) {
    errors.push(`git ls-files failed: ${String(e.stderr || e.message).trim()}`);
    return;
  }
  for (const file of new Set(files.split('\0').filter(Boolean))) {
    const stat = lstatSync(join(root, file), { throwIfNoEntry: false });
    let text;
    if (stat?.isSymbolicLink()) text = readlinkSync(join(root, file));
    else if (stat?.isFile()) text = readFileSync(join(root, file), 'utf8');
    else continue; // deleted in the working tree, or a submodule
    const inPlugins = file.startsWith('plugins/');
    if (inPlugins && PROJECT_RULE.re.test(file)) errors.push(`${file}: ${PROJECT_RULE.name} in the path`);
    if (text.includes('\0')) continue; // binary
    const rules = inPlugins ? [...TRACE_RULES, PROJECT_RULE] : TRACE_RULES;
    text.split('\n').forEach((line, i) => {
      for (const { name, re } of rules) {
        // The match is not printed: it can be a secret and CI logs are public.
        if (re.test(line)) errors.push(`${file}:${i + 1}: ${name}`);
      }
    });
  }
}

/** Returns a list of error messages; an empty list means the repository is valid. */
export function checkRepo(root) {
  const errors = [];
  checkDependencies(checkManifests(root, errors), errors);
  checkTraces(root, errors);
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(process.argv[2] ?? join(import.meta.dirname, '..'));
  const errors = checkRepo(root);
  for (const error of errors) console.error(`error: ${error}`);
  console.log(errors.length ? `check-repo: ${errors.length} error(s)` : 'check-repo: ok');
  process.exitCode = errors.length ? 1 : 0;
}

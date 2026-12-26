// Which commands check this project? Explicit checks first, then the manifests of the touched folders and the root.
// Reads manifests only; it never runs anything and never invents a command: no test command found is an error.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute, join, normalize } from 'node:path';

export const HOW_TO = 'Pass the test command with --check "test=<command>", or --check "test@<folder>=<command>" to run it '
  + 'in a folder. The name of a test check starts with "test" (test, test:unit); lint, typecheck and other names are extra '
  + 'checks and do not count as tests.';

/** Error whose `body` is the JSON the CLI prints (exit 2). */
export class CheckError extends Error {
  constructor(error, message, extra = {}) {
    super(message);
    this.body = { error, message, ...extra };
  }
}

const read = (file) => (existsSync(file) && statSync(file).isFile() ? readFileSync(file, 'utf8') : null);
const isDir = (path) => existsSync(path) && statSync(path).isDirectory();

/** `test:unit` → test, `type-check` → typecheck, `lint` → lint, anything else → other. */
export function kindOf(name) {
  const m = /^(test|type-?check|lint)(?=$|[:._-])/i.exec(name);
  return m ? m[1].toLowerCase().replace('-', '') : 'other';
}

/** A command that does nothing: empty, `true`, `exit N`, or only an echo (the npm-init placeholder is one). */
export function isPlaceholder(cmd) {
  if (/no test specified/i.test(cmd)) return true;
  return cmd.split(/&&|\|\||;/).every((part) => /^\s*(?:$|:\s*$|true\s*$|exit(?:\s+\d+)?\s*$|echo\b[^|>]*$)/.test(part));
}

const STATIC = /^(?:(?:npx|bunx|pnpm|yarn|npm|bun|uv|poetry)\s+(?:run\s+|exec\s+|dlx\s+)?)?(?:eslint|tsc|vue-tsc|prettier|biome|oxlint|stylelint|ruff|flake8|mypy|pyright|golangci-lint|lint|type-?check)(?![\w./-])/;
/** Only linters and type checkers: it runs no tests, whatever its name is. */
export function isStaticOnly(cmd) {
  return cmd.split(/&&|\|\||;/).map((s) => s.trim()).filter(Boolean).every((s) => STATIC.test(s));
}

export const checkId = (c) => (c.cwd === '.' ? c.name : `${c.name}@${c.cwd}`);

/** A folder relative to the root, `.` for the root itself; a path outside the root is an error. */
export function cleanFolder(folder) {
  const f = normalize(String(folder).trim() || '.').replace(/\/+$/, '') || '.';
  if (isAbsolute(f) || f === '..' || f.startsWith('../')) throw new CheckError('usage', `folder outside the repository: ${folder}`);
  return f;
}

/** `<name>=<command>` or `<name>@<folder>=<command>`. */
export function parseCheck(text, root) {
  const m = /^([A-Za-z][\w:.-]*)(?:@([^=]+))?=([\s\S]+)$/.exec(typeof text === 'string' ? text : '');
  if (!m || !m[3].trim()) throw new CheckError('usage', `bad --check "${text}": expected "<name>=<command>" or "<name>@<folder>=<command>"`);
  const check = { name: m[1], cwd: cleanFolder(m[2] ?? '.'), cmd: m[3].trim() };
  if (!isDir(join(root, check.cwd))) throw new CheckError('usage', `--check "${text}": no folder ${check.cwd}`);
  if (isPlaceholder(check.cmd)) throw new CheckError('usage', `--check "${text}": the command does nothing`);
  if (kindOf(check.name) === 'test' && isStaticOnly(check.cmd)) {
    throw new CheckError('usage', `--check "${text}": a linter or type checker is not a test command`);
  }
  return check;
}

/** Stored checks plus new ones; the same name in the same folder is replaced. */
export function mergeChecks(stored, added) {
  const byId = new Map(stored.map((c) => [checkId(c), c]));
  for (const c of added) byId.set(checkId(c), c);
  return [...byId.values()];
}

const up = (folder) => {
  const list = [];
  for (let f = folder; f !== '.'; f = f.includes('/') ? f.slice(0, f.lastIndexOf('/')) : '.') list.push(f);
  return [...list, '.'];
};
const nearest = (root, folder, pick) => {
  for (const f of up(folder)) {
    const hit = pick(join(root, f));
    if (hit) return hit;
  }
  return null;
};

const LOCKS = [['pnpm-lock.yaml', 'pnpm'], ['yarn.lock', 'yarn'], ['bun.lock', 'bun'], ['bun.lockb', 'bun'], ['package-lock.json', 'npm'], ['npm-shrinkwrap.json', 'npm']];
function packageManager(root, folder) {
  return nearest(root, folder, (dir) => {
    let field;
    try { field = JSON.parse(read(join(dir, 'package.json')) ?? '{}').packageManager; } catch { /* reported by detectFolder */ }
    const named = /^(npm|pnpm|yarn|bun)@/.exec(field ?? '')?.[1];
    return named ?? LOCKS.find(([file]) => existsSync(join(dir, file)))?.[1];
  }) ?? 'npm';
}

const MAKEFILES = ['GNUmakefile', 'makefile', 'Makefile'];
const MANIFESTS = ['package.json', 'pyproject.toml', 'pytest.ini', 'setup.cfg', 'tox.ini', ...MAKEFILES, 'go.mod', 'Cargo.toml'];
const hasManifest = (dir) => MANIFESTS.some((f) => existsSync(join(dir, f)));

/** Checks one folder's manifests define, and what was looked at. */
export function detectFolder(root, folder) {
  const dir = join(root, folder);
  const checks = [];
  const searched = [];
  const add = (name, cmd, source) => checks.push({ name, cwd: folder, cmd, source: join(folder, source) });
  const note = (file, result) => searched.push({ file: join(folder, file), result });

  const pkgText = read(join(dir, 'package.json'));
  if (pkgText === null) note('package.json', 'not found');
  else {
    let scripts = null;
    try { scripts = JSON.parse(pkgText).scripts ?? {}; } catch { note('package.json', 'not valid JSON'); }
    if (scripts) {
      const pm = packageManager(root, folder);
      const test = scripts.test;
      if (typeof test !== 'string') {
        const others = Object.keys(scripts).filter((s) => /test/i.test(s));
        note('package.json', `no "test" script${others.length ? `; other scripts with "test" in the name: ${others.join(', ')}` : ''}`);
      } else if (isPlaceholder(test)) note('package.json', 'the "test" script is a placeholder that runs nothing');
      else if (isStaticOnly(test)) note('package.json', 'the "test" script only lints or type-checks');
      else {
        note('package.json', 'test script');
        add('test', `${pm} run test`, 'package.json');
      }
      for (const [name, script] of [['typecheck', ['typecheck', 'type-check']], ['lint', ['lint']]]) {
        const found = script.find((s) => typeof scripts[s] === 'string' && !isPlaceholder(scripts[s]));
        if (found) add(name, `${pm} run ${found}`, 'package.json');
      }
    }
  }

  const pyproject = read(join(dir, 'pyproject.toml'));
  const pytest = /^\s*\[tool\.pytest\b/m.test(pyproject ?? '') ? 'pyproject.toml'
    : existsSync(join(dir, 'pytest.ini')) ? 'pytest.ini'
      : /^\s*\[tool:pytest\]/m.test(read(join(dir, 'setup.cfg')) ?? '') ? 'setup.cfg'
        : /^\s*\[pytest\]/m.test(read(join(dir, 'tox.ini')) ?? '') ? 'tox.ini'
          : pyproject !== null && isDir(join(dir, 'tests')) ? 'pyproject.toml' : null;
  if (pytest) {
    const prefix = nearest(root, folder, (d) => (existsSync(join(d, 'uv.lock')) ? 'uv run ' : existsSync(join(d, 'poetry.lock')) ? 'poetry run ' : null)) ?? '';
    note(pytest, 'pytest');
    add('test:pytest', `${prefix}pytest`, pytest);
  } else note('pyproject.toml, pytest.ini, setup.cfg, tox.ini', pyproject === null ? 'no pytest configuration' : 'no pytest configuration and no tests/ folder');

  const makefile = MAKEFILES.find((f) => existsSync(join(dir, f)));
  if (makefile && /^(?:[\w./-]+[ \t]+)*test(?:[ \t]+[\w./-]+)*[ \t]*::?(?!=)/m.test(read(join(dir, makefile)) ?? '')) {
    note(makefile, 'test target');
    add('test:make', 'make test', makefile);
  } else note('Makefile', makefile ? 'no "test" target' : 'not found');

  if (existsSync(join(dir, 'go.mod'))) {
    note('go.mod', 'go module');
    add('test:go', 'go test ./...', 'go.mod');
  } else note('go.mod', 'not found');

  const cargo = read(join(dir, 'Cargo.toml'));
  if (cargo !== null) {
    note('Cargo.toml', 'cargo package');
    add('test:cargo', /^\s*\[workspace\b/m.test(cargo) ? 'cargo test --workspace' : 'cargo test', 'Cargo.toml');
  } else note('Cargo.toml', 'not found');
  return { checks, searched };
}

/** Every folder from the touched ones up to the root that has a manifest; the root is always in. */
export function manifestFolders(root, folders) {
  const out = new Set();
  for (const f of folders) for (const a of up(cleanFolder(f))) if (a !== '.' && hasManifest(join(root, a))) out.add(a);
  return [...[...out].sort(), '.'];
}

/**
 * The checks to run. An explicit check replaces the detected ones of the same kind (test, typecheck, lint) in the
 * same folder; `detect: false` uses the explicit ones only. Throws `no-test-command` when nothing would run tests,
 * so the caller can never get an empty list.
 */
export function checksFor(root, { folders = [], explicit = [], detect = true } = {}) {
  const searched = [];
  const detected = [];
  const looked = detect ? manifestFolders(root, folders) : [];
  for (const f of looked) {
    const r = detectFolder(root, f);
    searched.push(...r.searched);
    detected.push(...r.checks);
  }
  const replaced = new Set(explicit.map((c) => `${kindOf(c.name)} ${c.cwd}`));
  const names = new Set(explicit.map(checkId));
  const checks = [
    ...explicit.map((c) => ({ ...c, source: '--check' })),
    ...detected.filter((c) => !replaced.has(`${kindOf(c.name)} ${c.cwd}`) && !names.has(checkId(c))),
  ].map((c) => ({ id: checkId(c), kind: kindOf(c.name), ...c }));
  if (!checks.some((c) => c.kind === 'test')) {
    throw new CheckError('no-test-command', 'No command that runs tests was found.', {
      searched: [{ file: '--check and state.json', result: explicit.length ? `no test check, only: ${explicit.map(checkId).join(', ')}` : 'none given' },
        ...(detect ? searched : [{ file: 'manifests', result: 'not searched (--no-detect)' }])],
      foundButNotTests: checks.map((c) => c.id),
      howTo: HOW_TO,
    });
  }
  const tested = new Set(checks.filter((c) => c.kind === 'test').map((c) => c.cwd));
  return { checks, searched, foldersWithoutTest: looked.filter((f) => f !== '.' && !tested.has(f)) };
}

/** Runners that exit 0 when there was nothing to run. */
export function ranNoTests(cmd, output) {
  if (/^go test\b/.test(cmd)) return !/^(?:ok|FAIL|---)\s/m.test(output);
  if (/^cargo test\b/.test(cmd)) return !/^running [1-9]\d* tests?/m.test(output);
  return false;
}

/** `pass` needs at least one executed test check and no failure; nothing executed is an `error`, never a pass. */
export function verdictOf(results) {
  if (!results.some((r) => r.kind === 'test' && r.exit !== null && r.exit !== undefined)) return 'error';
  return results.every((r) => r.verdict === 'pass') ? 'pass' : 'fail';
}

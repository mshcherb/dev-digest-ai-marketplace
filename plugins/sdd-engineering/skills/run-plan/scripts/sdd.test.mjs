// Run: node --test <skill folder>/scripts/sdd.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, test } from 'node:test';
import {
  CheckError, checksFor, isPlaceholder, isStaticOnly, kindOf, mergeChecks, parseCheck, ranNoTests, verdictOf,
} from './checks.mjs';
import { commitGroups, coverage, fixDecision, fixesProblems, parseFixes, planSteps, slugOf, specIds } from './lib.mjs';

const SPEC = `# Spec: orders export
Spec ID: SPEC-01
Status: approved
Date: 2026-12-07

## Acceptance criteria (EARS)
- **AC-01**: WHEN the user opens an order list, the system shall show the export.
  Verify: e2e — export visible
- AC-02: IF the export fails, THEN the system shall show the plain table.
### AC-03 — removed — merged into AC-02
- AC-04. WHERE caching is on, the system shall reuse the export.

## Non-functional requirements
| NFR-01 | The system shall send at most 8 000 rows per export. | Verify: unit |

## Traceability
| US-1 | AC-01, AC-07 | e2e |
`;

const PLAN = `## Development Plan: orders export
Status: ready
Spec: specs/2026-12-07-orders-export/spec.md (SPEC-01)
### Steps
1. Add the export route
   covers: AC-01, NFR-01
   files: packages/api/src/orders/routes.ts (new)
2. Table fallback
   covers: AC-02
3. Cache
   covers: AC-04
### Traceability
| AC-ID | Steps | Test or check |
|---|---|---|
| AC-01 | 1 | export.it.test.ts |
| AC-02 | 2 | export.test.ts |
| AC-04 | 3 | cache.test.ts |
| NFR-01 | 1 | budget.test.ts |
### Execution mode (ask the user before implementation)
Recommended: single agent
### Commit plan
| group | steps | package | commit message (with AC-IDs) | may run beside |
|---|---|---|---|---|
| G1 | 1, 2 | packages/api | feat(orders-export): route (AC-01, AC-02) | none |
| G2 | 3 | packages/web | feat(orders-export): cache (AC-04) | G1 |
`;

describe('spec and plan parsing', () => {
  test('specIds keeps defined criteria, drops removed ones and mere mentions', () => {
    assert.deepEqual(specIds(SPEC), { ids: ['AC-01', 'AC-02', 'AC-04', 'NFR-01'], removed: ['AC-03'] });
  });
  test('planSteps reads covers per step', () => {
    assert.deepEqual(planSteps(PLAN).map((s) => [s.n, s.covers]), [[1, ['AC-01', 'NFR-01']], [2, ['AC-02']], [3, ['AC-04']]]);
  });
  test('commitGroups reads the commit plan', () => {
    assert.deepEqual(commitGroups(PLAN).map((g) => [g.group, g.steps, g.package, g.beside]), [
      ['G1', [1, 2], 'packages/api', []], ['G2', [3], 'packages/web', ['G1']],
    ]);
  });
  test('slugOf', () => {
    assert.equal(slugOf('specs/2026-12-07-orders-export/plan.md'), '2026-12-07-orders-export');
    assert.equal(slugOf('/abs/repo/specs/2026-12-07-orders-export'), '2026-12-07-orders-export');
    assert.equal(slugOf('packages/api/specs/csv-export.md'), null);
  });
});

describe('coverage (V0)', () => {
  test('a complete plan passes', () => assert.deepEqual(coverage(SPEC, PLAN).problems, []));
  test('an uncovered criterion, an unknown id and a step outside groups are reported', () => {
    const plan = PLAN.replace('   covers: AC-04', '   covers: AC-09').replace('| AC-04 | 3 | cache.test.ts |\n', '')
      .replace('| G2 | 3 |', '| G2 | 4 |');
    const { ok, problems } = coverage(SPEC, plan);
    assert.equal(ok, false);
    assert.deepEqual(problems, [
      'AC-04 is covered by no step',
      "AC-04 is missing from the plan's Traceability table",
      'step 3 covers AC-09, which the spec does not define',
      'step 3 is in no commit group',
    ]);
  });
  test('a draft spec, an open marker and a removed criterion in a step are reported', () => {
    const spec = SPEC.replace('Status: approved', 'Status: draft').concat('\n[NEEDS CLARIFICATION: which model?]\n');
    const plan = PLAN.replace('covers: AC-02', 'covers: AC-02, AC-03');
    const { problems } = coverage(spec, plan);
    assert.ok(problems.includes('spec Status is "draft", not approved'));
    assert.ok(problems.includes('spec has 1 open [NEEDS CLARIFICATION] marker(s)'));
    assert.ok(problems.includes('step 2 covers removed AC-03'));
  });
  test('a plan without a commit plan is reported', () => {
    assert.ok(coverage(SPEC, PLAN.split('### Commit plan')[0]).problems.includes('plan has no "### Commit plan" table'));
  });
});

const temp = [];
after(() => { for (const d of temp) rmSync(d, { recursive: true, force: true }); });
/** A folder with these files (path → text). */
const project = (files) => {
  const dir = mkdtempSync(join(tmpdir(), 'sdd-checks-'));
  temp.push(dir);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
};
const pkg = (scripts, extra = {}) => JSON.stringify({ name: 'x', scripts, ...extra });
const PLACEHOLDER = 'echo "Error: no test specified" && exit 1';
const found = (files, opts) => checksFor(project(files), opts).checks.map((c) => [c.id, c.cmd]);
const noTest = (files, opts) => {
  let error;
  try { checksFor(project(files), opts); } catch (e) { error = e; }
  assert.ok(error instanceof CheckError, 'expected an error, not a list');
  assert.equal(error.body.error, 'no-test-command');
  assert.match(error.body.howTo, /--check "test=<command>"/);
  assert.ok(error.body.searched.length > 0);
  return error.body;
};

describe('checks: detection', () => {
  test('package.json scripts; the package manager comes from the packageManager field, then the lockfile, then npm', () => {
    const scripts = { test: 'vitest run', 'type-check': 'tsc', lint: 'eslint .' };
    assert.deepEqual(found({ 'package.json': pkg(scripts) }), [['test', 'npm run test'], ['typecheck', 'npm run type-check'], ['lint', 'npm run lint']]);
    assert.deepEqual(found({ 'package.json': pkg({ test: 'vitest' }), 'pnpm-lock.yaml': '' }), [['test', 'pnpm run test']]);
    assert.deepEqual(found({ 'package.json': pkg({ test: 'jest' }), 'yarn.lock': '' }), [['test', 'yarn run test']]);
    assert.deepEqual(found({ 'package.json': pkg({ test: 'vitest' }, { packageManager: 'pnpm@10.1.0' }), 'package-lock.json': '{}' }), [['test', 'pnpm run test']]);
  });
  test('a touched folder is found through its files, with the root lockfile; the root is always searched', () => {
    const files = { 'package.json': pkg({ test: 'turbo test' }), 'pnpm-lock.yaml': '', 'apps/web/package.json': pkg({ test: 'vitest' }), 'apps/api/package.json': pkg({ test: 'vitest' }) };
    assert.deepEqual(found(files, { folders: ['apps/web/src/ui'] }), [['test@apps/web', 'pnpm run test'], ['test', 'pnpm run test']]);
  });
  test('a touched folder without a test command is named', () => {
    const root = project({ 'package.json': pkg({ test: 'vitest' }), 'web/package.json': pkg({ lint: 'eslint .' }) });
    assert.deepEqual(checksFor(root, { folders: ['web'] }).foldersWithoutTest, ['web']);
  });
  test('pytest by configuration or a tests folder, with the prefix of the lockfile', () => {
    assert.deepEqual(found({ 'pyproject.toml': '[tool.pytest.ini_options]\n' }), [['test:pytest', 'pytest']]);
    assert.deepEqual(found({ 'pyproject.toml': '[project]\n', 'tests/test_a.py': '', 'uv.lock': '' }), [['test:pytest', 'uv run pytest']]);
    assert.deepEqual(found({ 'pytest.ini': '[pytest]\n', 'poetry.lock': '' }), [['test:pytest', 'poetry run pytest']]);
    assert.deepEqual(found({ 'setup.cfg': '[tool:pytest]\n' }), [['test:pytest', 'pytest']]);
    assert.deepEqual(found({ 'tox.ini': '[pytest]\n' }), [['test:pytest', 'pytest']]);
    noTest({ 'pyproject.toml': '[project]\n' });
  });
  test('Makefile, go and cargo', () => {
    assert.deepEqual(found({ Makefile: 'build:\n\ttrue\ntest: build\n\t./t.sh\n' }), [['test:make', 'make test']]);
    assert.deepEqual(found({ 'go.mod': 'module x\n' }), [['test:go', 'go test ./...']]);
    assert.deepEqual(found({ 'Cargo.toml': '[package]\n' }), [['test:cargo', 'cargo test']]);
    noTest({ Makefile: 'test := 1\ntest-all:\n\ttrue\n' });
  });
});

describe('checks: nothing that runs tests is an error', () => {
  test('an empty project, the npm placeholder, and lint or typecheck alone', () => {
    noTest({});
    const body = noTest({ 'package.json': pkg({ test: PLACEHOLDER, 'test:unit': 'vitest', lint: 'eslint .', typecheck: 'tsc' }) });
    assert.deepEqual(body.foundButNotTests, ['typecheck', 'lint']);
    assert.match(body.searched.find((s) => s.file === 'package.json').result, /placeholder/);
    assert.match(noTest({ 'package.json': pkg({ 'test:unit': 'vitest' }) }).searched[1].result, /test:unit/);
    noTest({ 'package.json': pkg({ test: 'eslint . && tsc --noEmit' }) });
    noTest({ 'package.json': '{ broken' });
  });
  test('placeholders and static-only commands', () => {
    for (const c of [PLACEHOLDER, '', 'true', 'exit 0', 'echo ok', 'echo a; exit 0']) assert.ok(isPlaceholder(c), c);
    for (const c of ['vitest', 'echo start && vitest', './test.sh', 'echo x | node t.js']) assert.ok(!isPlaceholder(c), c);
    for (const c of ['npm run lint', 'npx tsc --noEmit', 'ruff check .']) assert.ok(isStaticOnly(c), c);
    for (const c of ['eslint . && vitest', 'npm run lint-and-test.sh', 'pytest']) assert.ok(!isStaticOnly(c), c);
  });
  test('zero executed checks, or no executed test, never yields pass', () => {
    const r = (kind, exit) => ({ kind, exit, verdict: exit === 0 ? 'pass' : 'fail' });
    assert.equal(verdictOf([]), 'error');
    assert.equal(verdictOf([r('lint', 0)]), 'error');
    assert.equal(verdictOf([r('test', null)]), 'error');
    assert.equal(verdictOf([r('test', 0), r('lint', 1)]), 'fail');
    assert.equal(verdictOf([r('test', 0)]), 'pass');
  });
  test('runners that exit 0 without tests', () => {
    assert.ok(ranNoTests('go test ./...', '?   \tx\t[no test files]\n'));
    assert.ok(!ranNoTests('go test ./...', 'ok  \tx\t0.01s\n'));
    assert.ok(ranNoTests('cargo test', 'running 0 tests\n'));
    assert.ok(!ranNoTests('cargo test', 'running 0 tests\nrunning 3 tests\n'));
  });
});

describe('checks: explicit input', () => {
  test('parseCheck reads name, folder and command', () => {
    const root = project({ 'web/a.txt': '' });
    assert.deepEqual(parseCheck('test=A=1 npm test -- --x=y', root), { name: 'test', cwd: '.', cmd: 'A=1 npm test -- --x=y' });
    assert.deepEqual(parseCheck('test:unit@web/=npm test', root), { name: 'test:unit', cwd: 'web', cmd: 'npm test' });
    for (const bad of ['npm test', 'test=', 'test=true', 'test=eslint .', 'test@nope=npm test', 'test@../x=npm test', true]) {
      assert.throws(() => parseCheck(bad, root), CheckError, String(bad));
    }
  });
  test('names decide the kind', () => {
    assert.deepEqual(['test', 'test:unit', 'type-check', 'typecheck', 'lint', 'latest', 'testing', 'build'].map(kindOf),
      ['test', 'test', 'typecheck', 'typecheck', 'lint', 'other', 'other', 'other']);
  });
  test('an explicit check is enough, and replaces only the detected one of its kind and folder', () => {
    const test1 = { name: 'test', cwd: '.', cmd: './run-tests' };
    assert.deepEqual(found({}, { explicit: [test1] }), [['test', './run-tests']]);
    const files = { 'package.json': pkg({ test: 'vitest', lint: 'eslint .' }), 'web/package.json': pkg({ test: 'vitest' }) };
    assert.deepEqual(found(files, { explicit: [test1], folders: ['web'] }).map(([id, cmd]) => `${id}: ${cmd}`),
      ['test: ./run-tests', 'test@web: npm run test', 'lint: npm run lint']);
    assert.deepEqual(found(files, { explicit: [test1], folders: ['web'], detect: false }), [['test', './run-tests']]);
  });
  test('an explicit lint is not a test', () => {
    noTest({}, { explicit: [{ name: 'lint', cwd: '.', cmd: 'eslint .' }] });
    noTest({ 'package.json': pkg({ test: 'vitest' }) }, { detect: false });
  });
  test('mergeChecks replaces the same name in the same folder', () => {
    const c = (cmd, cwd = '.') => ({ name: 'test', cwd, cmd });
    assert.deepEqual(mergeChecks([c('a')], [c('b'), c('c', 'web')]), [c('b'), c('c', 'web')]);
  });
});

const fixes = (rows) => `| id | source | status | where | summary |\n|---|---|---|---|---|\n${rows.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n`;

const row = (id, status) => [id, 'architecture-reviewer', status, 'server/src/a.ts:1', 'x'];

describe('fix loop', () => {
  test('parse and validate', () => {
    const rows = parseFixes(fixes([row('ARCH-1', 'fix'), row('ARCH-1', 'maybe'), row('X-1', 'fix')]));
    assert.deepEqual(fixesProblems(rows), ['duplicate id ARCH-1', 'ARCH-1: unknown status "maybe"', 'bad id "X-1"']);
  });
  test('open rows go to triage first, disputed ones to the user', () => {
    assert.equal(fixDecision(parseFixes(fixes([row('ARCH-1', 'open')])), []).action, 'triage');
    assert.equal(fixDecision(parseFixes(fixes([row('ARCH-1', 'disputed'), row('SEC-1', 'fix')])), []).action, 'ask');
  });
  test('a first round starts; nothing to fix is done', () => {
    assert.deepEqual(fixDecision(parseFixes(fixes([row('ARCH-1', 'fix'), row('GAP-AC-02', 'pre-existing')])), []).action, 'fix');
    assert.equal(fixDecision(parseFixes(fixes([row('ARCH-1', 'closed'), row('ARCH-2', 'pre-existing')])), [{ round: 1, open: ['ARCH-1'], closed: ['ARCH-1'] }]).action, 'done');
  });
  test('progress continues; no progress, a reopened row or the limit stop', () => {
    const history = [{ round: 1, open: ['ARCH-1', 'ARCH-2'], closed: ['ARCH-1'] }];
    assert.equal(fixDecision(parseFixes(fixes([row('ARCH-2', 'fix')])), history).action, 'fix');
    assert.match(fixDecision(parseFixes(fixes([row('ARCH-2', 'fix'), row('ARCH-3', 'fix')])), history).reason, /^no progress/);
    assert.match(fixDecision(parseFixes(fixes([row('ARCH-1', 'fix')])), history).reason, /^reopened/);
    const three = [1, 2, 3].map((round) => ({ round, open: ['A', 'B', 'C', 'D'].slice(0, 5 - round), closed: [] }));
    assert.match(fixDecision(parseFixes(fixes([row('ARCH-2', 'fix')])), three).reason, /limit is 3/);
  });
});

describe('CLI', () => {
  const repo = mkdtempSync(join(tmpdir(), 'sdd-cli-'));
  after(() => rmSync(repo, { recursive: true, force: true }));
  const cli = join(import.meta.dirname, 'sdd.mjs');
  const run = (...args) => {
    const r = spawnSync(process.execPath, [cli, ...args], { cwd: repo, encoding: 'utf8' });
    return { code: r.status, json: JSON.parse(r.stdout || '{}'), stderr: r.stderr };
  };
  const git = (...args) => spawnSync('git', args, { cwd: repo, encoding: 'utf8' });
  git('init', '-q', '-b', 'feat/x');
  git('config', 'user.email', 't@t');
  git('config', 'user.name', 't');
  const put = (path, text) => {
    mkdirSync(dirname(join(repo, path)), { recursive: true });
    writeFileSync(join(repo, path), text);
  };
  put('package.json', pkg({ test: PLACEHOLDER }));
  put('specs/2026-12-07-orders-export/spec.md', SPEC);
  put('specs/2026-12-07-orders-export/plan.md', PLAN);
  git('add', '.');
  git('commit', '-qm', 'init');

  test('an unknown or dropped option is an error, not ignored', () => {
    assert.equal(run('init', '2026-12-07-other', '--e2e', 'login').code, 2);
    assert.ok(!existsSync(join(repo, '.claude/agent-runs/2026-12-07-other')));
  });
  test('init, stage, state and commit keep a run state', () => {
    assert.equal(run('init', 'bad slug').code, 2);
    const init = run('init', '2026-12-07-orders-export', '--mode', 'single');
    assert.equal(init.code, 0, init.stderr);
    const plugin = JSON.parse(readFileSync(new URL('../../../.claude-plugin/plugin.json', import.meta.url), 'utf8'));
    assert.deepEqual(init.json.plugin, { name: plugin.name, version: plugin.version });
    assert.equal(readFileSync(join(repo, '.claude/agent-runs/.gitignore'), 'utf8'), '*\n');
    assert.equal(init.json.limits.maxFixRounds, 3);
    assert.equal(init.json.limits.withTests, false, 'test-writer is opt-in');
    assert.equal(init.json.limits.verifyEarly, false, 'the early verifier pass is opt-in');
    assert.equal(run('stage', '2026-12-07-orders-export', 'spec').json.stage, 'spec');
    assert.equal(run('state', '2026-12-07-orders-export', 'specId="SPEC-01"', 'round=2').json.round, 2);
    const c = run('commit', '2026-12-07-orders-export', 'plan', 'HEAD');
    assert.equal(c.json.commits[0].subject, 'init');
    assert.equal(c.json.planCommit.length, 40);
  });
  test('preflight on a clean feature branch with a spec', () => {
    const r = run('preflight', 'specs/2026-12-07-orders-export/spec.md');
    assert.equal(r.json.branch, 'feat/x');
    assert.equal(r.json.spec.status, 'approved');
    assert.deepEqual(r.json.problems, [], 'the run folder does not make the tree dirty');
    assert.equal(r.code, 0);
  });
  test('coverage exits 0 for a complete plan', () => {
    assert.equal(run('coverage', 'specs/2026-12-07-orders-export/spec.md', 'specs/2026-12-07-orders-export/plan.md').code, 0);
  });
  test('fixes starts and ends a round', () => {
    put('.claude/agent-runs/2026-12-07-orders-export/fixes.md', fixes([row('ARCH-1', 'fix'), row('ARCH-2', 'fix')]));
    assert.equal(run('fixes', '2026-12-07-orders-export', '--start-round').json.action, 'fix');
    put('.claude/agent-runs/2026-12-07-orders-export/fixes.md', fixes([row('ARCH-1', 'closed'), row('ARCH-2', 'fix')]));
    const end = run('fixes', '2026-12-07-orders-export', '--end-round');
    assert.equal(end.json.action, 'fix');
    const state = JSON.parse(readFileSync(join(repo, '.claude/agent-runs/2026-12-07-orders-export/state.json'), 'utf8'));
    assert.deepEqual(state.fixRounds[0].closed, ['ARCH-1']);
  });
  test('no test command: detect-checks and checks exit 2 with an explicit error and write no evidence', () => {
    for (const args of [['detect-checks', '2026-12-07-orders-export'], ['checks', '2026-12-07-orders-export', 'baseline'], ['checks', '2026-12-07-orders-export', 'evidence']]) {
      const r = run(...args);
      assert.equal(r.code, 2, args.join(' '));
      assert.equal(r.json.error, 'no-test-command');
      assert.ok(r.json.searched.some((s) => s.file === 'package.json' && /placeholder/.test(s.result)));
      assert.match(r.json.howTo, /--check/);
    }
    assert.ok(!existsSync(join(repo, '.claude/agent-runs/2026-12-07-orders-export/evidence-1')));
  });
  test('an explicit check is stored in the state and reused by later stages', () => {
    const slug = '2026-12-07-orders-export';
    assert.equal(run('detect-checks', slug, '--check', 'test=node --version').code, 0);
    assert.deepEqual(run('state', slug).json.checks, [{ name: 'test', cwd: '.', cmd: 'node --version' }]);
    const r = run('checks', slug, 'evidence', '--base', 'HEAD');
    assert.equal(r.code, 0, JSON.stringify(r.json));
    assert.equal(r.json.verdict, 'pass');
    assert.deepEqual(r.json.results.map((x) => [x.name, x.exit]), [['test', 0]]);
    const evidence = readFileSync(join(repo, r.json.dir, 'evidence.md'), 'utf8');
    assert.match(evidence, /# Evidence pack: 2026-12-07-orders-export/);
    assert.equal(r.json.delta.length, 40, 'a started fix round gives the delta base');
    assert.match(evidence, /delta base \(start of the last fix round\)/);
  });
  test('a missing tool is a failure: reported before the run, and never a pass', () => {
    const slug = '2026-12-07-orders-export';
    const before = run('detect-checks', slug, '--check', 'test=no-such-tool-xyz run');
    assert.equal(before.code, 1);
    assert.match(before.json.problems[0], /no-such-tool-xyz not found/);
    const r = run('checks', slug, 'evidence', '--label', 'missing');
    assert.equal(r.code, 1);
    assert.equal(r.json.verdict, 'fail');
    assert.equal(r.json.results[0].reason, 'command not found');
  });
  test('an unknown base commit is an error, not an empty diff', () => {
    assert.equal(run('checks', '2026-12-07-orders-export', 'evidence', '--base', 'nope').code, 2);
  });
});

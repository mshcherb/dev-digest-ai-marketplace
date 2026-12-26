#!/usr/bin/env node
// CLI for the /run-plan skill. Run from the root of the target repository:
//   node "<skill folder>/scripts/sdd.mjs" <command> …
// Commands
//   init <slug | specs/<slug>/plan.md> [--mode single|multi] [--max-fix-rounds N] [--with-tests] [--verify-early]
//        [--check "<name>=<command>"]… [--no-detect]
//                                                     create .claude/agent-runs/<slug>/state.json
//   state <slug> [key=value …]                        print the state, or set top-level keys (JSON values allowed)
//   stage <slug> <stage>                              record the current stage
//   commit <slug> <kind> <sha>                        record a commit of the run (plan, group, tests, fix, verify, docs)
//   preflight [<spec.md>]                             branch and clean tree; spec status when given
//   coverage <spec.md> <plan.md>                      V0: every AC/NFR covered by a step, traced and in a commit group
//   detect-checks [<slug>] [--packages <folders>] [--check …]… [--no-detect]
//                                                     list the checks that would run, without running them; with a
//                                                     slug, the options are stored in state.json for later stages
//   checks <slug> baseline|evidence [--packages <folders>|auto] [--base <ref>] [--delta <ref>] [--label <name>]
//          [--check …]… [--no-detect]                 run the checks into logs and write a summary; evidence
//                                                     also writes evidence.md, diff.patch and, after a fix
//                                                     round, delta.patch against the round's start HEAD
//   fixes <slug> [--max-rounds N] [--start-round | --end-round]
//                                                     validate fixes.md and say what the fix loop does next
// --check "<name>=<command>" runs in the root, --check "<name>@<folder>=<command>" in a folder; repeatable. A check
// counts as a test when its name starts with "test". --packages takes comma-separated folders ("." is the root).
// Every command prints JSON on stdout. Exit 0 = ok, 1 = the check found problems, 2 = usage, crash, no test command
// ("error": "no-test-command") or no executed test ("error": "no-checks-executed").
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CheckError, checksFor, cleanFolder, mergeChecks, parseCheck, ranNoTests, verdictOf } from './checks.mjs';
import { FEATURE_SLUG, coverage, fixDecision, fixesProblems, headerValue, parseFixes, slugOf } from './lib.mjs';

const root = process.cwd();
const runsDir = join(root, '.claude', 'agent-runs');
const runDir = (slug) => join(runsDir, slug);
const statePath = (slug) => join(runDir(slug), 'state.json');
const out = (value, code = 0) => {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
  process.exit(code);
};
const fail = (message) => out({ error: message }, 2);

const BIG = 256 * 1024 * 1024;
function sh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', maxBuffer: BIG, ...opts });
  return { code: r.status ?? 1, stdout: (r.stdout ?? '').trimEnd(), raw: r.stdout ?? '', stderr: (r.stderr ?? '').trim() };
}
const git = (...args) => sh('git', ['-c', 'core.quotePath=false', ...args]);
const lines = (text) => text.split('\n').filter(Boolean);

const SWITCHES = ['with-tests', 'verify-early', 'no-detect', 'start-round', 'end-round'];
/** Options of a command; an unknown one is an error, so a mistyped or dropped flag is never ignored. */
function flags(args, allowed) {
  const opts = { _: [], check: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('--')) {
      opts._.push(a);
      continue;
    }
    const key = a.slice(2);
    if (!allowed.includes(key)) fail(`unknown option ${a}`);
    if (SWITCHES.includes(key)) {
      opts[key] = true;
      continue;
    }
    const value = args[++i];
    if (value === undefined || value.startsWith('--')) fail(`${a} needs a value`);
    if (key === 'check') opts.check.push(parseCheck(value, root));
    else opts[key] = value;
  }
  return opts;
}

const slugArg = (slug) => (FEATURE_SLUG.test(slug ?? '') ? slug : fail('slug must be <YYYY-MM-DD>-<kebab-case>'));

/** The run folder. The runs folder ignores itself, so run files never make the tree dirty. */
function ensureRunDir(slug) {
  mkdirSync(runDir(slug), { recursive: true });
  const ignore = join(runsDir, '.gitignore');
  if (!existsSync(ignore)) writeFileSync(ignore, '*\n');
}

function readState(slug) {
  slugArg(slug);
  if (!existsSync(statePath(slug))) fail(`no run state for ${slug}: run "init" first`);
  return JSON.parse(readFileSync(statePath(slug), 'utf8'));
}
function writeState(slug, state) {
  state.updated = new Date().toISOString();
  writeFileSync(statePath(slug), `${JSON.stringify(state, null, 2)}\n`);
  return state;
}

/** Name and version of the plugin this script belongs to. */
function pluginInfo() {
  try {
    const { name, version } = JSON.parse(readFileSync(new URL('../../../.claude-plugin/plugin.json', import.meta.url), 'utf8'));
    return { name: name ?? 'unknown', version: version ?? 'unknown' };
  } catch {
    return { name: 'unknown', version: 'unknown' };
  }
}

/** Merge the check options into the state (when there is one) and return the ones in force. */
function checkOptions(slug, state, o) {
  const folders = o.packages && o.packages !== 'auto' ? o.packages.split(',').filter((f) => f.trim()).map(cleanFolder) : [];
  const opts = {
    explicit: mergeChecks(state?.checks ?? [], o.check),
    detect: !(o['no-detect'] || state?.noDetect),
    folders: [...new Set([...(state?.folders ?? []), ...folders])],
  };
  if (state) writeState(slug, Object.assign(state, { checks: opts.explicit, noDetect: !opts.detect, folders: opts.folders }));
  return opts;
}

const commands = {
  init(args) {
    const o = flags(args, ['mode', 'max-fix-rounds', 'with-tests', 'verify-early', 'check', 'no-detect']);
    const slug = slugArg(slugOf(o._[0] ?? '') ?? o._[0]);
    if (existsSync(statePath(slug))) fail(`state exists for ${slug}: use "state" or resume`);
    if (o.mode && !['single', 'multi'].includes(o.mode)) fail('--mode single|multi');
    const maxFixRounds = Number(o['max-fix-rounds'] ?? 3);
    if (!Number.isInteger(maxFixRounds) || maxFixRounds < 0) fail('--max-fix-rounds needs a whole number');
    ensureRunDir(slug);
    out(writeState(slug, {
      slug,
      folder: `specs/${slug}`,
      plugin: pluginInfo(),
      script: fileURLToPath(import.meta.url),
      branch: git('branch', '--show-current').stdout,
      startHead: git('rev-parse', 'HEAD').stdout,
      created: new Date().toISOString(),
      stage: 'preflight',
      limits: {
        mode: o.mode ?? null,
        maxFixRounds,
        maxParallel: 2,
        withTests: o['with-tests'] === true,
        verifyEarly: o['verify-early'] === true,
      },
      checks: mergeChecks([], o.check),
      noDetect: o['no-detect'] === true,
      folders: [],
      commits: [],
      fixRounds: [],
      agents: [],
      stages: [],
    }));
  },

  state(args) {
    const [slug, ...pairs] = args;
    const state = readState(slug);
    for (const pair of pairs) {
      const at = pair.indexOf('=');
      if (at < 1) fail(`expected key=value, got ${pair}`);
      const raw = pair.slice(at + 1);
      let value;
      try {
        value = JSON.parse(raw);
      } catch {
        value = raw;
      }
      state[pair.slice(0, at)] = value;
    }
    out(pairs.length ? writeState(slug, state) : state);
  },

  stage(args) {
    const [slug, stage] = args;
    if (!stage) fail('stage <slug> <stage>');
    const state = readState(slug);
    state.stage = stage;
    state.stages.push({ stage, at: new Date().toISOString() });
    out(writeState(slug, state));
  },

  commit(args) {
    const [slug, kind, sha] = args;
    if (!sha) fail('commit <slug> <kind> <sha>');
    const state = readState(slug);
    const subject = git('log', '-1', '--format=%s', sha);
    if (subject.code !== 0) fail(`unknown commit ${sha}`);
    state.commits.push({ kind, sha: git('rev-parse', '--short', sha).stdout, subject: subject.stdout });
    if (kind === 'plan') state.planCommit = git('rev-parse', sha).stdout;
    out(writeState(slug, state));
  },

  preflight(args) {
    const problems = [];
    if (git('rev-parse', '--git-dir').code !== 0) fail(`not a git repository: ${root}`);
    const branch = git('branch', '--show-current').stdout;
    if (!branch) problems.push('detached HEAD: check out a branch');
    if (['main', 'master'].includes(branch)) problems.push(`on ${branch}: create a feature branch first`);
    const dirty = git('status', '--porcelain').stdout;
    if (dirty) problems.push(`working tree not clean:\n${dirty.split('\n').slice(0, 15).join('\n')}`);
    let spec = null;
    if (args[0]) {
      if (!existsSync(args[0])) problems.push(`no spec at ${args[0]}`);
      else {
        const text = readFileSync(args[0], 'utf8');
        spec = {
          path: args[0],
          status: headerValue(text, 'Status'),
          specId: headerValue(text, 'Spec ID'),
          openMarkers: (text.match(/\[NEEDS CLARIFICATION/g) ?? []).length,
        };
        if (!/^approved\b/i.test(spec.status ?? '')) problems.push(`spec Status is "${spec.status ?? 'missing'}", not approved`);
      }
    }
    out({ ok: problems.length === 0, branch, head: git('rev-parse', '--short', 'HEAD').stdout, spec, problems },
      problems.length ? 1 : 0);
  },

  coverage(args) {
    const [spec, plan] = args;
    if (!spec || !plan || !existsSync(spec) || !existsSync(plan)) fail('coverage <spec.md> <plan.md>');
    const result = coverage(readFileSync(spec, 'utf8'), readFileSync(plan, 'utf8'));
    out(result, result.ok ? 0 : 1);
  },

  'detect-checks'(args) {
    const o = flags(args, ['packages', 'check', 'no-detect']);
    const slug = o._[0];
    const opts = checkOptions(slug, slug ? readState(slug) : null, o);
    const { checks, searched, foldersWithoutTest } = checksFor(root, opts);
    const problems = [];
    for (const c of checks) {
      const tool = c.cmd.split(/\s+/)[0];
      if (!/^[\w./-]+$/.test(tool)) continue; // an env assignment or a subshell: only running it can tell
      if (sh('sh', ['-c', 'command -v "$1"', 'sh', tool], { cwd: join(root, c.cwd) }).code !== 0) problems.push(`${c.id}: ${tool} not found`);
    }
    const missingFolders = opts.folders.filter((f) => !existsSync(join(root, f)));
    out({ ok: problems.length === 0, checks, foldersWithoutTest, missingFolders, searched, problems }, problems.length ? 1 : 0);
  },

  checks(args) {
    const o = flags(args, ['packages', 'base', 'delta', 'label', 'check', 'no-detect']);
    const [slug, kind] = o._;
    if (!['baseline', 'evidence'].includes(kind)) fail('checks <slug> baseline|evidence');
    slugArg(slug);
    const state = existsSync(statePath(slug)) ? readState(slug) : null;
    const base = o.base ?? state?.planCommit ?? 'HEAD';
    const delta = (kind === 'evidence' ? o.delta ?? state?.fixRounds.at(-1)?.head : null) ?? null;
    for (const ref of [base, delta].filter(Boolean)) {
      if (git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`).code !== 0) fail(`unknown commit ${ref}`);
    }
    const label = o.label ?? (kind === 'baseline' ? 'baseline' : `evidence-${state?.fixRounds.length ?? 0}`);
    if (!/^[\w.-]+$/.test(label) || /^\.+$/.test(label)) fail('--label takes letters, digits, ".", "_" and "-"');
    const opts = checkOptions(slug, state, o);
    const changed = [
      ...lines(git('diff', '--name-only', base).stdout),
      ...lines(git('ls-files', '--others', '--exclude-standard').stdout),
    ];
    const folders = [...new Set([...opts.folders, ...(!o.packages || o.packages === 'auto' ? changed.map((f) => dirname(f)) : [])])];
    const { checks: list, foldersWithoutTest } = checksFor(root, { ...opts, folders });

    ensureRunDir(slug);
    const dir = join(runDir(slug), label);
    mkdirSync(dir, { recursive: true });
    const results = [];
    for (const [i, check] of list.entries()) {
      const log = join(dir, `${i + 1}-${check.id.replace(/[^a-z0-9-]+/gi, '_')}.log`);
      const r = spawnSync('sh', ['-c', check.cmd], {
        cwd: join(root, check.cwd), encoding: 'utf8', timeout: 30 * 60_000, maxBuffer: BIG,
        env: { ...process.env, CI: process.env.CI ?? 'true' }, // no watch mode, no snapshot writes
      });
      const text = `$ (cd ${check.cwd} && ${check.cmd})\n${r.stdout ?? ''}${r.stderr ?? ''}`;
      writeFileSync(log, text);
      const exit = r.status ?? -1;
      const reason = r.error?.code === 'ETIMEDOUT' ? 'timed out'
        : r.error ? `crashed: ${r.error.message}`
          : r.signal ? `killed by ${r.signal}`
            : exit === 127 ? 'command not found'
              : exit === 126 ? 'command not executable'
                : exit === 0 && check.kind === 'test' && ranNoTests(check.cmd, text) ? 'no tests ran' : null;
      results.push({
        name: check.id, kind: check.kind, cwd: check.cwd, cmd: check.cmd, source: check.source, exit,
        verdict: exit === 0 && !reason ? 'pass' : r.error?.code === 'ETIMEDOUT' ? 'timeout' : 'fail',
        reason, log: log.slice(root.length + 1), tail: text.trimEnd().split('\n').slice(-12).join('\n'),
      });
    }
    const verdict = verdictOf(results);
    const failed = results.filter((r) => r.verdict !== 'pass').map((r) => r.name);
    const summary = {
      ...(verdict === 'error' ? { error: 'no-checks-executed' } : {}),
      kind, label, verdict, base, delta, folders, foldersWithoutTest, dir: dir.slice(root.length + 1), failed,
      results: results.map(({ tail, ...r }) => r),
    };
    if (kind === 'evidence') writeEvidence(dir, { base, delta, folders, foldersWithoutTest, verdict, results, slug, state });
    writeFileSync(join(dir, 'summary.json'), `${JSON.stringify({ ...summary, results }, null, 2)}\n`);
    out(summary, { pass: 0, fail: 1, error: 2 }[verdict]);
  },

  fixes(args) {
    const o = flags(args, ['max-rounds', 'start-round', 'end-round']);
    const slug = o._[0];
    const state = readState(slug);
    const file = join(runDir(slug), 'fixes.md');
    if (!existsSync(file)) fail(`no ${file}`);
    const rows = parseFixes(readFileSync(file, 'utf8'));
    const problems = fixesProblems(rows);
    if (problems.length) out({ ok: false, problems }, 1);
    const decision = fixDecision(rows, state.fixRounds, Number(o['max-rounds'] ?? state.limits.maxFixRounds));
    if (o['start-round'] && decision.action === 'fix') {
      state.fixRounds.push({ round: state.fixRounds.length + 1, open: decision.open, closed: [], head: git('rev-parse', 'HEAD').stdout });
      writeState(slug, state);
    }
    if (o['end-round']) {
      const last = state.fixRounds.at(-1);
      if (!last) fail('no round to end');
      last.closed = rows.filter((r) => r.status === 'closed' && last.open.includes(r.id)).map((r) => r.id);
      writeState(slug, state);
    }
    out({ ok: true, rows: rows.length, ...decision, rounds: state.fixRounds.length });
  },
};

function writeEvidence(dir, { base, delta, folders, foldersWithoutTest, verdict, results, slug, state }) {
  const text = (...a) => git(...a).stdout;
  writeFileSync(join(dir, 'diff.patch'), git('diff', base).raw);
  if (delta) writeFileSync(join(dir, 'delta.patch'), git('diff', delta).raw);
  const body = [
    `# Evidence pack: ${slug}`,
    '',
    `- base: \`${base}\` · HEAD: \`${text('rev-parse', 'HEAD')}\` · branch: \`${text('branch', '--show-current')}\``,
    `- spec: \`${state?.folder ?? '?'}/spec.md\` · plan: \`${state?.folder ?? '?'}/plan.md\``,
    `- verdict of the checks: ${verdict}`,
    `- touched folders: ${folders.join(', ') || 'none'}`,
    ...(foldersWithoutTest.length ? [`- folders with a manifest but no test command of their own: ${foldersWithoutTest.join(', ')}`] : []),
    `- diff: \`${join(dir, 'diff.patch').slice(root.length + 1)}\` (untracked files are not in it, see below)`,
    ...(delta ? [
      `- delta base (start of the last fix round): \`${delta}\` · delta: \`${join(dir, 'delta.patch').slice(root.length + 1)}\``,
      '', '## git diff --stat <delta base>', '```', text('diff', '--stat', delta) || '(none)', '```',
    ] : []),
    '',
    '## git status --short --untracked-files=all',
    '```', text('status', '--short', '--untracked-files=all') || '(clean)', '```',
    '## git diff --stat',
    '```', text('diff', '--stat', base) || '(none)', '```',
    '## untracked files',
    '```', text('ls-files', '--others', '--exclude-standard') || '(none)', '```',
    `## git log --oneline ${base}..HEAD`,
    '```', text('log', '--oneline', `${base}..HEAD`) || '(none)', '```',
    '## Commands',
    '| command | exit | verdict | log |',
    '|---|---|---|---|',
    ...results.map((r) => `| \`${r.cmd.replace(/\|/g, '\\|')}\` (${r.name}) | ${r.exit} | ${r.verdict}${r.reason ? ` — ${r.reason}` : ''} | \`${r.log}\` |`),
    '',
    '## Output tails (last lines; full output in the log files)',
    ...results.flatMap((r) => [`### ${r.name} (exit ${r.exit})`, '```', r.tail, '```']),
  ];
  writeFileSync(join(dir, 'evidence.md'), `${body.join('\n')}\n`);
}

const [command, ...rest] = process.argv.slice(2);
try {
  if (!Object.hasOwn(commands, command ?? '')) fail(`unknown command "${command ?? ''}"; see the header of this file`);
  commands[command](rest);
} catch (error) {
  if (error instanceof CheckError) out(error.body, 2);
  fail(error.message);
}

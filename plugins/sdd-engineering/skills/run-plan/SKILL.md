---
name: run-plan
disable-model-invocation: true
description: User-only /sdd-engineering:run-plan. Executes an approved, committed Development Plan (specs/<slug>/plan.md) as an orchestrator over subagents - finds the project's test command first and stops when there is none, a baseline test run, the implementer per commit group (it also writes the plan's tests; two implementers at once only for parallel groups in different packages), an evidence pack, architecture and security reviews, fix rounds with delta re-reviews until the findings are closed or a stop condition asks the user, and a final plan-verifier report saved as verification.md. test-writer and an early plan-verifier pass are opt-in flags. spec-creator and implementation-planner are not part of it; run them by hand first. Commits each stage; never pushes.
argument-hint: '<specs/<slug>/plan.md | slug> [--mode single|multi] [--check "test=<command>"] [--no-detect] [--with-tests] [--verify-early] [--max-fix-rounds N]'
---

# /sdd-engineering:run-plan — execute an approved plan

You are the orchestrator. Subagents do the work; you route inputs and outputs, keep the run state, ask the
user at the gates and commit. Run in the main session: subagents cannot start subagents or ask the user.
The spec and the plan exist already: `sdd-engineering:spec-creator` and `sdd-engineering:implementation-planner`
are run by hand before this command. Never start them from here.

## Rules for the whole run
- **Delegate, do not do.** Code, tests and reviews come from the agents (see "Agents"). You edit only
  `state.json` through the script, `fixes.md` in the run folder, and files the user hands you.
- **Pass paths, not text.** Agents read `spec.md`, `plan.md`, evidence and logs themselves. Never paste a whole
  spec, plan, diff or log into a prompt, and never Read a whole log: use `summary.json` and its tails.
- **State on disk.** `node "${CLAUDE_SKILL_DIR}/scripts/sdd.mjs"` (written `sdd.mjs` below; run it from the root
  of the target repository; JSON on stdout) keeps `.claude/agent-runs/<slug>/state.json` in that repository;
  the `agent-runs` folder ignores itself in git. Record every stage (`stage`) and commit (`commit`). After a
  context compaction, Read `${CLAUDE_SKILL_DIR}/SKILL.md` and `state.json` again and continue from `stage`
  (`script` in the state is the absolute path of `sdd.mjs`). Never write into the plugin folder.
- **Questions.** An agent's `needs-input` questions go to the user: up to 4 at a time with AskUserQuestion
  (the agent's options, its recommendation first), more as one numbered list in your message, then wait.
  Send the answers back to the same agent with SendMessage (its agent id), never to a new one. Never answer
  for the user; an assumption of yours is marked as yours.
- **No AskUserQuestion** (a non-interactive run): write the question and its options as text in your message and
  end the turn there. This holds for the gate and for every other question. Never approve or choose for the user.
- **Agents run in the current tree:** never pass `isolation`. Read-only agents may run in parallel; at most
  two writing agents at once, and only as step 2 allows.
- **Commits** use explicit paths, never `git add -A`, `.` or `-u`. End every message with the attribution
  trailer your session requires. Never push, never open a PR, never amend or rewrite history.
- **Stop and ask** when an agent reports `blocked`, a script exits 2, or anything would need a change the
  approved spec or plan does not cover. A spec or plan change goes back to the user, who reruns
  `sdd-engineering:spec-creator` or `sdd-engineering:implementation-planner`.

## Agents
Always used: `sdd-engineering:implementer`, `sdd-engineering:plan-verifier`,
`architecture-review:architecture-reviewer`.

Optional, used only if the project or another plugin provides an agent or skill of that name (your list of
available agents and skills shows it, possibly with a plugin prefix): `test-writer`, `security-reviewer`,
`doc-writer`, `/pr-self-review`. When one is absent, continue without it and name it in the final report, for
example "security review: not run, no security-reviewer agent". Never present a skipped review as a clean one.
- `--with-tests` without a `test-writer`: say so at the gate; the implementer writes the tests, as without the flag.
- A plan step with `owner: doc-writer` and no `doc-writer`: the implementer does the step with its group.

## Options (defaults are the cheap first-run setup)
| Flag | Default | Effect |
|---|---|---|
| `--mode single\|multi` | asked at the gate | `multi` lets two implementers run at once for groups the plan marks as parallel |
| `--check "<name>=<command>"` | detected | a check command, repeatable; `"<name>@<folder>=<command>"` runs it in a folder. See "Checks" |
| `--no-detect` | off | run only the `--check` commands, ignore the manifests |
| `--with-tests` | off | `test-writer` writes the acceptance tests from the spec with red/green proof (step 3), and test gaps in fix rounds go to it |
| `--verify-early` | off | a first `plan-verifier` pass runs beside the architecture review (step 4), so plan gaps join the first fix round |
| `--max-fix-rounds N` | 3 | the fix loop stops and asks after N rounds |

Without `--with-tests` the implementer writes the tests the plan's test plan lists (named `AC-NN: …`) as part
of its steps; there is no separate red proof, and the final verifier's traceability shows what has no test.

## Checks: which commands test this project
The run is worth nothing without a command that runs the project's tests. Sources, in this order:
1. `--check` options from the user.
2. The project's own instructions. Before `detect-checks`, read `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING*` and
   `README*` in the root and in the touched folders, and pass the test, typecheck and lint commands they name with
   `--check`. Pass a command exactly as written there; a command in no file and not from the user is an invention.
   Do not pass one that deploys, publishes, pushes or changes data outside the working tree: ask the user.
3. Manifests, detected by the script in the touched folders, their parents and the root: `package.json` scripts,
   pytest configuration, a Makefile `test` target, `go.mod`, `Cargo.toml`.

A check counts as a test when its name starts with `test` (`test`, `test:unit`, `test@packages/api`). Names
that start with `typecheck` or `lint` replace the detected check of that kind in the same folder, and so does
`test`. Options given once are stored in `state.json` and reused by every later stage.

**`error: "no-test-command"` (exit 2): stop the run.** Do not start the gate, the baseline or any agent. Tell the
user plainly that no test command was found, list what was searched (`searched`) and what was found but is not a
test (`foundButNotTests`), and how to provide one: `/sdd-engineering:run-plan <slug> --check "test=<command>"`, a `test` script in
the manifest, or a line in `CLAUDE.md`. Never continue with a "clean" result, never invent a command, never pass a
command that does nothing. The user's command → run `detect-checks` again with it.

A missing tool, a crash and a timeout are failures, not passes. `error: "no-checks-executed"` (exit 2) means that
nothing was tested: stop and ask. If a check exits 0 but its tail shows that no test ran, treat it as a failure
and say so.

## Preconditions
1. Slug from the plan path or the argument. No `state.json` → `sdd.mjs init <slug>` with the flags.
2. `sdd.mjs preflight specs/<slug>/spec.md`: a clean tree on a feature branch, spec `approved`.
3. `sdd.mjs coverage specs/<slug>/spec.md specs/<slug>/plan.md` exits 0. Problems → show them and stop: the
   user fixes the plan with `sdd-engineering:implementation-planner`.
4. `spec.md` and `plan.md` are committed (`git log -1 -- <file>` finds them, the tree is clean). If
   `planCommit` is not in the state, `sdd.mjs commit <slug> plan <sha of the last plan.md commit>`.
5. **Checks.** Read the project's instructions (see "Checks"), then
   `sdd.mjs detect-checks <slug> --packages <folders of the commit groups> [--check "<name>=<command>"]…`
   (comma-separated folder paths, `.` for the root). Exit 2 with `no-test-command` → stop as described above.
   Exit 1 → a tool is not installed: show `problems` and stop until the user fixes it or gives another command.
   `foldersWithoutTest` and `missingFolders` → show them at the gate.
6. **★ Gate.** No `approvedRun` in the state: show the commit groups, the test plan, the check commands with
   their source, the optional agents that are absent and the options in force, and ask: run single / run multi
   (only if the plan has parallel groups) / stop. Approval also allows every commit of the run (groups, tests,
   fixes, verification, docs), with explicit paths and no push; say so. Only the user's answer opens the gate: if
   it cannot be asked, stop here with the question in text. Then `state <slug> mode="…" approvedRun=true`.

## Steps

### 1. Baseline
`stage <slug> baseline`; `sdd.mjs checks <slug> baseline --packages <folders of the commit groups>`.
Failures are earlier failures: they stay in `baseline/summary.json` and go to every agent as "known red", not
to be fixed. If the baseline cannot run at all (exit 2, or a `reason` such as `command not found`), stop and ask.

### 2. Implementation, one commit per group
`stage <slug> implement`. Take the groups of `### Commit plan` in order.
- **single mode** or a group with `may run beside: none`: one `sdd-engineering:implementer` for the group.
- **multi mode** and two groups that the plan marks as beside each other, in different packages: start the two
  implementers in one message. Never more than two writing agents at once.
- Prompt: the plan path, the group id(s) and their steps, the run folder `.claude/agent-runs/<slug>/`, the
  baseline summary path, the check commands for its folders, and "reply with the report; put logs in the run
  folder". Without `--with-tests` (or without a `test-writer`) add: "write the tests the plan's test plan lists
  for your steps, each named `AC-NN: …`; steps with `owner: test-writer` are yours".
- A step with `owner: doc-writer` goes to `doc-writer` after the group; `owner: test-writer` goes to
  `test-writer` only with `--with-tests`.
- Report `done` → commit the group: the files in `git status --porcelain` under the group's package (and the
  shared paths its steps name, such as a lockfile or a migration), message from the commit plan;
  `sdd.mjs commit <slug> group <sha>`. `partial` or `blocked` → show the reason and ask: retry with
  notes / skip the group (its ACs stay open) / stop.
- Collect every report's "Candidate lessons", "Criteria without a test" and "Handoff to reviewers".

### 3. Tests from the spec (only with `--with-tests` and a `test-writer`)
`stage <slug> tests`. One `test-writer` with: `specs/<slug>/spec.md`, the AC/NFR ids from the plan's test plan
that still lack a test (with the implementers' "Criteria without a test"), the target files, the baseline
path and the check commands. Commit the new tests as `test(<slug>): acceptance tests (AC-…)`;
`sdd.mjs commit <slug> tests <sha>`.
Its "Suspected bugs", and without this step the implementers' "Criteria without a test", become
`GAP-<id>` rows with status `open` in `fixes.md` (step 5).

### 4. Evidence and reviews
`stage <slug> review`; `sdd.mjs checks <slug> evidence` → `evidence-0/evidence.md`. A check that fails here and
passed in the baseline is a `GAP-check-<n>` row in `fixes.md` (step 5), with the check name in `where`.
Then, in one message:
- `architecture-review:architecture-reviewer`: the evidence path; "full review".
- `sdd-engineering:plan-verifier`, only with `--verify-early`: spec, plan, evidence path and the agents' reports;
  "first pass: write no file, reply with the whole report".
- `security-reviewer`, if there is one, only when the diff touches an attack surface (routes or other entry
  points, authentication, prompts with untrusted or model text, link fetching, process or shell handling,
  secrets, logging, rendering of untrusted Markdown, HTML or links, `.claude/`): the evidence path. An attack
  surface was touched and there is no such agent → say so in the final report.

### 5. Fix rounds
Write `.claude/agent-runs/<slug>/fixes.md`, one table, one row per finding:
`| id | source | status | where | summary |`.
- ids: `ARCH-n` (architecture finding), `SEC-n` (security finding), `GAP-<item id>` (plan-verifier row
  `Partial` or `Missing`, an open traceability row, a missing test, a newly failing check or a suspected bug),
  numbered once and never reused.
- status: `open` for a new row. Triage each `open` row yourself, from the report and the code it cites:
  `fix` (introduced by this change and in scope), `pre-existing` (the reviewer's "Pre-existing" section, or a
  line the change did not add), `disputed` (you believe the finding is wrong, or the fix would change the
  approved spec or plan). Never mark a row `wontfix` yourself.
No rows at all → step 6. Otherwise loop:
1. `sdd.mjs fixes <slug> --start-round` and act on `action`:
   - `triage` → triage the `open` rows, run it again;
   - `ask` → ask the user about each `disputed` row (fix / wontfix, with your reason), update, run again;
   - `done` → step 6;
   - `stop` → show the reason and the rows; ask: one more round / accept the rest as follow-ups (`wontfix`)
     / stop the run. One more round: `state <slug> limits=…` with `maxFixRounds` + 1.
   - `fix` → continue (the round is recorded with its HEAD).
2. `sdd-engineering:implementer` in fix mode: the plan path, the fixes file path, the round's ids, the run
   folder. A `GAP` row about a missing test goes to `test-writer` with `--with-tests`, else to the implementer
   with the rest.
3. Commit `fix(<slug>): review round N (<ids>)`; `sdd.mjs commit <slug> fix <sha>`.
4. `sdd.mjs checks <slug> evidence --label evidence-<N>`. The pack gets `delta.patch` against the round's
   start HEAD.
5. Re-review only the delta, in one message:
   - `architecture-review:architecture-reviewer` in re-review mode: the new evidence path (it names
     `delta.patch` and the delta base) and the fixes file (its `ARCH` rows are the previous findings);
   - `sdd-engineering:plan-verifier` first pass again only with `--verify-early` and if the round had `GAP` rows;
   - `security-reviewer`, if there is one, only if it had `SEC` rows or the delta touches an attack surface.
   A `GAP` row without a verifier pass is closed when the implementer's report shows the fix and the new
   evidence pack passes.
6. Update `fixes.md`: a confirmed closed row → `closed`; still open → stays `fix`; a new finding → a new row
   `open`. Then `sdd.mjs fixes <slug> --end-round` and go back to 1.

### 6. Final verification
`stage <slug> verify`. If HEAD changed since the last evidence pack, collect a new one
(`--label evidence-final`). Start `sdd-engineering:plan-verifier` with the spec, the plan, that evidence path
and the reports: "final pass: save verification.md". Status `gaps` or open traceability rows → show them and
ask: another fix round (back to step 5 with new `GAP` rows) / accept as open in the report. Commit
`specs/<slug>/verification.md` as `docs(verify): <slug>`; `sdd.mjs commit <slug> verify <sha>`.

### 7. Docs and lessons
`stage <slug> docs`. If the plan has documentation steps not done yet, or the change alters documented
behaviour, start `doc-writer`, if there is one, with the spec, plan and changed files. Record the collected
candidate lessons once through the `sdd-engineering:engineering-insights` skill. Commit docs and the lessons
file together as `docs(<slug>): documentation and lessons`; `sdd.mjs commit <slug> docs <sha>`.
`stage <slug> done`.

### 8. Report
In the language of the user: the plugin name and version (`plugin` in `state.json`), the commits (kind, sha,
subject), the check commands that ran with their verdicts, folders without a test command, the verification
status and open rows, the fix rounds and how they ended, optional agents that were absent and what was
therefore not run, follow-ups (pre-existing and declined findings), what was not verified, the options in
force, and the next steps: `/pr-self-review` if the project has it, then push and the PR (its text names
`spec.md`, `plan.md` and `verification.md`), then a retrospective of the run, which the user can start with
`/sdd-engineering:workflow-retro`. Stop there.

## Limits on a first run
At most two writing agents at once; reviewers in parallel. All checks run with every evidence pack, not after
each group. No check is ever skipped: one that cannot run is a failure with its reason, never `pass`.

Tests of the script: `node --test "${CLAUDE_SKILL_DIR}/scripts/sdd.test.mjs"`.

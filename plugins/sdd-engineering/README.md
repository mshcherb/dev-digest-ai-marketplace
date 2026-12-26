# sdd-engineering

Spec-driven development: specify, plan, implement and verify a feature, with one agent per role.

## Contents

| Type | Name | Purpose |
| :- | :- | :- |
| Agent | `sdd-engineering:spec-creator` | Writes `spec.md`: what and why, with numbered acceptance criteria. Can also review an existing spec |
| Agent | `sdd-engineering:implementation-planner` | Turns an approved spec into `plan.md`: steps, tests, commit groups |
| Agent | `sdd-engineering:implementer` | Carries out the plan, writes its tests and runs the checks. Does not commit |
| Agent | `sdd-engineering:plan-verifier` | Checks every item of the spec and plan against evidence and writes `verification.md` |
| Skill | `sdd-engineering:run-plan` | Runs a committed plan: baseline, implementation, reviews, fix rounds, verification. User-only |
| Skill | `sdd-engineering:workflow-retro` | Reports tokens, time and cost of a finished run, with actions. User-only |
| Skill | `sdd-engineering:engineering-insights` | Reads and records lessons in `insights.md` during tasks that change code |
| Reference | `references/stack-skills.md` | Which `engineering-paved-path` skill fits which stack. Read on demand by the planner and the implementer |

User-only skills start only when you type their slash command. Claude can load `engineering-insights` by itself.

## Workflow

Work on a feature branch: `run-plan` refuses `main` and `master`.

1. **Specify.**

   ```
   Use sdd-engineering:spec-creator to write a spec for CSV export of the orders list.
   ```

   The agent cannot ask you directly. It returns numbered questions, usually before it writes any file, and may return more rounds. **You must answer them**; Claude passes the answers back to the same agent. It may also request research, which Claude runs with `research-tools:researcher`.

2. **Approve.** Read `spec.md`. The agent sets `Status: approved` only after your explicit approval and with no open question left:

   ```
   I approve the spec. Ask the same spec-creator to set it to approved.
   ```

3. **Plan.**

   ```
   Use sdd-engineering:implementation-planner on specs/2026-01-15-orders-csv-export/spec.md.
   ```

   If the spec has gaps, the planner returns questions instead of a plan.

4. **Commit** `spec.md` and `plan.md`. `run-plan` needs both committed and a clean working tree.

5. **Run.**

   ```
   /sdd-engineering:run-plan specs/2026-01-15-orders-csv-export/plan.md
   ```

   It shows the commit groups, the test plan and the check commands, then waits for your approval. That approval covers all commits of the run. It never pushes and never opens a PR. After that it runs a baseline, one implementer per commit group, the reviews, fix rounds (three by default) and the final verification.

6. **Review the run** (optional). Best in the same session:

   ```
   /sdd-engineering:workflow-retro
   ```

### Options of run-plan

| Option | Effect |
| :- | :- |
| `--mode single\|multi` | `multi` runs two implementers at once for groups that the plan marks as parallel. Asked if not given |
| `--check "<name>=<command>"` | Adds a check command, see below. Repeatable |
| `--no-detect` | Uses only the `--check` commands and ignores the manifests |
| `--with-tests` | A separate `test-writer` agent writes the acceptance tests, if you have one |
| `--verify-early` | Adds a first `plan-verifier` pass before the fix rounds |
| `--max-fix-rounds N` | Asks you after N fix rounds. Default: 3 |

## Files it creates

All paths are in your repository.

| Path | Written by | Commit it? |
| :- | :- | :- |
| `specs/<YYYY-MM-DD>-<feature>/spec.md` | `spec-creator` | Yes, by you |
| `specs/<YYYY-MM-DD>-<feature>/plan.md` | `implementation-planner` | Yes, by you |
| `specs/<YYYY-MM-DD>-<feature>/verification.md` | `plan-verifier` | `run-plan` commits it |
| `.claude/agent-runs/<YYYY-MM-DD>-<feature>/` | `run-plan`: state, logs, evidence, `fixes.md` | No. The `agent-runs` folder has its own `.gitignore` that ignores everything in it |
| `insights.md`, nearest to the code or in the root | `engineering-insights` | Yes. `run-plan` commits its own entries |
| `docs/retros/ledger.md` | `workflow-retro`, one row per run | Your choice. Uncommitted, it makes the tree dirty and blocks the next `run-plan` |

## Test commands

`run-plan` needs a command that runs your tests. Sources, in this order:

1. `--check` options.
2. Commands named in `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING*` and `README*`, in the root and the touched folders.
3. Manifests in the touched folders, their parents and the root: `package.json` scripts, pytest configuration, a `test` target in a Makefile, `go.mod`, `Cargo.toml`.

```
/sdd-engineering:run-plan 2026-01-15-orders-csv-export --check "test=npm test" --check "test:unit@packages/api=pnpm run test:unit" --check "lint=npm run lint"
```

- The form is `<name>=<command>` for the repository root, or `<name>@<folder>=<command>` for a folder.
- A check counts as a test only when its name starts with `test`. A linter or type checker under such a name is rejected.
- An explicit check replaces the detected checks of the same kind (test, typecheck, lint) in the same folder.

**No test command found:** the run stops with `no-test-command` before the baseline and before any implementation, and lists what it searched. It does not invent a command. A missing tool, a crash or a timeout counts as a failure, not as a pass.

The check commands run on your machine through `sh`, with your privileges.

## Permissions

| Agent | Tools |
| :- | :- |
| `spec-creator` | `Read`, `Grep`, `Glob`, `Write`, `Edit` |
| `implementation-planner` | `Read`, `Grep`, `Glob`, `Write`, `Edit`, `Skill` |
| `implementer` | `Read`, `Grep`, `Glob`, `Edit`, `Write`, `Bash`, `Skill` |
| `plan-verifier` | `Read`, `Grep`, `Glob`, `Write`, `Edit` |
| `architecture-review:architecture-reviewer` | `Read`, `Grep`, `Glob`, `Skill` |
| `research-tools:researcher` | `Read`, `Grep`, `Glob`, `WebSearch`, `WebFetch` |

`run-plan` runs in your main session with that session's tools, and commits from there.

**The tool list is a real limit. The path limits are not.** `spec-creator` is told to write only `spec.md`, the planner only `plan.md`, the verifier only `verification.md`, and the implementer only the files of its steps, with read-only git commands. These are instructions in the prompt; nothing in this plugin enforces them. The plugin cannot attach hooks or a permission mode to its agents: Claude Code [ignores `hooks` and `permissionMode` in plugin agents](https://code.claude.com/docs/en/sub-agents).

What you can do: review the diff, and add your own [permission rules](https://code.claude.com/docs/en/permissions) in `.claude/settings.json`, for example:

```json
{
  "permissions": {
    "deny": ["Bash(git push *)", "Edit(.env)", "Edit(/.claude/settings.json)"],
    "ask": ["Edit(/package.json)"]
  }
}
```

- `Edit(<path>)` also covers `Write`; a `Write(<path>)` rule does not match. A leading `/` in project settings means the project folder.
- Rules apply to the whole session, not to one agent: a deny rule for `src/` would block the implementer too.
- Rules are not a sandbox: `Bash(git push *)` does not match `git -C . push`, and a script started through Bash can still write files.
- You can copy an agent file to `.claude/agents/` and add hooks there. `run-plan` still starts the agents of the plugin, not your copy.

## Optional agents, not shipped

`run-plan` uses these if your project or another plugin provides them under these names. If one is absent, the run continues and the final report names it and what was not run.

| Name | When absent |
| :- | :- |
| `test-writer` | The implementer writes the tests of the plan, also with `--with-tests` |
| `security-reviewer` | **No security review is done** |
| `doc-writer` | The implementer does the documentation steps of the plan |
| `/pr-self-review` | It is not suggested as a next step |

## Models

`spec-creator` and `implementation-planner` inherit the model of your session. `implementer`, `plan-verifier`, `architecture-reviewer` and `researcher` use `sonnet`.

## workflow-retro

- It uses a Node.js script, `scripts/retro.mjs`, instead of the Python `analyze_journals.py` of the course material.
- It reads the Claude Code session logs of the current project under `~/.claude/projects`, only when you type the command. The script prints metrics, titles, agent descriptions and file paths, not prompts or tool output.
- By default it covers the latest session and its subagents. `deep` adds sessions launched from it. You can name another session by id or title.
- Cost is an estimate at API list prices, from a table in `scripts/lib.mjs` that carries its source and date (2026-12-26). It is not your bill. A model that is not in the table makes the total `unknown`.

## Known limits

- Since 1.1.0, `spec-creator` does not finish a spec while a mandatory requirement has no acceptance criterion: it asks you about that requirement and the spec stays `draft`. This is a rule of the agent, not a check by a script. `run-plan` checks only that no `[NEEDS CLARIFICATION]` marker is open and that the plan covers the `AC-NN` and `NFR-NN` ids. In the Traceability table, `—` is left only for optional, proposed or out-of-scope items.
- `run-plan` works only with `specs/<YYYY-MM-DD>-<feature>/` in the repository root. `spec-creator` can write to another folder if your project defines one, but `run-plan` does not support that.
- `run-plan` runs all checks with each evidence pack, so slow test suites make long runs.
- Without architecture documents in your project, the architecture review returns `no-rules`.
- `workflow-retro` does not find sessions that ran in another git worktree unless it is given their log folder.

## Evals

See [evals/README.md](evals/README.md).

## Requirements

- Node.js >= 22 for the plugin scripts
- git, and a project that is a git repository

## Dependencies

- `engineering-paved-path` ^1.0.0: technical skills for the planner and implementer, diagrams for the spec
- `research-tools` ^1.0.0: research requests of `spec-creator`
- `architecture-review` ^1.0.0: architecture review in `run-plan`

Claude Code installs them with this plugin.

## Install

```
/plugin marketplace add mshcherb/dev-digest-ai-marketplace
/plugin install sdd-engineering@dev-digest-ai-marketplace
```

Supported versions: [COMPATIBILITY.md](COMPATIBILITY.md).

## Licence

[MIT](https://github.com/mshcherb/dev-digest-ai-marketplace/blob/main/LICENSE). No third-party content in this plugin; for the skills it depends on, see [docs/THIRD-PARTY.md](https://github.com/mshcherb/dev-digest-ai-marketplace/blob/main/docs/THIRD-PARTY.md).

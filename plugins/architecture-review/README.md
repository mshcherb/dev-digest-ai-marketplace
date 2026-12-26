# architecture-review

A read-only agent that checks one change against the architecture rules your project has written down. It has no rules of its own.

## Contents

| Type | Name | Purpose |
| :- | :- | :- |
| Agent | `architecture-review:architecture-reviewer` | Reports broken architecture and boundary rules, each with its source and `file:line` evidence |

## Input

| Input | Required |
| :- | :- |
| Base ref | Yes. Without it the review continues and lists the gap |
| The diff, a patch file or the list of changed files | Yes. Without it the status is `incomplete` |
| Output, command and exit code of the project's own boundary checks | If the project has such checks |
| Path of an evidence pack that holds these items | No |
| For a re-review after fixes: the fixes file and the delta since the fix round started | In a re-review |

`/sdd-engineering:run-plan` passes all of this. To use the agent alone:

```
Use architecture-review:architecture-reviewer on this branch. Base: main. Run our boundary check first and give the agent the diff, the changed files and the check output.
```

**The agent has no `Bash`.** It cannot run `git diff` or a boundary check itself: you or the main session must run them and pass the output. A check with no usable output is reported as not verified, never as a pass.

## How the rule map is built

Before it judges any code, the agent reads the sources that exist:

- `CLAUDE.md` and `AGENTS.md`, in the root and in the touched folders and their parents
- `ARCHITECTURE.md`, `docs/architecture*`
- decision records in `docs/adr/`, `docs/decisions/`, `adr/`
- `CONTRIBUTING` and the README sections on structure
- documents that those sources name
- boundary configs: dependency-cruiser, ESLint boundaries and `no-restricted-imports`, import-linter, ArchUnit, Nx tags, tsconfig `references`

Each rule gets an id, its text, its source as `file:line` and its scope. Only rules in this map can produce findings. If a project document says that the project follows onion architecture or the matching frontend structure, the agent may also load `engineering-paved-path:onion-architecture` or `engineering-paved-path:frontend-architecture`. The project document wins over the skill.

## Statuses

| Status | Meaning |
| :- | :- |
| `pass` | At least one rule covers the change, nothing breaks it, and the output of every relevant boundary check is present. Without such checks the report says that the pass is by reading only |
| `findings` | At least one rule is broken, or an earlier finding is still open |
| `incomplete` | No findings, but an input or a check output is missing |
| `no-rules` | No rule covers the change |

**No documents:** the report says so in its first line. If the configs give no rules either, the status is `no-rules`. The agent may then list observations under "Advice (not findings)". It does not invent rules and does not claim that the change passes.

It does not review style, security, performance or correctness.

## Tools and model

`Read`, `Grep`, `Glob`, `Skill`. No `Write`, `Edit` or `Bash`. Model: `sonnet`.

## Dependencies

- `engineering-paved-path` ^1.0.0

Claude Code installs it with this plugin.

## Install

```
/plugin marketplace add mshcherb/dev-digest-ai-marketplace
/plugin install architecture-review@dev-digest-ai-marketplace
```

Supported versions: [COMPATIBILITY.md](COMPATIBILITY.md).

## Licence

[MIT](https://github.com/mshcherb/dev-digest-ai-marketplace/blob/main/LICENSE). No third-party content.

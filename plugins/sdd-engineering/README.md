# sdd-engineering

Spec-driven development: specify, plan, implement and verify a feature.

## Contents

| Type | Name | Purpose |
| :- | :- | :- |
| Agent | `sdd-engineering:spec-creator` | Writes the spec |
| Agent | `sdd-engineering:implementation-planner` | Writes the implementation plan |
| Agent | `sdd-engineering:implementer` | Implements the plan |
| Agent | `sdd-engineering:plan-verifier` | Verifies the result against the plan |
| Skill | `sdd-engineering:run-plan` | Runs a plan; user-only |
| Skill | `sdd-engineering:workflow-retro` | Reviews a finished workflow; user-only |
| Skill | `sdd-engineering:engineering-insights` | Records engineering insights |

User-only skills are started by the user with a slash command, for example `/sdd-engineering:run-plan`. Claude does not start them.

## Artifacts

Default location: `specs/<YYYY-MM-DD>-<feature>/`, with `spec.md`, `plan.md` and `verification.md`.

## Requirements

Node.js >= 22 for the plugin scripts.

## Dependencies

- `engineering-paved-path` ^1.0.0
- `research-tools` ^1.0.0
- `architecture-review` ^1.0.0

Claude Code installs them with this plugin.

## Install

```
/plugin install sdd-engineering@dev-digest-ai-marketplace
```

Supported versions: [COMPATIBILITY.md](COMPATIBILITY.md).

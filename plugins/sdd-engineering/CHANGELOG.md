# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [Semantic Versioning](https://semver.org/).

## 1.0.0 - 2026-12-26

### Added

- Agents `sdd-engineering:spec-creator`, `sdd-engineering:implementation-planner`, `sdd-engineering:implementer` and `sdd-engineering:plan-verifier`.
- Skill `sdd-engineering:run-plan` (user-only) with `scripts/sdd.mjs`: run state, plan coverage check, test command detection, evidence packs and fix rounds. It stops with `no-test-command` when no test command is found.
- Skill `sdd-engineering:workflow-retro` (user-only) with `scripts/retro.mjs`: run metrics from the Claude Code logs, a cost estimate and a ledger.
- Skill `sdd-engineering:engineering-insights`: reads and records lessons in `insights.md`.
- Reference `references/stack-skills.md`: the stack-to-skill table shared by the planner and the implementer, read on demand.
- Evals in `evals/`.
- Dependencies on `engineering-paved-path`, `research-tools` and `architecture-review`, each ^1.0.0.

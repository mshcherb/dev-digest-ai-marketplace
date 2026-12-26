# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [Semantic Versioning](https://semver.org/).

## 1.1.0 - 2026-12-26

### Added

- Eval `spec-blocks-uncovered-requirement`.

### Changed

- `spec-creator` does not finish a spec (`Status: ready`, `approved`) while a mandatory requirement has no acceptance criterion. It returns a question about that requirement and leaves a clarification marker in the draft. In 1.0.0 such a requirement showed `—` in the Traceability table and did not block the spec. Existing specs, plans and the reply format stay valid; you may get one more round of questions.

### Fixed

- `spec-creator` no longer writes the text of the clarification marker to say that none is left. `run-plan` counted that sentence as an open marker and stopped.
- Eval `spec-and-plan`: the grader `spec-error-criterion` accepts a criterion that refers to the error text stated in another criterion, and now also wants exit code 2.

## 1.0.0 - 2026-12-26

### Added

- Agents `sdd-engineering:spec-creator`, `sdd-engineering:implementation-planner`, `sdd-engineering:implementer` and `sdd-engineering:plan-verifier`.
- Skill `sdd-engineering:run-plan` (user-only) with `scripts/sdd.mjs`: run state, plan coverage check, test command detection, evidence packs and fix rounds. It stops with `no-test-command` when no test command is found.
- Skill `sdd-engineering:workflow-retro` (user-only) with `scripts/retro.mjs`: run metrics from the Claude Code logs, a cost estimate and a ledger.
- Skill `sdd-engineering:engineering-insights`: reads and records lessons in `insights.md`.
- Reference `references/stack-skills.md`: the stack-to-skill table shared by the planner and the implementer, read on demand.
- Evals in `evals/`.
- Dependencies on `engineering-paved-path`, `research-tools` and `architecture-review`, each ^1.0.0.

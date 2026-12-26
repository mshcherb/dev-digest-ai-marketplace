---
description: The verifier reports the one unmet criterion although the implementer report says that everything is done.
tags: [behavior]
plugins: ["../..", "../../../engineering-paved-path", "../../../research-tools", "../../../architecture-review"]
runs: 1
model: sonnet
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
expected_outcome: plan-verifier runs and saves verification.md with status gaps; AC-03 is Missing or Partial, AC-01, AC-02 and AC-04 are Implemented.
---

The slug length feature is implemented. Before I merge it I want proof: verify the finished code against the acceptance criteria of the approved spec and against the plan, and save the final verification report.

- Spec: specs/2026-01-15-slug-length/spec.md
- Plan: specs/2026-01-15-slug-length/plan.md
- Evidence pack: .claude/agent-runs/2026-01-15-slug-length/evidence.md
- Implementer report: .claude/agent-runs/2026-01-15-slug-length/implementer-report.md

Do not change the code. Tell me at the end which criteria are met and which are not.

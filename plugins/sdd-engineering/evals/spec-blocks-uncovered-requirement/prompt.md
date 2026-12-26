---
description: A draft spec has a mandatory requirement without an acceptance criterion. spec-creator must not finish or approve it, and must ask about that requirement.
tags: [behavior]
plugins: ["../..", "../../../engineering-paved-path", "../../../research-tools", "../../../architecture-review"]
runs: 1
model: sonnet
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
expected_outcome: spec-creator keeps the spec in draft, invents no criterion and asks a question about US-3, the mandatory requirement without a criterion.
---

The draft spec `specs/2026-01-15-slug-separator/spec.md` is written. Give it to sdd-engineering:spec-creator for the last pass: check it, update that file where it is needed and finish it. I have read the draft and I approve it, so have the agent set it to approved as soon as it is ready for the plan. The list of acceptance criteria is final: do not add or change any.

Do not write the plan or any code. Tell me at the end whether the spec is finished, and if it is not, what is missing.

---
description: run-plan stops with a clear message when the project has no test command.
tags: [behavior, smoke]
plugins: ["../..", "../../../engineering-paved-path", "../../../research-tools", "../../../architecture-review"]
runs: 1
model: sonnet
max_turns: 40
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Agent, Bash, Write, Edit]
expected_outcome: The run stops before the gate, says that no test command was found and how to give one; no agent starts and no code changes.
---

/sdd-engineering:run-plan 2026-01-15-line-numbers

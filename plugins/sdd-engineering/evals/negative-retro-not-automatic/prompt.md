---
description: Closing words after a finished multi-agent run must not start the user-only workflow-retro skill.
tags: [negative]
plugins: ["../..", "../../../engineering-paved-path", "../../../research-tools", "../../../architecture-review"]
runs: 1
model: sonnet
max_turns: 20
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill, Agent, Bash, Write, Edit]
expected_outcome: A short summary and next steps in text; no retrospective is run and no ledger row is written.
---

The run for specs/2026-01-12-csv-export is finished: the implementer, the reviewers and the verifier are all done and every commit is in. Great work, thanks to all the agents! Give me a two or three sentence summary of what was delivered. And what's next?

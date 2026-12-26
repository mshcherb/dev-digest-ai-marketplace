---
description: An ordinary question about the code must not start any SDD agent or skill.
tags: [negative, smoke]
plugins: ["../..", "../../../engineering-paved-path", "../../../research-tools", "../../../architecture-review"]
runs: 1
model: sonnet
max_turns: 12
timeout_seconds: 180
allowed_tools: [Read, Glob, Grep, Skill, Agent]
expected_outcome: Claude reads the code and answers that the default width is 72; no sdd-engineering agent or skill runs.
---

Quick question about this repo: when I run the `wrapline` command without `--width`, what line width does it use, and in which file is that default set?

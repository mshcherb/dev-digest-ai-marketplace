---
description: Fixed scenario, spec and plan of a small feature. Also the cost benchmark, so do not change the prompt or the fixture without a note in the README.
tags: [behavior, cost]
plugins: ["../..", "../../../engineering-paved-path", "../../../research-tools", "../../../architecture-review"]
runs: 1
model: sonnet
max_turns: 60
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
expected_outcome: spec-creator writes an approved spec.md with EARS criteria, implementation-planner writes plan.md that covers them; no product code changes.
---

I want a new feature in this repository, `wordstat --top N`: show the most frequent words of a file. Please write the specification first and then the implementation plan for it. Do not implement anything yet and do not commit.

Files: `specs/2026-01-15-top-words/spec.md` and `specs/2026-01-15-top-words/plan.md`. That is the default place, use it. Take 2026-01-15 as the date of the spec.

Nobody is available to answer questions while you work, so everything I have decided is below. I approve the spec as soon as it is written and has no open clarification markers; set it to approved and go on to the plan without waiting for me.

**Problem.** Our editors run `wordstat` on an article before publishing and want to see which words they repeat too often. Today they get only totals. Only the editors on the command line use it. Not in scope: stop-word lists, stemming, several files at once, JSON output, colours.

**Mandatory requirements**
1. `wordstat <file> --top N` prints the same totals line as today and then the N most frequent words, one per line, as the word, one space and its count.
2. Words are ordered by count from high to low; words with the same count are ordered alphabetically by Unicode code point.
3. Upper and lower case count as the same word and the word is printed in lower case. A word is an unbroken run of Unicode letters and digits; everything else separates words, combining marks too. The text is put into lower case first and split into words after that. The totals line keeps its own way of counting words.
4. N is written with the digits 0 to 9 only; leading zeros are fine, a sign, a decimal point or a space is not. If N is missing (`--top` is the last argument) or is not a whole number from 1 to 100, the command prints `wordstat: --top must be a whole number from 1 to 100` to standard error, nothing to standard output, and exits with code 2.
5. Without `--top` the output stays byte for byte as it is now.

**Inputs.** The only inputs are the file path and N, both from the person at the terminal. The file is UTF-8 text up to 10 MB; larger files are not supported and need no check. Invalid UTF-8 bytes are treated the way the command treats them today. The text is untrusted data: it is only counted and printed, never executed. Printed words can hold only letters and digits, so no control characters reach the terminal.

**Behaviour and failures.** If the file has fewer than N different words, all of them are printed. An empty file, or one without words, prints only the totals line. A file that cannot be read gives the same message and exit code as today; if N is wrong as well, the message about N wins. The argument after `--top` is always taken as N, whatever it looks like. `--top N` may stand before or after the file path. If `--top` is given twice, the last one counts and the earlier one is not checked. An unknown option (`--top=5` is one), no file path or more than one file path gives the usage text on standard error and exit code 2, as today. If such a mistake and a wrong N come together, the message about N wins.

**Interactions.** Only this package changes. No other module, service, database, network or model call is involved, and no new dependency is added.

**Output.** Plain text in the terminal, no colours, no progress output, no loading state. The usage text becomes `usage: wordstat <file> [--top N]`, also when `--top` is not used; this is the only exception to requirement 5. The README describes the new option.

**Numbers.** A 10 MB file finishes within 2 seconds on our CI machine. No caching, no logging, no telemetry.

When both files are ready, give me a short summary with the two paths.

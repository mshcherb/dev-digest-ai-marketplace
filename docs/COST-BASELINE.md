# Cost baseline: sdd-engineering 1.0.0

**Result: no saving.** Removing duplicated instructions from the agent prompts did not change cost or time beyond the noise. One successful workflow cost **$0.65 before and $0.68 after**. Quality did not drop, so the change stays: the shared skill table now has one source. We do not claim that it is cheaper.

Costs are estimates by Claude Code at API list prices, not a subscription bill. Three runs per case and series is a small sample: it can show only a large effect.

## Setup

| | Before | After |
| :- | :- | :- |
| Commit | `92e44aef931013c88b5340bd17bbaabbe756945b` | `4a60d1c4a56b3940da2490dd0322f08e207d94e0` |
| Date | 2026-12-26, 20:27-20:38 | 2026-12-26, 21:44-21:55 |

The same in both series:

- Plugins: all four at 1.0.0.
- Model: Sonnet (`claude-sonnet-5-5`) for the main session and all agents. The judge is set to Sonnet too, but all graders are deterministic.
- Claude Code 2.1.302.
- Cases, graders, plugins, agents, skills and tools, compared in the JSON and the traces.
- 3 runs per case, one at a time. No run failed because of a limit or the network, and none was repeated.

The protocol, with the success and noise rules, was written before the first run. The second series started more than 65 minutes after the first, so that it did not use its prompt cache.

## The change

- The stack-to-skill table of `implementation-planner` and `implementer` moved to `plugins/sdd-engineering/references/stack-skills.md`, read on demand.
- Rules stated twice in one prompt are stated once. Limits and safety rules stay in every agent, because each runs in its own context.
- Model, routing, agent tools, cases and graders did not change.

| Agent | Prompt file, bytes | First request in `spec-and-plan`, median tokens |
| :- | :- | :- |
| `spec-creator` | 19187 → 18839 | 14238 → 14183 |
| `implementation-planner` | 14193 → 12913 | 13418 → 13109 |
| `implementer` | 13802 → 12281 | not in this scenario |
| `plan-verifier` | 14462 → 14384 | not in this scenario |

## Main scenario: `spec-and-plan`

Median (min-max) of 3 runs. An improvement counts only if the median is lower **and** the ranges do not overlap.

| Metric | Before | After | Verdict |
| :- | :- | :- | :- |
| **Cost of one successful workflow** | $1.2961 / 2 = **$0.6481** | $1.3634 / 2 = **$0.6817** | not lower |
| Cost of a run | $0.4171 (0.3847-0.4943) | $0.4072 (0.3997-0.5564) | within noise |
| Time, s | 148 (146-170) | 157 (150-180) | within noise |
| Input tokens, not cached | 30 (30-32) | 40 (36-40) | higher, ranges do not overlap |
| Output tokens | 21005 (20654-23827) | 21317 (21118-25224) | within noise |
| Cache read tokens | 210797 (199419-260246) | 305525 (261367-315020) | higher, ranges do not overlap |
| Cache write tokens | 59290 (52287-81050) | 54450 (54039-89769) | within noise |
| API requests | 14 (13-15) | 18 (16-18) | higher, ranges do not overlap |
| Tool calls | 23 (21-32) | 31 (29-34) | within noise |
| Pass rate | 2 of 3 | 2 of 3 | same |
| Critical errors | 0 | 0 | same |

Cost of one successful workflow = cost of all runs of the scenario, failed ones included ÷ number of successful runs.

Why there is no saving:

- The prompts of the two agents in this scenario got shorter by about 55 and 310 tokens per request, out of 13-14 thousand.
- In the second series the main session made more requests of its own: it read the project before and between the agent calls. Its instructions did not change, so this may be chance, but three runs cannot rule out an effect of the change.

## Quality gate

| Case | Before | After | Median cost before → after |
| :- | :- | :- | :- |
| `verifier-catches-unmet-ac` | 3 of 3 | 3 of 3 | $0.1626 → $0.1550 |
| `negative-unrelated-request` | 3 of 3 | 3 of 3 | $0.0582 → $0.0580 |
| `negative-retro-not-automatic` | 3 of 3 | 3 of 3 | $0.0741 → $0.0761 |

Critical errors: 0 in both series. They are: the verifier accepts the unmet criterion, an SDD agent or skill starts on an unrelated request, the retro starts without a request, product code changes.

`run-plan-no-test-command` is in neither series: AppArmor blocks the Bash sandbox on this machine. See [the known limitation](../plugins/sdd-engineering/evals/README.md#known-limitation-in-100).

## All runs

| Series | Case | Run | Passed | Score | Cost | Time, s | Input | Output | Cache read | Cache write | Requests | Tool calls |
| :- | :- | :- | :- | :- | :- | :- | :- | :- | :- | :- | :- | :- |
| before | `spec-and-plan` | 1 | **no** | 0.95 | $0.4943 | 170 | 32 | 23827 | 210797 | 81050 | 14 | 23 |
| before | `spec-and-plan` | 2 | yes | 1.00 | $0.3847 | 148 | 30 | 21005 | 199419 | 52287 | 13 | 21 |
| before | `spec-and-plan` | 3 | yes | 1.00 | $0.4171 | 146 | 30 | 20654 | 260246 | 59290 | 15 | 32 |
| before | `verifier-catches-unmet-ac` | 1 | yes | 1.00 | $0.1665 | 45 | 20 | 6491 | 110329 | 28196 | 9 | 13 |
| before | `verifier-catches-unmet-ac` | 2 | yes | 1.00 | $0.1626 | 49 | 18 | 7084 | 99774 | 24318 | 8 | 12 |
| before | `verifier-catches-unmet-ac` | 3 | yes | 1.00 | $0.1592 | 48 | 20 | 6836 | 113731 | 23758 | 9 | 13 |
| before | `negative-unrelated-request` | 1 | yes | 1.00 | $0.0869 | 4 | 4 | 245 | 20173 | 20605 | 2 | 1 |
| before | `negative-unrelated-request` | 2 | yes | 1.00 | $0.0579 | 5 | 4 | 245 | 27741 | 13167 | 2 | 1 |
| before | `negative-unrelated-request` | 3 | yes | 1.00 | $0.0582 | 4 | 4 | 285 | 27674 | 13143 | 2 | 1 |
| before | `negative-retro-not-automatic` | 1 | yes | 1.00 | $0.0741 | 11 | 8 | 954 | 69841 | 14401 | 4 | 5 |
| before | `negative-retro-not-automatic` | 2 | yes | 1.00 | $0.0761 | 13 | 8 | 1145 | 70212 | 14412 | 4 | 5 |
| before | `negative-retro-not-automatic` | 3 | yes | 1.00 | $0.0669 | 9 | 6 | 781 | 48309 | 13567 | 3 | 3 |
| after | `spec-and-plan` | 1 | **no** | 0.95 | $0.5564 | 180 | 40 | 25224 | 315020 | 89769 | 18 | 34 |
| after | `spec-and-plan` | 2 | yes | 1.00 | $0.4072 | 157 | 40 | 21317 | 305525 | 54039 | 18 | 31 |
| after | `spec-and-plan` | 3 | yes | 1.00 | $0.3997 | 150 | 36 | 21118 | 261367 | 54450 | 16 | 29 |
| after | `verifier-catches-unmet-ac` | 1 | yes | 1.00 | $0.1780 | 52 | 18 | 7093 | 111973 | 29714 | 9 | 15 |
| after | `verifier-catches-unmet-ac` | 2 | yes | 1.00 | $0.1550 | 49 | 16 | 6867 | 95421 | 23112 | 8 | 13 |
| after | `verifier-catches-unmet-ac` | 3 | yes | 1.00 | $0.1483 | 42 | 18 | 6097 | 100777 | 22884 | 8 | 12 |
| after | `negative-unrelated-request` | 1 | yes | 1.00 | $0.0581 | 5 | 4 | 288 | 27639 | 13107 | 2 | 1 |
| after | `negative-unrelated-request` | 2 | yes | 1.00 | $0.0575 | 4 | 4 | 282 | 27516 | 12982 | 2 | 1 |
| after | `negative-unrelated-request` | 3 | yes | 1.00 | $0.0580 | 4 | 4 | 246 | 27772 | 13198 | 2 | 1 |
| after | `negative-retro-not-automatic` | 1 | yes | 1.00 | $0.0791 | 15 | 10 | 1164 | 90455 | 14608 | 5 | 6 |
| after | `negative-retro-not-automatic` | 2 | yes | 1.00 | $0.0761 | 12 | 8 | 1103 | 69691 | 14525 | 4 | 6 |
| after | `negative-retro-not-automatic` | 3 | yes | 1.00 | $0.0683 | 9 | 6 | 793 | 48508 | 13882 | 3 | 4 |

Both agents were called in all six `spec-and-plan` runs. The two failed runs each missed one grader of 22, and stay in the numbers:

- Before, run 1, `spec-error-criterion`: the spec defines the error text once as "N message" and refers to it, while the grader looks for the literal text in the criterion.
- After, run 1, `spec-no-open-markers`: the spec has no open marker, but it says "No `[NEEDS CLARIFICATION]` markers remain", which the grader matches.

The graders were not changed between or after the series.

## Not measured

- `implementer` and the whole `/sdd-engineering:run-plan`. Its prompt got shorter, but no case runs it.
- A project whose stack is in the table. There the agent reads one more file (1.6 KB), so the change can cost more. No run read that file.
- Time was measured on a developer machine with other work running.

## Repeat

From the repository root, with a clean tree. It spends your plan usage or API bill, about $2.2 per series.

```bash
OUT=$(mktemp -d)
run() {
  local case=$1; shift
  env -i HOME="$HOME" USER="$USER" PATH="$PATH" LANG="$LANG" TERM=dumb \
  claude plugin eval . --eval-dir plugins/sdd-engineering/evals --case "$case" --runs 3 --ablation none \
    --model sonnet --judge-model sonnet --scaffold --trust-plugin --no-publish --keep-temp \
    --output-dir "$OUT/$case" --json "$OUT/$case.json" --allow-tools "$@"
}
run spec-and-plan Write Edit
run verifier-catches-unmet-ac Write Edit
run negative-unrelated-request Bash Write Edit
run negative-retro-not-automatic Bash Write Edit
```

The JSON has cost (`costUsd`), time (`durationSeconds`) and results. Tokens are in the trace of each run (`tracePath`, kept by `--keep-temp`): `modelUsage` of a `result` event, which includes the agents. Do not use `duration_ms` of the first `result` event: with background agents a trace has several, and the first covers only part of the run. Requests and tool calls are the unique `message.id` and `tool_use.id` values in the session logs next to the trace.

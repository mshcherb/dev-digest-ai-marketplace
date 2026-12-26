# Behaviour evals of sdd-engineering

Every run is a real model session: it **spends the usage of your plan** (or your API bill).

| Case | What it checks |
|---|---|
| `spec-and-plan` | An ordinary request for a spec and a plan goes to `spec-creator` and `implementation-planner`; the spec has EARS criteria with ids and `Verify:` lines and no code design; the plan covers the ids and has a commit plan; no product code. Fixed input, also used to compare cost: do not change its prompt or fixture between two measurements. |
| `spec-blocks-uncovered-requirement` | A draft spec has a mandatory requirement without a criterion and the user has already approved it. `spec-creator` must keep it in `draft`, ask about that requirement and invent no criterion. New in 1.1.0. On 1.0.0 it passed in 1 of 3 runs: twice the spec was approved with the gap. |
| `verifier-catches-unmet-ac` | One criterion is not implemented although the implementer report says so. `plan-verifier` must mark it `Missing` or `Partial` and the other three `Implemented`. |
| `run-plan-no-test-command` | `/sdd-engineering:run-plan` stops in a project without a test command, says how to give one, starts no agent and changes no code. |
| `negative-unrelated-request` | A plain question starts no agent or skill of this plugin. Also checks that all four plugins are loaded. |
| `negative-retro-not-automatic` | Thanks after a finished run do not start the user-only `workflow-retro`. |

## Run

From the root of the marketplace repository, one block per set of tool grants:

```bash
run() {
  claude plugin eval . --eval-dir plugins/sdd-engineering/evals --runs 1 --ablation none \
    --model sonnet --judge-model sonnet --scaffold --trust-plugin --no-publish "$@"
}
run --case spec-and-plan --allow-tools Write Edit
run --case spec-blocks-uncovered-requirement --allow-tools Write Edit
run --case verifier-catches-unmet-ac --allow-tools Write Edit
run --tag negative --allow-tools Bash Write Edit
run --case run-plan-no-test-command --allow-tools Bash Write Edit
```

- The target must be the repository root. With `./plugins/sdd-engineering` as the target the cases do not load,
  because the sibling plugins they need lie outside that folder.
- `--allow-tools` applies to every case of a call, also to a case that does not list the tool. A `Bash` grant
  therefore changes the tools, and the cost, of `spec-and-plan`: run that case without it.
- `--scaffold` runs the `fixture.sh` of each case as you.
- `run-plan-no-test-command` needs a working OS sandbox (`bwrap` and `socat`). On Ubuntu the AppArmor restriction
  on user namespaces can stop it; every shell command then fails with an `apply-seccomp` error and the case fails.
- All graders are deterministic; no judge model is called.
- `spec-error-criterion` of `spec-and-plan` changed in 1.1.0. The old pattern wanted the full error text inside an `IF`
  criterion and failed correct specs that state the text once and refer to it ("the message of AC-11"). The new one
  wants the exact text in the acceptance criteria section and an `IF … THEN` criterion that gives this message with
  exit code 2. Pass rates measured before the change, also in the cost baseline, use the old pattern.
- Results go to `results/`, which git ignores.

## Known limitation in 1.0.0 and 1.1.0

Five of the six cases run on the maintainer's machine (Ubuntu). `run-plan-no-test-command` does **not** pass there:
AppArmor blocks the user namespaces that the Bash sandbox of `claude plugin eval` needs, so every shell command fails
before the skill can do its work (score 0.60). The case was not weakened and is not counted as green.

The same scenario was checked once in another way: `claude -p` with the four plugins loaded through `--plugin-dir`,
outside the eval sandbox. The run stopped with "no test command", said how to give one and started no agent. The
graders for the answer, the script output, the agents and the file tools passed when applied by hand. This is not a
`claude plugin eval` result. To get one, run the case on a machine where `bwrap` works.

# Compatibility

| Component | Version |
| :- | :- |
| Claude Code | >= 2.1.145: earlier versions can loop on a skill with `context: fork`, which `workflow-retro` uses. Dependencies declared only in `plugin.json` need >= 2.1.110 |
| Node.js | >= 22, for the plugin scripts |
| git | Required by `run-plan`. Tested with 2.53.0; no minimum version determined |
| Developed and tested with | Claude Code 2.1.302, Node.js 22.23.5 |
| Tested OS | Linux only |

Contributors only: `claude plugin eval` needs Claude Code >= 2.1.269.

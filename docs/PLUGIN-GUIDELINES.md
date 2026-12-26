# Plugin guidelines

`scripts/check-repo.mjs` checks the rules marked with ✔. Reviewers check the rest.

## Layout

```
plugins/<plugin>/
├── .claude-plugin/plugin.json   required ✔
├── README.md                    required ✔
├── CHANGELOG.md                 required ✔
├── COMPATIBILITY.md             required ✔
├── skills/<skill>/SKILL.md      optional
├── agents/<agent>.md            optional
└── evals/                       optional
```

Only `plugin.json` goes in `.claude-plugin/`. Skills, agents and evals are at the plugin root.

## Manifest

- `plugin.json` is the only place for the version and metadata. Set `name` (equal to the folder name ✔), `version` (SemVer ✔), `description`, `author`, `homepage`, `repository`, `license`, `keywords` and, if needed, `dependencies`.
- An entry in `marketplace.json` has only `name` and `source` (`./plugins/<plugin>` ✔). It must not have a `version` ✔.
- `CHANGELOG.md` has a heading for the current version ✔.

Field reference: [plugin manifest](https://code.claude.com/docs/en/plugins/manifest-reference).

## Dependencies

```json
"dependencies": [{ "name": "engineering-paved-path", "version": "^1.0.0" }]
```

- Always give a range in the form `^x.y.z` ✔. The current version of the dependency must satisfy it ✔.
- Depend only on plugins in this marketplace ✔.
- No cycles ✔.
- Technical skills (frameworks, databases, languages) live only in `engineering-paved-path`. Other plugins depend on it and do not copy them.

## References and paths

- Refer to a skill or agent of any plugin by its full name: `engineering-paved-path:zod`, `research-tools:researcher`.
- Refer to another plugin only if it is in `dependencies`.
- For a skill's own scripts and files, use `${CLAUDE_SKILL_DIR}`.
- For files shared by the whole plugin, use `${CLAUDE_PLUGIN_ROOT}`.
- Never use `.claude/...` to reach plugin files, or `../` to reach another plugin. Claude Code copies each installed plugin to a cache, without files from outside its folder.
- Do not write state to `${CLAUDE_PLUGIN_ROOT}`: the path changes with every version.

## Agents

- `tools` is the permission boundary. List only the tools the agent needs. Without `tools`, an agent inherits every tool available to subagents.
- `permissionMode`, `hooks` and `mcpServers` in a plugin agent are ignored. Do not use them.
- Do not rely on `tools` to limit `Write` or `Edit` to a path. A rule such as "write only in `specs/`" is an instruction, not a restriction. If an agent has such a rule, say so in the plugin README.

## Content

- No rules, names or paths of a specific project. Read them from the user's project at run time.
- No secrets or personal data. See [Security](SECURITY.md#what-must-not-be-in-this-repository).
- Before you publish a third-party skill, record its source and licence in [THIRD-PARTY.md](THIRD-PARTY.md).

## Evals

Each case is a folder in `evals/` with a `prompt.md` and at least one grader in `graders/`. Write both kinds:

- **Positive:** a request that the skill or agent must handle. Grade the result, and check that the skill ran with a `tool_used` grader.
- **Negative:** a similar request that must not start it. Use a `tool_used` grader with `min: 0`, `max: 0` and `arm: both`.

Write prompts as a user would, without naming the skill.

```bash
claude plugin eval . --eval-dir plugins/<plugin>/evals --no-publish --case <case-name>
```

- By default each case runs 3 times with the plugin and 3 times without it. All of these runs spend plan usage or API bill. `--max-cost-usd <usd>` sets a limit.
- The target is the repository root: with a plugin folder as the target, the sibling plugins that a case lists in `plugins` do not load.
- `--no-publish` keeps the report local, in `evals/results/`, which git ignores.
- `Bash`, `Write`, `Edit`, `WebFetch` and `WebSearch` need `--allow-tools`. A case's `scaffold_script` runs only with `--scaffold`, as you and outside the sandbox: read it first.

Format reference: [Test plugins with evals](https://code.claude.com/docs/en/plugin-evals).

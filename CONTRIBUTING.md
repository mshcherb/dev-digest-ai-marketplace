# Contributing

Read the [plugin guidelines](docs/PLUGIN-GUIDELINES.md) first. They define the [plugin layout](docs/PLUGIN-GUIDELINES.md#layout), the [manifest fields](docs/PLUGIN-GUIDELINES.md#manifest) and the [dependency rules](docs/PLUGIN-GUIDELINES.md#dependencies).

You need Node.js 22, git and Claude Code. CI uses the Claude Code version pinned in [validate.yml](.github/workflows/validate.yml).

## Change a plugin

1. Create a branch from `main`.
2. Edit files in `plugins/<plugin>/`. For a new plugin, also add its `name` and `source` to `.claude-plugin/marketplace.json`.
3. Set the new `version` in `plugin.json` ([which part to raise](docs/RELEASES.md#versions)) and add a heading for it in the plugin's `CHANGELOG.md`. While that version is not tagged, add to its existing heading.
4. Run the local checks.
5. Open a PR to `main`.

Tags are created after the merge. See [Releases](docs/RELEASES.md#release).

## Local checks

From the repository root:

```bash
claude plugin validate .
for d in plugins/*/; do claude plugin validate "$d" || break; done
node scripts/check-repo.mjs
node --test "scripts/*.test.mjs" "plugins/**/*.test.mjs"
```

CI runs the same checks, and also builds the catalog site. Build it if you change `site/`, `scripts/build-index.mjs`, a README, a changelog or a component of a plugin:

```bash
npm run build:index
cd site
npm ci
npm test
npm run build   # fails if the index is missing
```

The generated files are not committed. Details are in the [site specification](docs/SITE-SPEC.md#build-and-deploy).

Load all four plugins from your working copy, without installing them:

```bash
claude --plugin-dir plugins/engineering-paved-path \
  --plugin-dir plugins/research-tools \
  --plugin-dir plugins/architecture-review \
  --plugin-dir plugins/sdd-engineering
```

Run `/plugin` in that session: the plugins must be listed with no errors. Then try the skill or agent you changed.

## Evals

If you change the behaviour of a plugin that has an `evals/` folder, run its evals:

```bash
claude plugin eval . --eval-dir plugins/sdd-engineering/evals --scaffold --no-publish --allow-tools Write Edit --case <case-name>
```

Evals are real model calls and **spend your plan usage or API bill**. CI does not run them. For a cheap first try, run one case once: add `--runs 1 --ablation none`. The commands for each case are in the [evals README](plugins/sdd-engineering/evals/README.md). More in the [guidelines](docs/PLUGIN-GUIDELINES.md#evals).

## PR checklist

- [ ] The local checks pass.
- [ ] All four plugins load with `--plugin-dir`.
- [ ] `version` and `CHANGELOG.md` are updated.
- [ ] If a dependency got a new major version, the ranges in dependent plugins are updated.
- [ ] The plugin README matches the contents, agent limits and dependencies.
- [ ] No secrets, absolute paths, personal data or project-specific rules.
- [ ] Third-party content is in [docs/THIRD-PARTY.md](docs/THIRD-PARTY.md).
- [ ] Evals were run, or the PR says why not.

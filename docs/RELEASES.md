# Releases

Each plugin has its own version and its own tags.

## Versions

| Part | Raise it when | Examples |
| :- | :- | :- |
| Major | Users or dependent plugins must change something | A skill or agent is removed or renamed; an agent loses a tool or changes its output format; a dependency gets a new major range |
| Minor | Something is added and existing use still works | A new skill or agent; a new optional input |
| Patch | Same purpose and interface | A fix in instructions or scripts; a clearer description |

If an agent gets a new tool that can change files or run commands, raise at least the minor version and state it in `CHANGELOG.md`.

Users get an update only when `version` changes.

## Release

Release dependencies first:

1. `engineering-paved-path`, `research-tools`
2. `architecture-review`
3. `sdd-engineering`

Skip plugins that did not change. For each plugin:

1. Merge the PR with the new `version` and `CHANGELOG.md` heading. The heading has the release date, not "Unreleased".
2. Wait until CI is green on that commit of `main`.
3. Check out that commit with a clean working tree.
4. From the plugin folder, preview the tag, then create and push it:

   ```bash
   cd plugins/<plugin>
   claude plugin tag --dry-run
   claude plugin tag --push
   ```

The tag is `<plugin>--v<version>`, for example `research-tools--v1.0.0`. Dependency ranges resolve against these tags.

Tags are immutable: never move, delete or reuse one, and never use `--force`. To fix a release, publish a new patch version.

## Update

From the shell, an update is two separate steps:

```bash
claude plugin marketplace update dev-digest-ai-marketplace
claude plugin update sdd-engineering@dev-digest-ai-marketplace --scope project
```

Use the scope the plugin was installed with (`user`, `project` or `local`).

The first command refreshes only the catalog. The second updates one plugin. Repeat it for each plugin you want to update, then restart Claude Code or run `/reload-plugins`.

Auto-update is off by default for third-party marketplaces. You can turn it on in `/plugin`, on the **Marketplaces** tab.

## Channels

| Channel | Marketplace | Content |
| :- | :- | :- |
| latest | `dev-digest-ai-marketplace` | Current `main` |
| stable | `dev-digest-ai-marketplace-stable`, branch `stable` of this repository | Each entry pinned by `sha` to a released commit, now 1.0.0 of all four plugins (`da16ce6`) |

Use one channel per project: both have plugins with the same names.

Install from stable. Dependencies go first, see [Dependency versions](#dependency-versions-on-stable):

```bash
claude plugin marketplace add mshcherb/dev-digest-ai-marketplace@stable --scope project
claude plugin install engineering-paved-path@dev-digest-ai-marketplace-stable --scope project
claude plugin install research-tools@dev-digest-ai-marketplace-stable --scope project
claude plugin install architecture-review@dev-digest-ai-marketplace-stable --scope project
claude plugin install sdd-engineering@dev-digest-ai-marketplace-stable --scope project
```

To move stable to a newer release, change the `sha` values in `.claude-plugin/marketplace.json` on the `stable` branch to a commit that has release tags. Never merge `main` into `stable` or `stable` into `main`. CI does not run on `stable`: run `claude plugin validate .` before you push.

### Dependency versions on stable

A `sha` pins only a plugin that you install by name. A dependency that Claude Code installs by itself gets the highest release tag that matches its range, not the pinned commit. Checked on Claude Code 2.1.302 with a copy of this repository that had a `research-tools--v1.0.1` tag: `sdd-engineering` alone brought 1.0.1; with the dependencies installed first, all four stayed at 1.0.0.

## Rollback

There is no rollback command. To go back to an earlier release, switch the project to the stable channel. Run this in the project, with the scope the plugins were installed with:

```bash
claude plugin uninstall sdd-engineering@dev-digest-ai-marketplace --scope project --keep-data
claude plugin uninstall architecture-review@dev-digest-ai-marketplace --scope project --keep-data
claude plugin uninstall engineering-paved-path@dev-digest-ai-marketplace --scope project --keep-data
claude plugin uninstall research-tools@dev-digest-ai-marketplace --scope project --keep-data
claude plugin marketplace remove dev-digest-ai-marketplace --scope project
```

Then run the five [install commands of stable](#channels), restart Claude Code and check the versions:

```bash
claude plugin list --json
```

### Back to latest

```bash
claude plugin uninstall sdd-engineering@dev-digest-ai-marketplace-stable --scope project --keep-data
claude plugin uninstall architecture-review@dev-digest-ai-marketplace-stable --scope project --keep-data
claude plugin uninstall engineering-paved-path@dev-digest-ai-marketplace-stable --scope project --keep-data
claude plugin uninstall research-tools@dev-digest-ai-marketplace-stable --scope project --keep-data
claude plugin marketplace remove dev-digest-ai-marketplace-stable --scope project
claude plugin marketplace add mshcherb/dev-digest-ai-marketplace --scope project
claude plugin install sdd-engineering@dev-digest-ai-marketplace --scope project
```

### What a switch keeps

- Uninstall the plugins **before** you remove the marketplace, and keep `--keep-data`: without it the last uninstall of a plugin deletes its data folder.
- Specs, plans, verification reports, the retro ledger and `.claude/agent-runs/` are files of your project. A switch does not touch them.
- Plugin data lives in `~/.claude/plugins/data/<plugin>-<marketplace>/`. The marketplace name is part of the path, so each channel has its own folder. The plugins of 1.0.0 and 1.1.0 store nothing there.
- `.claude/settings.json` changes with each switch. If the project shares it, commit the change.

Rehearsed on 2026-12-26 with Claude Code 2.1.302 in another project: 1.0.0 → 1.1.0 → stable 1.0.0 → 1.1.0. On stable, the eval `verifier-catches-unmet-ac` passed on the installed files. The data folders were checked with marker files in a separate configuration folder.

If a release is unsafe, follow [After an unsafe release](SECURITY.md#after-an-unsafe-release).

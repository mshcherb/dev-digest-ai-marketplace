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
| stable | A separate marketplace with a different name | Each entry pinned to a release by `ref` or `sha` |

The stable channel does not exist yet. Its name, location and install commands: **to be recorded after the rehearsal**.

## Rollback

There is no rollback command. To go back to an earlier release, switch to the stable channel.

Exact command sequence: **to be recorded after the rehearsal**. The rehearsal must also check which dependency versions are installed: a range such as `^1.0.0` resolves to the highest matching tag, which can be newer than the pinned one.

If a release is unsafe, follow [After an unsafe release](SECURITY.md#after-an-unsafe-release).

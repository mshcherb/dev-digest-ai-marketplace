# Security

## What a plugin can do on your machine

- An installed plugin can run code with your user privileges, through hooks, MCP servers, monitors and similar components.
- Skills and agents are instructions for Claude. They affect how it uses the tools it has. Scripts they start through Bash follow your permission rules.
- An update can change what you reviewed.

Read the plugin's folder before you install it. More: [Plugin security and trust](https://code.claude.com/docs/en/plugins/security).

## What must not be in this repository

- Secrets, tokens, private keys
- Absolute paths from a developer's machine
- Personal data

`scripts/check-repo.mjs` finds common token formats and home paths. It does not find everything, so check your diff too.

## Report a vulnerability

1. Open the repository's **Security** tab. If **Report a vulnerability** is available, use it: the report is private.
2. If it is not, open an issue that says only that you have a security report and which plugin it concerns. Do not include details. The maintainer will arrange a private channel.

If you find a leaked secret, do not copy it into the report. Give the file and line.

## After an unsafe release

Never move, delete or reuse a tag.

1. **Stop.** Do not release anything else until this is finished.
2. **Rotate** any leaked secret now. Removing it from git does not make it safe.
3. **Tell users** in a GitHub issue which plugin and versions are affected, and to remove or disable it:

   ```bash
   claude plugin uninstall <plugin>@dev-digest-ai-marketplace
   claude plugin disable <plugin>@dev-digest-ai-marketplace
   ```

   Add `--scope project` or `--scope local` to `uninstall` if the plugin was installed there. `disable` fails while another enabled plugin depends on this one: disable that plugin first. Open sessions must be restarted.
4. **Revert** the unsafe change on `main` through a PR. In the same PR, raise the patch version: users get a new copy only when the version changes.
5. **Fix forward.** [Release](RELEASES.md#release) that patch version. Dependency ranges resolve to the highest matching tag, so the new tag replaces the unsafe one.
6. **Move the stable pin** back to the last safe release, if the [stable channel](RELEASES.md#channels) exists and points to the unsafe one.
7. **Record it** in the plugin's `CHANGELOG.md`: affected versions, the problem, the fixed version.

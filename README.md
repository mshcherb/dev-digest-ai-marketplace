# dev-digest-ai-marketplace

A Claude Code plugin marketplace: a spec-driven development workflow and the plugins it depends on.

**Status:** 1.0.0 is not tagged yet. There is no released version: an install gets the current content of `main`, which can still change under the same version number.

## Plugins

| Plugin | Contents | Dependencies |
| :- | :- | :- |
| [engineering-paved-path](plugins/engineering-paved-path/README.md) | Technical skills for TypeScript web projects | None |
| [research-tools](plugins/research-tools/README.md) | `researcher` agent | None |
| [architecture-review](plugins/architecture-review/README.md) | `architecture-reviewer` agent | `engineering-paved-path` |
| [sdd-engineering](plugins/sdd-engineering/README.md) | 4 agents and 3 skills to specify, plan, implement and verify a feature | The other three plugins |

## Install

In a Claude Code session:

```
/plugin marketplace add mshcherb/dev-digest-ai-marketplace
/plugin install sdd-engineering@dev-digest-ai-marketplace
```

Claude Code installs the dependencies too. Each plugin can also be installed on its own. Supported versions are in the `COMPATIBILITY.md` of each plugin.

Read [what a plugin can do on your machine](docs/SECURITY.md#what-a-plugin-can-do-on-your-machine) first. To update, see [Releases](docs/RELEASES.md#update).

## Documentation

- [Contributing](CONTRIBUTING.md): local checks and the PR checklist
- [Plugin guidelines](docs/PLUGIN-GUIDELINES.md): rules for plugin authors
- [Releases](docs/RELEASES.md): versions, tags, updates, rollback
- [Security](docs/SECURITY.md): reporting and unsafe releases
- [Third-party content](docs/THIRD-PARTY.md): sources and licences

## Repository layout

```
.claude-plugin/marketplace.json   catalog: plugin names and sources
plugins/<plugin>/                 one folder per plugin
docs/                             rules and processes
scripts/check-repo.mjs            repository checks, also run in CI
.github/workflows/validate.yml    CI
```

## Licence

[MIT](LICENSE). Third-party content is listed in [docs/THIRD-PARTY.md](docs/THIRD-PARTY.md).

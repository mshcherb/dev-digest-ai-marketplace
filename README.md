# dev-digest-ai-marketplace: stable channel

This branch is the marketplace `dev-digest-ai-marketplace-stable`. Every plugin is pinned to a released commit in
`.claude-plugin/marketplace.json`; the plugin folders of this branch are not used. Development happens on `main`. How to
switch channels: [Releases](https://github.com/mshcherb/dev-digest-ai-marketplace/blob/main/docs/RELEASES.md#rollback).

A Claude Code plugin marketplace: a spec-driven development workflow and the plugins it depends on.

**Catalog:** <https://mshcherb.github.io/dev-digest-ai-marketplace/>

**Status:** 1.0.0. Each plugin has its own release tag, `<plugin>--v<version>`.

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
- [Cost baseline](docs/COST-BASELINE.md): what a spec and a plan cost, before and after one optimization
- [Catalog site](docs/SITE-SPEC.md): routes, index files, build
- [Security](docs/SECURITY.md): reporting and unsafe releases
- [Third-party content](docs/THIRD-PARTY.md): sources and licences

## Repository layout

```
.claude-plugin/marketplace.json   catalog: plugin names and sources
plugins/<plugin>/                 one folder per plugin
docs/                             rules and processes
site/                             catalog site, published on GitHub Pages
scripts/build-index.mjs           builds the site index from the plugins
scripts/check-repo.mjs            repository checks, also run in CI
.github/workflows/                CI (validate.yml) and site deploy (pages.yml)
```

## Licence

[MIT](LICENSE). Third-party content is listed in [docs/THIRD-PARTY.md](docs/THIRD-PARTY.md).

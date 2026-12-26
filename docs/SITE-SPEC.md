# Catalog site

A static catalog of the plugins in this repository, served from GitHub Pages. A visitor can find a plugin, agent or skill, read its full text before installing, and copy the install command.

- Address: `https://mshcherb.github.io/dev-digest-ai-marketplace/`
- Code: `site/` (React, TypeScript, Vite) and `scripts/build-index.mjs` (Node.js 22, no npm dependencies)

## Routes

Hash routes, because GitHub Pages has no rewrite rules.

| Route | Page |
| :- | :- |
| `#/` | Search field, counters by type, latest releases, connect command |
| `#/search?q=<text>&type=<type>` | Search. The state is in the URL, so a reload or a shared link keeps it |
| `#/plugin/<name>` | Plugin |
| `#/artifact/<id>` | Agent, skill, command, hook or MCP server |
| `#/whats-new` | All releases |
| `#/getting-started` | Connect, install, update |

Any other route, an unknown name or a malformed escape shows a "not found" page. Navigation sets the document title, scrolls to the top and moves the focus to the new page.

## Index files

`npm run build:index` in the repository root reads everything from disk and writes to `site/public/`. The files are generated and not committed. Contents are discovered: plugins from `marketplace.json`, then `agents/*.md`, `skills/*/SKILL.md`, `commands/*.md`, `hooks/hooks.json` (one artifact per event) and `.mcp.json` (one per server).

`index.json`:

```
{
  marketplace: { name, description, owner: { name, url }, repo: "owner/name" },
  plugins: [{
    name, version, description, owner, keywords, license, homepage, repository,
    source,                                  // folder in the repository
    dependencies: [{ name, version }],       // exactly as in the manifest
    compatibility: [{ component, version }], // first table of COMPATIBILITY.md
    artifacts: [id], body, search            // search: README text
  }],
  artifacts: [{
    id,                                      // <plugin>--<type>--<name>
    type,                                    // agent | skill | command | hook | mcp
    name, plugin, description, source, body, search,
    invocation?,                             // <plugin>:<name>; not for hooks and MCP servers
    tools?, model?, userOnly?                // from the frontmatter
  }]
}
```

`releases.json`: `[{ plugin, version, date, released, notes }]`, from the `## x.y.z - <date|Unreleased>` headings of each `CHANGELOG.md`. Unreleased versions come first with `date: null`, then the newest date; ties keep the marketplace and file order.

`stats.json`: `{ plugins, agents, skills, commands, hooks, mcp }`.

`bodies/`: `<plugin>.md` (README) and `<artifact id>.md`, without frontmatter.

The repository name is taken from the marketplace owner URL and the marketplace name.

The build fails, naming the file, when a component has no readable description, a version heading in a changelog has another form, a name is not safe in a path, an id is used twice, a plugin source is outside the repository, or a dependency is not in the marketplace. A plugin without components is valid. Old generated files are removed on each run; other files in `site/public/` are kept.

## Search

MiniSearch in the browser, over names, keywords, descriptions, plugin names and full texts. Names weigh most; prefixes and small typos match; every word of the query must match. Plugins and artifacts are in one list with a filter by type and counts. An empty query lists everything. Matches are highlighted with React nodes, not HTML.

## Plugin page

Version and whether it is released, owner, licence, keywords, compatibility, dependencies with their ranges, contents by type, README, and `/plugin install <name>@dev-digest-ai-marketplace` with a **Copy install** button.

## Artifact page

Type, invocation name, description, tools and model where declared, a mark for user-only skills, the full text, a link to the source on GitHub, and the plugin it belongs to with its install command.

If the clipboard is not available, the button says so and asks to copy by hand.

## Markdown safety

`site/src/markdown.tsx` is the only module that renders Markdown and the only one that uses `dangerouslySetInnerHTML`. The text goes through marked, then DOMPurify; scripts, event handlers, `javascript:` links, styles, forms and frames are removed.

Relative links and images point to GitHub, resolved against the folder of the source file. `#section` links scroll within the page and do not change the route.

## Build and deploy

```bash
npm run build:index
cd site
npm ci
npm test
npm run build   # fails if the index is missing
```

`validate.yml` runs this on pull requests. `pages.yml` builds and deploys `site/dist` on each push to `main`. In the repository settings, the Pages source must be **GitHub Actions**.

The site has one dark theme, uses system fonts and loads nothing from other hosts, except images that a README itself contains.

## Out of scope

A backend, accounts, ratings and download counters.

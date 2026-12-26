---
name: frontend-architecture
description: "Code organization for React and Next.js apps: where a component, hook, helper, constant, type or API call goes, and how a module is split. Use when creating or moving frontend files, extracting shared code, splitting a large component, deciding where business logic lives, adding an `index.ts` barrel, naming files, or reviewing a change for structure, import direction or duplication. Not for hooks rules and rendering, Next.js file conventions or tests."
---

# Frontend architecture

This skill answers: **where does this code go, and what shape should it have?**

**The project's own architecture document always wins.** Look for a frontend guide, decision records, agent
instructions and lint rules first, then at the neighbouring code. An existing consistent convention beats
the defaults below. Do not start a second convention next to it.

Related: `engineering-paved-path:react-best-practices`, `engineering-paved-path:next-best-practices`,
`engineering-paved-path:react-testing-library`.

## Principles

1. **Start local.** Code lives beside its only consumer and moves up when a second one appears.
2. **Imports go one way.** Shared code does not know who uses it.
3. **Name by purpose.** `currency.ts` tells a reader more than `utils.ts`.
4. **Keep the tree shallow.** No folder for one file without companions.

## Three levels

| Level | Contains | Typical place |
|---|---|---|
| Route-local | Code of one route | `app/<route>/_components/`, or files beside the page |
| Feature | One product capability used by several routes | `features/<name>/` |
| Shared | Domain-free UI, API client, generic functions | `components/`, `lib/` |

A small app often needs only the first and the last. Add `features/` when several routes share the same
domain code, not in advance.

## Where does it go?

Stop at the first match:

1. A framework file (`page`, `layout`, `route`…) → the route folder, kept thin.
2. Used by one component → the folder of that component.
3. Used by several components of one route → that route.
4. Used by several routes, knows the product's domain → its feature, or a topic module in `lib/` if the project has no features.
5. Used by several routes, knows nothing of the domain → shared.
6. Talks to the backend → the API layer; components call its functions or hooks, not `fetch`.

**Promote** to the nearest common parent of the consumers, not straight to the top. Move the tests too,
update all imports, and leave no re-export behind. Similar-looking code with different reasons to change
is not duplication: leave it apart.

## Import direction

`route → feature → shared → external packages`

- Shared never imports a feature or a route.
- A route never imports the private files of a sibling route.
- Features do not import each other's internals. Compose them in the route, or move the common part down.
- Use the path alias across folders and relative paths inside one folder.
- Enforce this with a lint rule or a small test when the project has none.

## Business logic

| Concern | Lives in |
|---|---|
| Markup, events, loading/empty/error branches | component |
| State, effects, combining queries | the component while small, then a `useX` hook |
| Rules: filter, sort, group, calculate, permit | pure functions with unit tests |
| Requests, cache keys, invalidation | API layer |
| Rules that must hold regardless of the UI | the server |

- A component should read as: get data, apply functions, render.
- Split by mixed concerns, not by line count.
- Server data stays in the query cache or in Server Components. Do not copy it into local state.
- Keep UI state low in the tree. State worth sharing by link belongs in the URL.
- Context is for passing dependencies such as theme or session, not a default store.

## Helper, util, hook, lib

- **Helper**: pure, knows the domain (`groupOrdersByStatus`). Beside its consumer.
- **Util**: pure, could be copied into any project (`clamp`). In a shared module named by topic.
- **Hook**: calls other hooks. If it does not, it is a function and has no `use` prefix.
- **Lib module**: a configured wrapper around a library or platform (API client, date setup).

`helpers.ts` is fine inside a component folder, where its scope is clear. Avoid top-level `utils.ts`,
`helpers/`, `common/` and `types/`: they collect unrelated code.

## Constants and types

- Constants sit at the level of their consumers, outside component bodies, with `as const` for literal sets.
- User-visible text goes to the i18n files if the project has them; colours and spacing to design tokens.
- Props types stay in the component file. API types come from the shared contract; do not redeclare them.

## Barrels

- An `index.ts` may expose the public surface of a component or feature folder, by name.
- No `export *`, and no barrel that gathers a whole layer: it slows builds and hides import cycles.
- Inside a folder, import the sibling file, never your own `index.ts`.

## Naming

If the project has no convention:

| Thing | Convention |
|---|---|
| Component file and folder | `OrderCard/OrderCard.tsx` |
| Hook | `useOrderFilters.ts` |
| Topic module | `kebab-case.ts` |
| Companions | `helpers.ts`, `constants.ts`, `types.ts` |
| Test | `<file>.test.ts(x)` beside the file |

One exported component per file. Prefer named exports, except where the framework requires a default one.

## Review checklist

- [ ] Each file is at the lowest level that serves all its consumers.
- [ ] No import against the direction; no reach into a sibling route.
- [ ] Rules are pure functions with tests, not inline in JSX or effects.
- [ ] No request outside the API layer; no server data copied into state.
- [ ] No new catch-all file or folder; modules are named by topic.
- [ ] Barrels use named exports only.
- [ ] Tests moved with the code; no leftover shim.
- [ ] No unrelated reorganization in a feature change.

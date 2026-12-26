# engineering-paved-path

Technical skills for TypeScript web projects. It is the single source of the technical skills used by the agents in this marketplace.

## Contents

| Skill | Purpose | Origin |
| :- | :- | :- |
| `engineering-paved-path:react-best-practices` | React components, hooks and state: practices and anti-patterns | Third-party |
| `engineering-paved-path:react-testing-library` | Component and hook tests with React Testing Library and Vitest | Third-party |
| `engineering-paved-path:next-best-practices` | Next.js App Router conventions and pitfalls | Own |
| `engineering-paved-path:frontend-architecture` | Where React and Next.js code goes and how a module is split | Own |
| `engineering-paved-path:fastify-best-practices` | Fastify servers: routes, plugins, validation, errors, deployment | Third-party |
| `engineering-paved-path:onion-architecture` | Which ring backend code belongs to and what it may import | Own |
| `engineering-paved-path:drizzle-orm-patterns` | Drizzle ORM schemas, queries, relations, transactions, migrations | Third-party |
| `engineering-paved-path:postgresql-table-design` | PostgreSQL types, indexes, constraints, performance | Third-party |
| `engineering-paved-path:zod` | Zod schemas, parsing and error handling | Third-party |
| `engineering-paved-path:typescript-expert` | Types, compiler performance, monorepos, migration, tooling | Third-party |
| `engineering-paved-path:security` | Web application security by OWASP Top 10:2025 | Third-party |
| `engineering-paved-path:mermaid-diagram` | Mermaid diagrams in Markdown | Third-party |

Claude loads a skill when its description matches the task. You can also start one with a slash command, for example `/engineering-paved-path:zod`.

## Notes

- The examples in `security` target React, Express, MongoDB and JWT. The OWASP principles apply to other stacks; the code does not carry over directly to Fastify or PostgreSQL.
- `onion-architecture` and `frontend-architecture` describe one style each. The agents of this marketplace load them only when the project follows or adopts that style.
- The skills are text only: the plugin has no scripts, hooks or MCP servers.

## Dependencies

None.

## Install

```
/plugin marketplace add mshcherb/dev-digest-ai-marketplace
/plugin install engineering-paved-path@dev-digest-ai-marketplace
```

Supported versions: [COMPATIBILITY.md](COMPATIBILITY.md).

## Licence and notices

- Own content: [MIT](https://github.com/mshcherb/dev-digest-ai-marketplace/blob/main/LICENSE).
- Nine skills are third-party. Copyright lines, changes and licence texts: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
- Sources and how each licence was checked: [docs/THIRD-PARTY.md](https://github.com/mshcherb/dev-digest-ai-marketplace/blob/main/docs/THIRD-PARTY.md).

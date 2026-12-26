# Stack to skill

Used by `sdd-engineering:implementation-planner` and `sdd-engineering:implementer`. Load only the skills whose row
matches the touched area, by their full name. The rules on conflicts and on missing skills are in the agent prompts.

| What you find in the touched area | Skill |
|---|---|
| React components, hooks or state | `engineering-paved-path:react-best-practices` |
| Next.js routes, layouts or server components | `engineering-paved-path:next-best-practices` |
| Fastify routes, plugins or hooks | `engineering-paved-path:fastify-best-practices` |
| Drizzle ORM schema, queries or migrations | `engineering-paved-path:drizzle-orm-patterns` |
| the schema of a PostgreSQL database or a migration changes | `engineering-paved-path:postgresql-table-design` |
| Zod schemas or contracts | `engineering-paved-path:zod` |
| React Testing Library tests are written or changed | `engineering-paved-path:react-testing-library` |
| non-trivial TypeScript types or `tsconfig` changes | `engineering-paved-path:typescript-expert` |
| authentication, secrets or untrusted input is handled | `engineering-paved-path:security` |
| a Mermaid diagram is written or changed | `engineering-paved-path:mermaid-diagram` |
| a backend that follows, or by the plan adopts, onion or layered architecture | `engineering-paved-path:onion-architecture` |
| a React or Next.js frontend that follows, or by the plan adopts, feature folders with one-way imports | `engineering-paved-path:frontend-architecture` |

Load the two architecture skills (the last two rows) only when the project's documents or its code show that style,
or the task adopts it.

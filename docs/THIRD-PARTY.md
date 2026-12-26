# Third-party skills

**Rule: no third-party skill is published before it is listed here.** A skill whose licence is missing,
unclear or forbids redistribution is not copied; it is replaced by an own text or left out.

All twelve skills are in `plugins/engineering-paved-path/skills/`. Copyright lines, changes and licence
texts: [THIRD-PARTY-NOTICES.md](../plugins/engineering-paved-path/THIRD-PARTY-NOTICES.md).

"Repository licence" means the `LICENSE` file at the repository root, read through the GitHub API.
"Compared" means the local copy was compared with the upstream files. All checks: 2026-12-26.

| Skill | Origin | Licence | How verified (2026-12-26) | Decision |
| :- | :- | :- | :- | :- |
| `react-best-practices` | [course starter repository](https://github.com/ai-agentic-engineering-neo/dev-digest) | MIT, Ivan Lapa | Repository licence; no skill-level licence; compared: same except the code organization section | copied |
| `react-testing-library` | [course starter repository](https://github.com/ai-agentic-engineering-neo/dev-digest) | MIT, Ivan Lapa | Repository licence; no skill-level licence; compared: identical | copied |
| `security` | [course starter repository](https://github.com/ai-agentic-engineering-neo/dev-digest) | MIT, Ivan Lapa | Repository licence; no skill-level licence; compared: identical. See note 1 | copied |
| `mermaid-diagram` | [course starter repository](https://github.com/ai-agentic-engineering-neo/dev-digest) | MIT, Ivan Lapa | Repository licence; no skill-level licence; compared: identical | copied |
| `fastify-best-practices` | [mcollina/skills](https://github.com/mcollina/skills) | MIT, Matteo Collina | Repository licence; no skill-level licence; compared: an earlier version of the same files | copied |
| `drizzle-orm-patterns` | [giuseppe-trisciuoglio/developer-kit](https://github.com/giuseppe-trisciuoglio/developer-kit) | MIT, Giuseppe Trisciuoglio | Repository licence; no skill-level licence; compared: identical | copied |
| `postgresql-table-design` | [wshobson/agents](https://github.com/wshobson/agents), text also in [timescale/pg-aiguide](https://github.com/timescale/pg-aiguide) | MIT, Seth Hobson; Apache-2.0, Timescale | Both repository licences and the Timescale `NOTICE`; compared with both. See note 2 | copied, both licences kept |
| `zod` | [pproenca/dot-skills](https://github.com/pproenca/dot-skills) | MIT, no holder named | Repository licence; no skill-level licence; compared: identical | copied |
| `typescript-expert` | [sickn33/agentic-awesome-skills](https://github.com/sickn33/agentic-awesome-skills), from [vudovn/ag-kit](https://github.com/vudovn/ag-kit) | MIT, VUDOVN | `LICENSE` in the skill folder and both repository licences; compared: near-identical. See note 3 | copied |
| `next-best-practices` | Written from the [Next.js documentation](https://nextjs.org/docs/app) | Own | `vercel-labs/next-skills` has no licence, so its skill was not used | own replacement |
| `onion-architecture` | This marketplace | Own | Generalised from the author's own project skill | own |
| `frontend-architecture` | This marketplace | Own | Generalised from the author's own project skill | own |

## Notes

1. The four starter skills were in the starter repository, published under MIT. Their earlier origin is not
   recorded there. `security/references.md` lists other security skills as sources, one of them
   (Trail of Bits) under CC BY-SA 4.0. A phrase comparison with five of the listed repositories, that one
   included, found practically no shared text.
2. About 97% of the text matches Timescale's `design-postgres-tables`. A contributor to that
   repository submitted it to `wshobson/agents` (pull request 113). Whether it was meant to be relicensed
   as MIT is not stated, so the Apache-2.0 conditions are met as well: licence text, `NOTICE` and attribution.
3. The `sickn33` repository puts its original documentation under CC BY 4.0 unless a more specific notice
   applies; the MIT `LICENSE` in the skill folder is that notice. `docs/sources/sources.md` has no entry
   for this skill. About 96% of the text also matches the older `carlrannaberg/claudekit` (MIT, claudekit
   contributors), which is credited in the notices.

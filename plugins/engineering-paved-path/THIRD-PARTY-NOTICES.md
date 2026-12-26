# Third-party notices

Nine of the twelve skills in this plugin are third-party work. This file names their source, copyright
and changes. The three others, `next-best-practices`, `onion-architecture` and `frontend-architecture`,
were written for this plugin.

Files not needed by a skill at run time (registry files, READMEs, references that no `SKILL.md` links to)
were left out. Any other change is listed below.

## Skills under the MIT License

### react-best-practices, react-testing-library, security, mermaid-diagram

- Source: the course starter repository of the `ai-agentic-engineering-neo` organization on GitHub, folder `.claude/skills/`
- Copyright (c) 2026 Ivan Lapa
- Their origin before that repository is not recorded there.
- Changes:
  - `react-best-practices`: the "Code Organization" section was replaced by a pointer to `engineering-paved-path:frontend-architecture`; description adjusted.
  - `react-testing-library`: `README.md` left out.
  - `mermaid-diagram`: removed a mention of a `references.md` that does not exist in the source.
  - `security`: none.

### fastify-best-practices

- Source: https://github.com/mcollina/skills, `skills/fastify`
- Copyright (c) 2026 Matteo Collina
- Changes: `tile.json` left out. The copy is of an earlier version than the current upstream one, which adds tables of contents.

### drizzle-orm-patterns

- Source: https://github.com/giuseppe-trisciuoglio/developer-kit, `plugins/developer-kit-typescript/skills/drizzle-orm-patterns`
- Copyright (c) 2025 Giuseppe Trisciuoglio
- Changes: `allowed-tools` removed from the frontmatter; `references/patterns.md`, `references/examples.md` and `references/best-practices.md` left out.

### zod

- Source: https://github.com/pproenca/dot-skills, `skills/.curated/zod`
- Copyright (c) 2025 (the upstream licence names no holder)
- Changes: `README.md` and `metadata.json` left out, with the link to the latter; placeholder link in the rule template made a valid URL. Pointers to skills that are not shipped here removed from `SKILL.md`.

### typescript-expert

- Source: https://github.com/sickn33/agentic-awesome-skills (formerly `antigravity-awesome-skills`), `skills/typescript-expert`
- Copyright (c) 2026 Antigravity User (repository licence)
- Adapted there from https://github.com/vudovn/ag-kit, `.agent/skills/typescript-expert`: Copyright (c) 2026 VUDOVN
- Most of the text also appears in the older https://github.com/carlrannaberg/claudekit, `src/agents/typescript/typescript-expert.md`: Copyright (c) 2024 claudekit contributors
- Changes: `references/` and `scripts/` left out; step 0 (stop and hand over to subagents that are not shipped here) removed.

## postgresql-table-design: MIT License and Apache License 2.0

- Source: https://github.com/wshobson/agents, `plugins/database-design/skills/postgresql-table-design` (MIT)
- Copyright (c) 2024 Seth Hobson
- Nearly all of the text also appears in https://github.com/timescale/pg-aiguide, `skills/design-postgres-tables` (Apache License 2.0)
- Copyright 2025 Timescale, Inc., d/b/a Tiger Data
- The conditions of both licences are kept: MIT below, Apache in
  [LICENSE-APACHE-2.0.txt](skills/postgresql-table-design/LICENSE-APACHE-2.0.txt) with the upstream
  [NOTICE](skills/postgresql-table-design/NOTICE).
- Changes: `SKILL.md` differs from the Timescale text (name, description and small wording and formatting
  differences made before it reached this plugin). None made here; the two licence files were added.

## MIT License

The following text applies to each MIT-licensed skill above, with the copyright lines given there.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

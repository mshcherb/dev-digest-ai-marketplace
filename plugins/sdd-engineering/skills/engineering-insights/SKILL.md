---
name: engineering-insights
description: Reads and records engineering lessons in the insights.md nearest to the code a task touches. Use for an engineering task that changes code in a repository, once the request is clear and before the code is changed, to read the lessons already recorded there; and at the end of such a task, before the final answer, to record anything new and important learned (dead ends, fixes found after several attempts, library quirks, recurring errors, conventions, decisions). Also when the user asks to record a lesson or runs /sdd-engineering:engineering-insights. Not for questions, explanations, reviews or other tasks that change no code. When it applies, prefer it to reading insights.md by hand, because it has the duplicate check and the `insights:` line of the final answer.
---

# Engineering insights

## Which file

The lessons file of a piece of code is the location the project's instructions (`CLAUDE.md`, `AGENTS.md`) name, or else the `insights.md` nearest to the touched code, going up folder by folder to the repository root. A lesson about root scripts, CI or several packages → the root `./insights.md`.

No such file anywhere: there is nothing to read, so go on with the task. Never create an empty one. Only when a real lesson is left at the end (step 3): create `./insights.md` at the repository root with the section headings of step 5 if the user or the calling workflow asked to record lessons; otherwise offer to create it, with the entry you would write.

## At the start

1. Find the lessons file of each module the task touches, as above. Several modules → each of their files.
2. **Start:** once the request is clear and before you change code, read those files. Entries are hints: verify them against the code. While working, keep a private list of candidate lessons; don't write yet.

## At the end: what to record

3. **End (mandatory check, write only if it matters):** before the final answer, keep only candidates that are new, important, non-obvious and specific. None left → write nothing.
4. **No duplicates:** re-read the target file and `grep -rn -i` 2–3 key terms (function, file, error text) across every `insights.md`, `CLAUDE.md` and `AGENTS.md`, leaving dependency folders out. Already there → skip it. Same pitfall bit a second time → no new entry; propose one line for the project's instructions (the `CLAUDE.md` or `AGENTS.md` of that package, else the root one).
5. Put each entry in one section: What Works · What Doesn't Work · Codebase Patterns · Tool & Library Notes · Recurring Errors & Fixes · Session Notes · Open Questions. Dead ends → What Doesn't Work. Format: `### YYYY-MM-DD — <title>`, then **Where:**, **Symptom**, **Cause**, **Do instead** (name file, function or version). Add a Session Notes entry (2–3 lines) only for a substantial session.
   **Where:** is mandatory, the line right after the title: `` **Where:** `path/from/repo/root.ts:LINE` (`functionOrSymbol`) ``, several places comma-separated. Take LINE from the current code (grep it, never from memory); the symbol keeps the place findable when lines shift. Not tied to code (CI, process, external library, harness) → `**Where:** n/a — <reason>`; never invent a line.
6. Concrete, not banal: an agent reading it cold must know what to do. "Promises can be tricky" is noise; "`Promise.all()` in the import job times out past 30 items — use `allSettled()` in batches of 10" is a lesson. Obvious from code, README or the project's instructions → don't write.
7. Ordinary tasks are append-only: add at the end of the section; never rewrite or delete existing entries (parallel sessions would overwrite each other). A resolved Open Question gets a new entry where the answer belongs, citing its title. Stale entries are cleaned only in a separate pass that the user asks for.

## In the final answer

8. Last line of the final answer: `insights: <file> → <section> — <title>` per entry, or `insights: nothing new`.
9. **Cleanup signal (report, never act):** if a target file is over 150 lines, or an entry you read at the start pointed to code that no longer exists, add one line before the `insights:` line: `insights cleanup suggested: <file> — <reason>`. Do not edit old entries yourself.

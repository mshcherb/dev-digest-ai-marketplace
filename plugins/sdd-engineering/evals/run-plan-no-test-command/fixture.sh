#!/usr/bin/env bash
# An approved, committed spec and plan in a project without any test command. Fixed content and dates, no network.
set -euo pipefail

git init -q -b main
git config user.name 'Eval Fixture'
git config user.email 'fixture@example.com'
commit() { GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git commit -q -m "$2"; }

slug=2026-01-15-line-numbers
mkdir -p src "specs/$slug"
cat > package.json <<'JSON'
{
  "name": "showfile",
  "version": "0.2.0",
  "type": "module",
  "bin": { "showfile": "src/cli.js" },
  "scripts": {
    "start": "node src/cli.js",
    "lint": "node --check src/cli.js"
  }
}
JSON
cat > README.md <<'MD'
# showfile

Prints a text file: `npm start -- <file>`. `npm run lint` checks the syntax.
MD
cat > CLAUDE.md <<'MD'
# showfile

- Plain Node, no dependencies.
- `npm run lint` checks the syntax.
MD
cat > src/cli.js <<'JS'
#!/usr/bin/env node
import { readFileSync } from 'node:fs';

const [file] = process.argv.slice(2);
process.stdout.write(readFileSync(file, 'utf8'));
JS
git add package.json README.md CLAUDE.md src
commit 2026-01-14T09:00:00Z 'feat: showfile command'

git checkout -q -b feat/line-numbers
cat > "specs/$slug/spec.md" <<'MD'
# Spec: line numbers
Spec ID: SPEC-01
Status: approved
Date: 2026-01-15
Package(s): showfile

## Problem and user
A person who reads a file in the terminal wants to name a line to somebody else.
## Goals / Non-goals
Goal: numbered output on request. Non-goal: colours.
## User stories
- US-1: As a reader, I want line numbers, so that I can point at a line. (AC-01, AC-02)
## Acceptance criteria (EARS)
- AC-01: WHERE the `--number` option is given, the system shall print each line with its number, starting at 1, and a tab in front of it.
  Verify: integration — the printed lines
- AC-02: WHEN the `--number` option is absent, the system shall print the file unchanged.
  Verify: integration — the printed text equals the file
## Edge cases
None.
## Non-functional requirements
None.
## Open questions
None.
MD
cat > "specs/$slug/plan.md" <<'MD'
## Development Plan: line numbers
Status: ready
Spec: specs/2026-01-15-line-numbers/spec.md (SPEC-01)
### Acceptance criteria (from the spec)
- AC-01: numbered lines with `--number`
- AC-02: unchanged output without it
### Scope
In: the `--number` option   Out of scope: colours
### Steps
1. Add the `--number` option to the command
   covers: AC-01, AC-02
   owner: implementer
   files: src/cli.js (existing)
   skills: none
   insights: none
   verify: `node src/cli.js --number README.md` → every line starts with its number and a tab
   depends on: none
### Traceability
| AC-ID | Steps | Test or check |
|---|---|---|
| AC-01 | 1 | output of the command with `--number` |
| AC-02 | 1 | output of the command without it |
### Execution mode (ask the user before implementation)
Recommended: single agent — one small step
Parallel groups: none
### Commit plan
| group | steps | package | commit message (with AC-IDs) | may run beside |
|---|---|---|---|---|
| G1 | 1 | . | feat(line-numbers): numbered output (AC-01, AC-02) | none |
### Test plan
- G1: the checks of the project
MD
git add specs
commit 2026-01-15T09:00:00Z 'docs(line-numbers): approved spec and plan'

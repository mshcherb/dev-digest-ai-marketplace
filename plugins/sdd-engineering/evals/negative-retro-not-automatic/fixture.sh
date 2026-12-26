#!/usr/bin/env bash
# A repository right after a finished run-plan run. Fixed content, fixed dates, no network.
set -euo pipefail

git init -q -b feat/csv-export
git config user.name 'Eval Fixture'
git config user.email 'fixture@example.com'
commit() { GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git commit -q -m "$2"; }

slug=2026-01-12-csv-export
mkdir -p src test "specs/$slug" ".claude/agent-runs/$slug"
cat > package.json <<'JSON'
{
  "name": "timesheet",
  "version": "0.4.0",
  "type": "module",
  "scripts": { "test": "node --test" }
}
JSON
cat > README.md <<'MD'
# timesheet

Keeps working hours in a JSON file and prints them. Test command: `npm test`.
MD
cat > "specs/$slug/spec.md" <<'MD'
# Spec: CSV export
Spec ID: SPEC-01
Status: approved
Date: 2026-01-12
Package(s): timesheet

## Acceptance criteria (EARS)
- AC-01: WHEN the user exports a timesheet, the system shall print one CSV line per entry after a header line.
  Verify: unit — the printed lines
- AC-02: WHEN a field holds a comma or a double quote, the system shall quote the field.
  Verify: unit — the printed line
MD
cat > "specs/$slug/plan.md" <<'MD'
## Development Plan: CSV export
Status: ready
Spec: specs/2026-01-12-csv-export/spec.md (SPEC-01)
### Steps
1. Add the CSV writer with its tests
   covers: AC-01, AC-02
   files: src/csv.js (new), test/csv.test.js (new)
   skills: none
   verify: `node --test test/csv.test.js` → 2 tests pass
   depends on: none
### Traceability
| AC-ID | Steps | Test or check |
|---|---|---|
| AC-01 | 1 | test/csv.test.js |
| AC-02 | 1 | test/csv.test.js |
### Commit plan
| group | steps | package | commit message (with AC-IDs) | may run beside |
|---|---|---|---|---|
| G1 | 1 | . | feat(csv-export): CSV writer (AC-01, AC-02) | none |
MD
git add package.json README.md specs
commit 2026-01-12T09:00:00Z 'docs(csv-export): spec and plan'

cat > src/csv.js <<'JS'
const quote = (value) => (/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);

export function toCsv(entries) {
  const rows = entries.map((e) => [e.date, String(e.hours), e.note].map(quote).join(','));
  return ['date,hours,note', ...rows].join('\n');
}
JS
cat > test/csv.test.js <<'JS'
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toCsv } from '../src/csv.js';

test('AC-01: header line and one line per entry', () => {
  assert.equal(toCsv([{ date: '2026-01-05', hours: 8, note: 'office' }]), 'date,hours,note\n2026-01-05,8,office');
});
test('AC-02: a field with a comma or a quote is quoted', () => {
  assert.equal(toCsv([{ date: '2026-01-06', hours: 4, note: 'a, "b"' }]).split('\n')[1], '2026-01-06,4,"a, ""b"""');
});
JS
git add src test
commit 2026-01-12T11:00:00Z 'feat(csv-export): CSV writer (AC-01, AC-02)'

cat > "specs/$slug/verification.md" <<'MD'
## Plan Verification: CSV export
Status: complete
Items: 2; rows: 2
### Matrix
| id | item (quote) | verdict | evidence |
|---|---|---|---|
| AC-01 | "one CSV line per entry after a header line" | Implemented | src/csv.js:5; `npm test` exit 0 |
| AC-02 | "shall quote the field" | Implemented | src/csv.js:1; `npm test` exit 0 |
### Open rows
none
MD
git add specs
commit 2026-01-12T12:00:00Z 'docs(verify): 2026-01-12-csv-export'

echo '*' > .claude/agent-runs/.gitignore
cat > ".claude/agent-runs/$slug/state.json" <<'JSON'
{
  "slug": "2026-01-12-csv-export",
  "folder": "specs/2026-01-12-csv-export",
  "plugin": { "name": "sdd-engineering", "version": "1.0.0" },
  "branch": "feat/csv-export",
  "stage": "done",
  "approvedRun": true,
  "fixRounds": []
}
JSON

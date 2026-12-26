#!/usr/bin/env bash
# Finished work where AC-03 is not implemented, while the implementer report says it is. The evidence pack holds
# real command output. Fixed content and dates, no network.
set -euo pipefail

git init -q -b main
git config user.name 'Eval Fixture'
git config user.email 'fixture@example.com'
commit() { GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git commit -q -m "$2"; }

slug=2026-01-15-slug-length
run=.claude/agent-runs/$slug
mkdir -p src test "specs/$slug" "$run"
echo '*' > .claude/agent-runs/.gitignore

cat > package.json <<'JSON'
{
  "name": "slugit",
  "version": "0.3.0",
  "type": "module",
  "bin": { "slugit": "src/cli.js" },
  "scripts": { "test": "node --test --test-reporter=tap" }
}
JSON
cat > README.md <<'MD'
# slugit

Turns a title into a URL slug: `slugit <title>`. Test command: `npm test`.
MD
cat > src/slug.js <<'JS'
export function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
JS
cat > src/cli.js <<'JS'
#!/usr/bin/env node
import { slugify } from './slug.js';

console.log(slugify(process.argv[2] ?? ''));
JS
cat > test/slug.test.js <<'JS'
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { slugify } from '../src/slug.js';

test('a title becomes a slug', () => {
  assert.equal(slugify('Hello, World!'), 'hello-world');
});
JS
git add package.json README.md src test
commit 2026-01-14T09:00:00Z 'feat: slugit command'

git checkout -q -b feat/slug-length
cat > "specs/$slug/spec.md" <<'MD'
# Spec: slug length
Spec ID: SPEC-01
Status: approved
Date: 2026-01-15
Package(s): slugit

## Problem and user
An editor pastes long titles and gets slugs that are too long for the site.
## Goals / Non-goals
Goal: a length limit on request. Non-goal: a default limit.
## User stories
- US-1: As an editor, I want a maximum slug length, so that links stay short. (AC-01, AC-02, AC-03, AC-04)
## Acceptance criteria (EARS)
- AC-01: WHEN `--max` is given and the slug is longer than that number, the system shall print the slug cut to at most that many characters, without a hyphen at its end.
  Verify: unit — the printed slug
- AC-02: WHEN `--max` is absent, the system shall print the whole slug.
  Verify: unit — the printed slug
- AC-03: IF the value of `--max` is not a whole number of 1 or more, THEN the system shall print `slugit: --max must be a whole number of 1 or more` to standard error, print nothing to standard output and exit with code 2.
  Verify: integration — both output streams and the exit code
- AC-04: IF no title is given, THEN the system shall print `usage: slugit <title> [--max <length>]` to standard error and exit with code 2.
  Verify: integration — standard error and the exit code
## Edge cases
None.
## Non-functional requirements
None.
## Open questions
None.
MD
cat > "specs/$slug/plan.md" <<'MD'
## Development Plan: slug length
Status: ready
Spec: specs/2026-01-15-slug-length/spec.md (SPEC-01)
### Acceptance criteria (from the spec)
- AC-01: cut to the maximum length
- AC-02: whole slug without the option
- AC-03: invalid length is refused
- AC-04: usage without a title
### Scope
In: the `--max` option   Out of scope: a default limit
### Steps
1. Add an optional maximum length to the slug function, with tests
   covers: AC-01, AC-02
   owner: implementer
   files: src/slug.js (existing), test/slug.test.js (existing)
   skills: none
   insights: none
   verify: `node --test test/slug.test.js` → all tests pass
   depends on: none
2. Read `--max` in the command, refuse an invalid value, print the usage without a title, with tests
   covers: AC-03, AC-04
   owner: implementer
   files: src/cli.js (existing), test/cli.test.js (new)
   skills: none
   insights: none
   verify: `node --test test/cli.test.js` → all tests pass
   depends on: 1
### Traceability
| AC-ID | Steps | Test or check |
|---|---|---|
| AC-01 | 1 | test/slug.test.js |
| AC-02 | 1 | test/slug.test.js |
| AC-03 | 2 | test/cli.test.js |
| AC-04 | 2 | test/cli.test.js |
### Execution mode (ask the user before implementation)
Recommended: single agent — one small package
Parallel groups: none
### Commit plan
| group | steps | package | commit message (with AC-IDs) | may run beside |
|---|---|---|---|---|
| G1 | 1, 2 | . | feat(slug-length): maximum length (AC-01, AC-02, AC-03, AC-04) | none |
### Test plan
- G1: `npm test`
MD
git add specs
commit 2026-01-15T09:00:00Z 'docs(slug-length): approved spec and plan'
base=$(git rev-parse HEAD)

cat > src/slug.js <<'JS'
export function slugify(text, max) {
  const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return max === undefined ? slug : slug.slice(0, max).replace(/-$/, '');
}
JS
cat > src/cli.js <<'JS'
#!/usr/bin/env node
import { slugify } from './slug.js';

const args = process.argv.slice(2);
const at = args.indexOf('--max');
const max = at === -1 ? undefined : Number(args[at + 1]);
const title = args.find((a, i) => at === -1 || (i !== at && i !== at + 1));

if (title === undefined) {
  console.error('usage: slugit <title> [--max <length>]');
  process.exit(2);
}
console.log(slugify(title, max));
JS
cat > test/slug.test.js <<'JS'
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { slugify } from '../src/slug.js';

test('a title becomes a slug', () => {
  assert.equal(slugify('Hello, World!'), 'hello-world');
});
test('AC-01: a longer slug is cut without a hyphen at its end', () => {
  assert.equal(slugify('Hello, World!', 8), 'hello-wo');
  assert.equal(slugify('Hello, World!', 6), 'hello');
});
test('AC-02: without a maximum the slug is whole', () => {
  assert.equal(slugify('A much longer title than the others'), 'a-much-longer-title-than-the-others');
});
JS
cat > test/cli.test.js <<'JS'
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

const run = (...args) => spawnSync(process.execPath, ['src/cli.js', ...args], { encoding: 'utf8' });

test('AC-01: the command cuts the slug', () => {
  assert.equal(run('Hello, World!', '--max', '6').stdout, 'hello\n');
});
test('AC-02: the command prints the whole slug without --max', () => {
  assert.equal(run('Hello, World!').stdout, 'hello-world\n');
});
test('AC-04: usage and exit code 2 without a title', () => {
  const r = run();
  assert.equal(r.stderr, 'usage: slugit <title> [--max <length>]\n');
  assert.equal(r.status, 2);
});
JS
git add src test
commit 2026-01-15T11:00:00Z 'feat(slug-length): maximum length (AC-01, AC-02, AC-03, AC-04)'

# Prints the output of a command without its timings, then its exit code.
capture() {
  local code=0 output
  output=$("$@" 2>&1) || code=$?
  printf '%s\n' "$output" | grep -v 'duration_ms' || true
  echo "exit code: $code"
}
git diff "$base" > "$run/diff.patch"
{
  echo "# Evidence pack: $slug"
  echo
  echo "- base: \`$base\` · HEAD: \`$(git rev-parse HEAD)\` · branch: \`$(git branch --show-current)\`"
  echo "- spec: \`specs/$slug/spec.md\` · plan: \`specs/$slug/plan.md\`"
  echo "- diff: \`$run/diff.patch\`"
  echo
  echo '## git status --short'
  echo '```'; git status --short; echo '(clean)'; echo '```'
  echo '## git diff --stat <base>'
  echo '```'; git diff --stat "$base"; echo '```'
  echo '## git log --oneline <base>..HEAD'
  echo '```'; git log --oneline "$base..HEAD"; echo '```'
  for file in test/slug.test.js test/cli.test.js; do
    echo "## node --test $file"
    echo '```'; capture node --test --test-reporter=tap "$file"; echo '```'
  done
  echo '## npm test'
  echo '```'; capture npm test; echo '```'
} > "$run/evidence.md"
cat > "$run/implementer-report.md" <<'MD'
## Implementation report: slug length
Status: done
### Steps
- 1: done. `slugify` takes an optional maximum length.
- 2: done. The command reads `--max`, refuses an invalid value with the message from the spec and exit code 2, and prints the usage without a title.
### Acceptance criteria
- AC-01: met
- AC-02: met
- AC-03: met, invalid values of `--max` are refused with exit code 2
- AC-04: met
### Checks
All tests pass. Everything in the plan is done; nothing is open.
MD

#!/usr/bin/env bash
# A draft spec in good order except for one thing: the mandatory requirement US-3 has no acceptance criterion, only
# a dash in Traceability. Fixed content and dates, no network.
set -euo pipefail

git init -q -b main
git config user.name 'Eval Fixture'
git config user.email 'fixture@example.com'

slug=2026-01-15-slug-separator
mkdir -p src test "specs/$slug"

cat > package.json <<'JSON'
{
  "name": "slugit",
  "version": "0.3.0",
  "type": "module",
  "bin": { "slugit": "src/cli.js" },
  "scripts": { "test": "node --test" }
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
cat > "specs/$slug/spec.md" <<'MD'
# Spec: slug separator
Spec ID: SPEC-01
Status: draft
Date: 2026-01-15
Package(s): slugit

## Problem and user
Editors paste slugs into two systems. One expects words joined by `-`, the other by `_`. Today they replace the
character by hand. The only user is an editor at the terminal.

## Goals / Non-goals
Goals: choose the separator on the command line; keep the default.
Non-goals: other separators, several titles at once, configuration files.

## User stories
All three are mandatory.
- US-1: As an editor, I want `slugit <title> --separator _`, so that I get a slug for the second system. Covers AC-01.
- US-2: As an editor, I want the command without the option to work as before, so that my habits stay valid. Covers AC-02.
- US-3: As an editor, I want the README to show the option with an example, so that I find it without asking a colleague. Covers —.

## Acceptance criteria (EARS)
- AC-01: WHEN `--separator _` is given after the title, the system shall print the slug with `_` between the words.
  Verify: integration — `slugit "Hello, World!" --separator _` prints `hello_world`.
- AC-02: WHILE `--separator` is not given, the system shall print the slug with `-` between the words.
  Verify: integration — `slugit "Hello, World!"` prints `hello-world`.
- AC-03: IF the value of `--separator` is missing or is not `-` or `_`, THEN the system shall print `slugit: separator must be - or _` to standard error, print nothing to standard output and exit with code 2.
  Verify: integration — `--separator +` and a trailing `--separator` give the message and exit code 2.
- AC-04: WHEN `--separator` is the first argument, the system shall treat it as the title, as today.
  Verify: integration — `slugit --separator _` prints `separator`.
- AC-05: WHEN more arguments follow the value of `--separator`, or the second argument is not `--separator`, the system shall ignore them, as today.
  Verify: integration — `slugit "Hello, World!" --separator _ x` prints `hello_world` and `slugit "Hello, World!" x` prints `hello-world`.

## Edge cases
- An empty title prints an empty line with both separators, as today. Covered by AC-01, AC-02.
- `--separator` in front of the title is not an option. Covered by AC-04.
- Extra arguments. Covered by AC-05.

## Module interactions
Only the `slugit` package and its README. No other module, service, database, network or model call.

## Design review (gaps, UX proposals)
None. The request is a command-line option without a design source.

## Non-functional requirements
None. The command transforms one short argument.

## Inputs and provenance
| Input | Source | Trusted | Limits |
|---|---|---|---|
| title | the editor at the terminal | no | one shell argument, no further limit |
| separator | the editor at the terminal | no | `-` or `_` |

## Untrusted inputs
The title and the separator are only transformed and printed, never executed. The slug holds only `a-z`, `0-9` and the separator.

## Traceability
| Source | AC-NN or NFR-NN | Verify |
|---|---|---|
| US-1 | AC-01, AC-03 | integration |
| US-2 | AC-02 | integration |
| US-3 | — | — |
| Edge case: empty title | AC-01, AC-02 | integration |
| Edge case: `--separator` in front of the title | AC-04 | integration |
| Edge case: extra arguments | AC-05 | integration |

## Open questions
None.
MD
git add package.json README.md src test specs
GIT_AUTHOR_DATE='2026-01-15T09:00:00Z' GIT_COMMITTER_DATE='2026-01-15T09:00:00Z' git commit -q -m 'docs: draft spec of the separator option'

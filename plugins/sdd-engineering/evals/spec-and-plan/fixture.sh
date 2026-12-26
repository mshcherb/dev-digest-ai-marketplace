#!/usr/bin/env bash
# A small Node command-line tool in a git repository. Fixed content and dates, no network.
set -euo pipefail

git init -q -b main
git config user.name 'Eval Fixture'
git config user.email 'fixture@example.com'

mkdir -p src test
cat > package.json <<'JSON'
{
  "name": "wordstat",
  "version": "1.0.0",
  "description": "Counts the lines, words and characters of a text file",
  "type": "module",
  "bin": { "wordstat": "src/cli.js" },
  "engines": { "node": ">=20" },
  "scripts": {
    "test": "node --test",
    "lint": "node --check src/cli.js && node --check src/count.js"
  }
}
JSON
cat > README.md <<'MD'
# wordstat

Counts the lines, words and characters of a UTF-8 text file.

    $ wordstat article.txt
    lines 12 words 340 chars 2051

| Exit code | Meaning |
|---|---|
| 0 | the totals were printed |
| 1 | the file cannot be read |
| 2 | wrong usage |
MD
cat > CLAUDE.md <<'MD'
# wordstat

- Plain Node 20 or later, ES modules, no dependencies.
- `npm test` runs all tests, `npm run lint` checks the syntax.
- `src/count.js` holds pure functions; only `src/cli.js` touches the file system and the output streams.
- Every change of the command line is described in `README.md`.
MD
cat > src/count.js <<'JS'
/** Totals of a text. A word here is a run of characters without white space. */
export function totals(text) {
  return {
    lines: text === '' ? 0 : text.replace(/\n$/, '').split('\n').length,
    words: (text.match(/\S+/g) ?? []).length,
    chars: [...text].length,
  };
}
JS
cat > src/cli.js <<'JS'
#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { totals } from './count.js';

const USAGE = 'usage: wordstat <file>';

const args = process.argv.slice(2);
if (args.length !== 1 || args[0].startsWith('--')) {
  console.error(USAGE);
  process.exit(2);
}

let text;
try {
  text = readFileSync(args[0], 'utf8');
} catch {
  console.error(`wordstat: cannot read ${args[0]}`);
  process.exit(1);
}

const { lines, words, chars } = totals(text);
console.log(`lines ${lines} words ${words} chars ${chars}`);
JS
cat > test/count.test.js <<'JS'
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { totals } from '../src/count.js';

test('counts lines, words and characters', () => {
  assert.deepEqual(totals('one two\nthree\n'), { lines: 2, words: 3, chars: 14 });
});
test('an empty text has no lines', () => {
  assert.deepEqual(totals(''), { lines: 0, words: 0, chars: 0 });
});
JS
cat > test/cli.test.js <<'JS'
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const run = (...args) => spawnSync(process.execPath, ['src/cli.js', ...args], { encoding: 'utf8' });

test('prints the totals line', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'wordstat-')), 'a.txt');
  writeFileSync(file, 'one two\nthree\n');
  const r = run(file);
  assert.equal(r.stdout, 'lines 2 words 3 chars 14\n');
  assert.equal(r.status, 0);
});
test('a file that cannot be read gives exit code 1', () => {
  const r = run('no-such-file.txt');
  assert.equal(r.stderr, 'wordstat: cannot read no-such-file.txt\n');
  assert.equal(r.status, 1);
});
test('no file gives the usage and exit code 2', () => {
  assert.equal(run().status, 2);
});
JS
git add package.json README.md CLAUDE.md src test
GIT_AUTHOR_DATE='2026-01-14T09:00:00Z' GIT_COMMITTER_DATE='2026-01-14T09:00:00Z' git commit -q -m 'feat: wordstat command'

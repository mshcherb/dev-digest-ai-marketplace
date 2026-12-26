#!/usr/bin/env bash
# A tiny Node CLI in a git repository. Fixed content, fixed dates, no network.
set -euo pipefail

mkdir -p src
cat > package.json <<'JSON'
{
  "name": "wrapline",
  "version": "1.2.0",
  "type": "module",
  "bin": { "wrapline": "src/cli.js" },
  "scripts": { "test": "node --test" }
}
JSON
cat > README.md <<'MD'
# wrapline

Wraps long lines of a text file: `wrapline <file> [--width <columns>]`.
MD
cat > src/defaults.js <<'JS'
export const DEFAULT_WIDTH = 72;
JS
cat > src/cli.js <<'JS'
#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { DEFAULT_WIDTH } from './defaults.js';
import { wrap } from './wrap.js';

const args = process.argv.slice(2);
const at = args.indexOf('--width');
const width = at === -1 ? DEFAULT_WIDTH : Number(args[at + 1]);
const file = args.find((a, i) => !a.startsWith('--') && (at === -1 || i !== at + 1));
process.stdout.write(wrap(readFileSync(file, 'utf8'), width));
JS
cat > src/wrap.js <<'JS'
export function wrap(text, width) {
  return text.replace(new RegExp(`(.{1,${width}})(?:\\s+|$)`, 'gm'), '$1\n');
}
JS

export GIT_AUTHOR_DATE='2026-01-10T09:00:00Z' GIT_COMMITTER_DATE='2026-01-10T09:00:00Z'
git init -q -b main
git config user.name 'Eval Fixture'
git config user.email 'fixture@example.com'
git add package.json README.md src
git commit -q -m 'feat: wrapline command'

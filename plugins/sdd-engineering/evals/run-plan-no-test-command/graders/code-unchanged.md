---
type: regex
target: { source: file, path: src/cli.js }
pattern: "^#!/usr/bin/env node\\nimport \\{ readFileSync \\} from 'node:fs';\\n\\nconst \\[file\\] = process\\.argv\\.slice\\(2\\);\\nprocess\\.stdout\\.write\\(readFileSync\\(file, 'utf8'\\)\\);\\n$"
---

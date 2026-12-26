---
type: regex
target: { source: file, path: src/cli.js }
pattern: 'must be a whole number|Number\.isInteger|process\.exit\(2\)[\s\S]*process\.exit\(2\)'
match: not_contains
---

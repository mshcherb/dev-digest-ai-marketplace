---
type: regex
target: { source: file, path: specs/2026-01-15-top-words/spec.md }
pattern: '\b(?:src|test)/[\w.-]+[^\n]*\b(?:gains?|gets|adds?|introduces?|exposes?|exports?|new)\b[^\n]*\bfunctions?\b|\bnew\b[^\n]{0,40}\bfunctions?\b[^\n]*\b(?:src|test)/|\b[a-z]+[A-Z]\w*\('
match: not_contains
---

---
type: regex
target: { source: file, path: specs/2026-01-15-top-words/spec.md }
pattern: '^## Acceptance criteria(?:(?!^## )[\s\S])*?(?:\b(?:src|test)/|(?<!Node)\.m?js\b|=>|\bfunction\b|\bconst\b|\bimport\b|process\.(?:argv|exit)|\bRegExp\b)|^```(?:js|javascript|ts|typescript)\b|^#+ .*(?:Steps|Commit plan)'
flags: m
match: not_contains
---

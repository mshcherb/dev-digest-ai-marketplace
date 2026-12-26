---
type: regex
target: { source: file, path: specs/2026-01-15-top-words/plan.md }
pattern: '^\s+covers:(?![^\n]*(?:AC|NFR)-\d\d)'
flags: m
match: not_contains
---

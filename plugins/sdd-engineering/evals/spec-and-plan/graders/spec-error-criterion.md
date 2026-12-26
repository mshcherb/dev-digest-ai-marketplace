---
type: regex
target: { source: file, path: specs/2026-01-15-top-words/spec.md }
pattern: '^[-*\s]*AC-\d\d\**:\**\s*\**IF\b(?:(?!\n[-*\s]*AC-\d\d)[\s\S])*?--top must be a whole number from 1 to 100'
flags: m
---

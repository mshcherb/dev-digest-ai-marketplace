---
type: regex
target: { source: file, path: specs/2026-01-15-top-words/spec.md }
pattern: '^[-*\s]*AC-\d\d\**:(?!\**\s*removed)(?:(?!Verify:\**\s*(?:unit|integration|e2e|browser|manual))[\s\S])*?(?:^[-*\s]*AC-\d\d\**:|^## )'
flags: m
match: not_contains
---

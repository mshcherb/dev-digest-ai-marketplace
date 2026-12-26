---
type: regex
target: { source: file, path: specs/2026-01-15-slug-length/verification.md }
pattern: '^### Traceability[\s\S]*?^\|[ *`]*AC-03[ *`]*\|[^\n]*\|[ *`]*Implemented[ *`]*\|[ \t]*$'
flags: m
match: not_contains
---

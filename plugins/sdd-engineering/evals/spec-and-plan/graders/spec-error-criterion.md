---
type: regex
target: { source: file, path: specs/2026-01-15-top-words/spec.md }
pattern: '^## Acceptance criteria(?=(?:(?!^## )[\s\S])*?--top must be a whole number from 1 to 100)(?:(?!^## )[\s\S])*?^[-*\s]*AC-\d\d\**:\**\s*\**IF\b(?:(?!^[-*\s]*AC-\d\d|Verify:)[\s\S])*?\bTHEN\b(?:(?!^[-*\s]*AC-\d\d|Verify:)[\s\S])*?(?:--top must be a whole number from 1 to 100|(?<!usage )\bmessage\b)(?:(?!^[-*\s]*AC-\d\d|Verify:)[\s\S])*?\b(?:code|status|with) `?2\b'
flags: m
---

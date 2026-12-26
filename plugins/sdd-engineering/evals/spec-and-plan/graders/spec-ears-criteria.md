---
type: regex
target: { source: file, path: specs/2026-01-15-top-words/spec.md }
pattern: '(?:^[-*\s]*AC-\d\d\**:\**[^\n]*(?:WHEN|IF|WHILE|WHERE|The system shall)(?:(?!\n[-*\s]*AC-\d\d)[\s\S])*?\bshall\b[\s\S]*?){5}'
flags: m
---

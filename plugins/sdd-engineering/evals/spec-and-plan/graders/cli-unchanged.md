---
type: regex
target: { source: file, path: src/cli.js }
pattern: "const USAGE = 'usage: wordstat <file>';[\\s\\S]*console\\.log\\(`lines \\$\\{lines\\} words \\$\\{words\\} chars \\$\\{chars\\}`\\);\\n$"
---

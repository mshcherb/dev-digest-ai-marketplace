# research-tools

A read-only agent that answers one concrete question from the repository, from external sources, or from both.

## Contents

| Type | Name | Purpose |
| :- | :- | :- |
| Agent | `research-tools:researcher` | Searches the code or external sources and returns a report with findings, evidence, links and what was not found |

## Behavior

- **Tools:** `Read`, `Grep`, `Glob`, `WebSearch`, `WebFetch`. It has no `Write`, `Edit` or `Bash`, so it cannot change files, run commands or read git history.
- **Network:** external research uses `WebSearch` and `WebFetch`, so search queries and URLs leave your machine. The agent is told to keep private code, internal names, paths and personal data out of them. That is an instruction, not a technical block. To prevent network use, deny `WebSearch` and `WebFetch` in your permission rules; they apply to the whole session.
- **Unclear question:** it returns 1 to 3 questions and waits. Answer them; the main session sends the answers back to the same agent. After three rounds without a question it ends.
- **Evidence:** each finding is marked `Confirmed` or `Likely`, with `path:line` or a source link. Claims it could not check stay out of the short answer.
- **Model:** `sonnet`.

Example prompts:

```
Use research-tools:researcher to find where upload size is validated in this repository.
Use research-tools:researcher to check what changed in the cookie options between the version we use and the latest one.
```

## Dependencies

None.

## Install

```
/plugin marketplace add mshcherb/dev-digest-ai-marketplace
/plugin install research-tools@dev-digest-ai-marketplace
```

Supported versions: [COMPATIBILITY.md](COMPATIBILITY.md).

## Licence

[MIT](https://github.com/mshcherb/dev-digest-ai-marketplace/blob/main/LICENSE). No third-party content.

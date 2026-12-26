# architecture-review

A read-only agent that reviews code against the project's own architecture documents.

## Contents

| Type | Name | Purpose |
| :- | :- | :- |
| Agent | `architecture-review:architecture-reviewer` | Architecture review; does not change files |

## Behavior

The agent first builds a rule map from the project's architecture documents. If there are none, it says so. The plugin has no built-in project rules.

## Dependencies

- `engineering-paved-path` ^1.0.0

Claude Code installs them with this plugin.

## Install

```
/plugin install architecture-review@dev-digest-ai-marketplace
```

Supported versions: [COMPATIBILITY.md](COMPATIBILITY.md).

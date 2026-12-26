# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [Semantic Versioning](https://semver.org/).

## 1.0.0 - 2026-12-26

### Added

- Agent `architecture-review:architecture-reviewer`: read-only review against a rule map built from the project's documents and boundary configs, with the statuses `pass`, `findings`, `incomplete` and `no-rules`, and a re-review mode for fix rounds.
- Dependency on `engineering-paved-path` ^1.0.0.

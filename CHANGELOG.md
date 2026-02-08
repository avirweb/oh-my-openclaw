# Changelog

All notable changes to this project will be documented in this file.

## [1.1.0] - 2026-02-08

### Added
- Auto-rescue extension for automatic session recovery and checkpoint management
- Background monitoring service with configurable intervals
- Checkpoint persistence every 30s with atomic writes
- Failure detection (crash/hang) and manual trigger support via `/rescue` commands
- Recovery execution with context injection for seamless session continuation
- Escalation after 3 failed attempts with configurable notification channels
- CLI commands: `rescue status`, `rescue trigger`, `rescue list`
- Gateway RPC methods for external integration and monitoring
- Agent tool for session management (`rescue.enable()`, `rescue.checkpoint()`, `rescue.status()`)
- Recovery skill for agent behavior and graceful recovery handling
- Resource limits and disk quota enforcement (100MB max)
- Comprehensive test suite with vitest

### Changed
- Version bump to 1.1.0 marking stable release
- Updated README with auto-rescue documentation

## [0.1.0] - 2026-02-07

- Initial standalone extraction from OpenClaw extension work.
- Added packed agent modes: Planner, Oracle, Librarian, Explore.
- Added packed agent modes: Hephaestus, Prometheus, Sisyphus, Atlas.
- Added keyword steering detector and `/steer` command with upstream-compatible search/analyze/ultrawork terms plus thesaurus-expanded synonyms.
- Added model-driven local `/research` command using configured OpenClaw model.
- Added agentic installer script and version bump scripts.
- Added explicit attribution to YeonGyu Kim (@code-yeongyu) as the original inventor of oh-my-opencode orchestration patterns.
- Licensed this standalone repository under MIT.

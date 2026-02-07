# Oh My OpenClaw - Advanced Agents

Standalone OpenClaw plugin that adds specialized agent modes and deep local research commands.

## Packed Agents

- Planner - task decomposition and execution planning
- Oracle - architecture and technical reasoning
- Librarian - documentation and implementation research
- Explore - codebase mapping and pattern discovery

## Commands

- `/research <topic>` - model-driven iterative local research using your configured `openclaw.json` model
- `/oracle <question>` - oracle mode scaffold
- `/librarian <question>` - librarian mode scaffold
- `/explore <question>` - explore mode scaffold

## Install (Agentic - Recommended For Humans)

Ask your AI agent to run this exact installer:

```bash
bash ~/oh-my-openclaw/scripts/install-agentic.sh
```

This installer is non-interactive and idempotent for agent workflows.

## Manual Install (Fallback)

```bash
openclaw plugins install --link ~/oh-my-openclaw
openclaw plugins enable advanced-agents
openclaw plugins doctor
```

## Versioning

- Semantic version is stored in `package.json`
- Release notes live in `CHANGELOG.md`
- Version bump helpers:

```bash
npm run version:patch
npm run version:minor
npm run version:major
npm run release:version -- patch
```

After bumping, update `CHANGELOG.md` in the same commit.

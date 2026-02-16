# CLAUDE.md

## Project Overview

Claude Code is Anthropic's agentic coding tool that lives in your terminal, IDE, or GitHub. This repository contains the plugin ecosystem, GitHub automation scripts, configuration examples, and documentation for Claude Code.

## Repository Structure

- `plugins/` — Official Claude Code plugins (commands, agents, skills, hooks)
- `scripts/` — GitHub automation scripts (TypeScript/Bash) for issue lifecycle, triage, and deduplication
- `examples/settings/` — Example Claude Code settings (lax, strict, bash-sandbox)
- `.github/workflows/` — CI/CD workflows for issue triage, deduplication, lifecycle management
- `.devcontainer/` — Development container configuration

## Development

**Runtime:** Node.js 18+

**Package manager:** npm

**No traditional build step** — this is a plugin and automation repository. Plugins are self-contained and don't require compilation.

### Plugin Validation

```bash
# Validate hook schema
bash plugins/plugin-dev/skills/hook-development/scripts/validate-hook-schema.sh <hook-file>

# Test hooks
bash plugins/plugin-dev/skills/hook-development/scripts/test-hook.sh <hook-script>

# Validate agent definitions
bash plugins/plugin-dev/skills/agent-development/scripts/validate-agent.sh <agent-config>

# Lint hooks
bash plugins/plugin-dev/skills/hook-development/scripts/hook-linter.sh <hook-script>
```

## Code Style

- **Indentation:** 2 spaces
- **Line endings:** LF (Unix)
- **Formatter:** Prettier (format on save)
- **Linter:** ESLint (auto-fix on save)
- **Shell scripts:** Use `#!/usr/bin/env bash` or `#!/bin/bash` with `set -euo pipefail`

## Plugin Architecture

Each plugin follows a standard structure with a `.claude-plugin/plugin.json` manifest. Plugins can contain:

- **Commands** — Slash commands defined in `.md` files with YAML frontmatter (`allowed-tools`, `description`)
- **Agents** — Autonomous agents with YAML frontmatter defining capabilities
- **Skills** — Contextual guidance triggered by keywords, supporting progressive disclosure
- **Hooks** — Event-driven scripts responding to lifecycle events (SessionStart, PreToolUse, PostToolUse, Stop, etc.)
- **MCP Servers** — External tool integration via Model Context Protocol

Hook exit codes: `0` = continue, `2` = deny the action.

## GitHub Automation

Workflows use `anthropics/claude-code-action@v1` with Claude Sonnet 4.5. Automation includes:

- Issue triage and labeling
- Duplicate detection and auto-closing
- Lifecycle label management with configurable timeouts
- Daily sweep for stale issues

## Reporting Issues

- Use `/bug` in Claude Code to report issues
- File issues at: https://github.com/anthropics/claude-code/issues
- Security vulnerabilities: Report via HackerOne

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

---

# 德湃任务中心 V2 技术约束

## 技术栈

- Next.js 14 (App Router)，前后端一体
- SQLite (better-sqlite3)，零配置
- JWT (jose)，邀请码登录，httpOnly cookie
- 纯CSS内联style对象，不用Tailwind
- standalone output 部署

## UI规范

- 主色#1B3A5C，背景#F4F2ED，卡片白色
- 字体：-apple-system, 'PingFang SC', 'Noto Sans SC'
- 中文界面，代码注释用中文
- 手机端优先

## 权限金字塔

- **CEO(alex)**: 全部权限
- **Admin(tina)**: 看全部，催办，导出，不能删除
- **Head(anzhou)**: 看自己+部门下属
- **Staff**: 只看自己的，只改状态/评论/上传

## 分阶段开发计划

### 第1轮 — 项目初始化 + lib层

1. 创建 package.json 并安装依赖
2. 创建 next.config.js（standalone output）
3. 创建 .env.example 和 .env.local
4. 实现 lib/db.js — 完整schema + 索引
5. 实现 lib/auth.js — JWT签发验证
6. 实现 lib/permissions.js — 四级权限
7. 实现 lib/notify.js — 通知发送

### 第2轮 — Seed脚本

创建 scripts/seed.js，包含：
- 16个用户
- 4个阶段
- 40个任务
- 3个模板

运行后打印邀请码清单。

### 第3轮 — API层

实现所有 API route：
- auth（登录/登出）
- tasks CRUD
- comments
- attachments
- notifications
- export
- templates
- sync

### 第4轮 — 前端页面

实现登录页和主看板页（含总览/我的/全部/人员4个Tab），包含：
- 任务卡片、状态切换
- 评论、子任务、依赖
- 附件、通知、催办

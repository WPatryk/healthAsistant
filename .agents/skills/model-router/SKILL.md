---
name: model-router
description: Dispatches tasks across Antigravity (Claude Sonnet/Opus/Flash/GPT-OSS), Claude Personal, and OpenAI Codex according to quota limits and cross-family review rules.
---

# Multi-Model Router & Dispatcher

This skill enables agents and orchestrators within the repository to delegate work to the optimal model family, enforce cross-family code reviews, track quota cooldowns, and execute dual-audit investigations when requested.

## 1. Quick Start

Invoke the dispatcher from PowerShell:

```powershell
# Standard implementation task
pwsh scripts/ai/dispatch.ps1 -Role implement -Access write -PromptFile .planning/task-prompt.md -Cwd (Get-Location).Path

# Code review gate (read-only)
pwsh scripts/ai/dispatch.ps1 -Role review -PromptFile .planning/diff-review-prompt.md

# Dual-audit on tricky bug or critical audit
pwsh scripts/ai/dispatch.ps1 -Role debug -PromptFile .planning/bug-repro.md -DualAudit

# Architecture decision (reserves weekly-capped Argon if available)
pwsh scripts/ai/dispatch.ps1 -Role architect -Reserve -PromptFile .planning/arch-rfc.md
```

## 2. Core Routing Matrix

| Role | Preferred Model Order | Reviewer |
| :--- | :--- | :--- |
| `implement` | `agy:claude-sonnet-5-5-medium` &rarr; `codex:gpt-6.1-sol:medium` &rarr; `claude-personal:sonnet` &rarr; `agy:gemini-3.8-flash-high` | Codex `gpt-6.1-sol` (if Claude implemented) |
| `plan` | `agy:claude-opus-5-5-medium` &rarr; `codex:gpt-6.1-sol:medium` &rarr; `agy:gemini-3.8-flash-high` | Codex or Opus |
| `architect` | `agy:gemini-4-argon-high!reserve` &rarr; `agy:claude-opus-5-5-high` &rarr; `codex:gpt-6.1-sol:high` | Cross-family critique |
| `refactor` | `agy:claude-sonnet-5-5-high` &rarr; `codex:gpt-6.1-sol:high` &rarr; `claude-personal:sonnet` | Codex `gpt-6.1-sol` |
| `review` | `codex:gpt-6.1-sol:medium` &rarr; `agy:gemini-4-argon-high!reserve` &rarr; `agy:gemini-3.8-flash-high` | *Gatekeeper* |
| `review-of-gpt` | `agy:claude-opus-5-5-medium` &rarr; `claude-personal:opus` &rarr; `agy:gemini-3.8-flash-high` | *Gatekeeper* |
| `debug` | `codex:gpt-6.1-sol:high` &rarr; `agy:claude-opus-5-5-high` &rarr; `agy:gemini-4-argon-high!reserve` | Supports `-DualAudit` |
| `fast` | `agy:gemini-3.8-flash-medium` &rarr; `agy:gpt-oss-120b-medium` | None needed |

## 3. Principles & Invariants

1. **Cross-Family Independent Review**:
   - If an Anthropic model (Claude Sonnet/Opus via Antigravity or Personal) authored the code, OpenAI Codex (`gpt-6.1-sol`) MUST review it.
   - If OpenAI authored the code, Claude Opus MUST review it.
2. **Quota Cooldown Tracking**:
   - Cooldowns are maintained in `.planning/quota-ledger.json` (gitignored).
   - If a provider reports `429` or `rate limit`, it is marked in cooldown for 1 hour (or until next reset for weekly caps) and the dispatcher automatically routes to the next available tier.
3. **Dual Audit**:
   - Activated ONLY with explicit `-DualAudit` flag.
   - Dispatches to two distinct model families simultaneously and unifies their findings.

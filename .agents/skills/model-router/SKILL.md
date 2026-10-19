---
name: model-router
description: Dispatches tasks across Antigravity (Claude Sonnet/Opus/Flash/GPT-OSS), Claude Personal, and OpenAI Codex according to quota limits and cross-family review rules.
---

# Model Router & Quota Arbitrage

This skill provides multi-model orchestration, automatic rate-limit cooldown ledgering, and cross-family peer reviews across your subscription and tool ecosystems.

## 1. Quick Start

```powershell
# Implement a feature or task (Claude Personal -> Codex -> Antigravity Claude -> Gemini Flash)
pwsh scripts/ai/dispatch.ps1 -Role implement -PromptFile .planning/task-brief.md -Access write

# Peer review code authored by Claude (routes to Codex GPT-6.1)
pwsh scripts/ai/dispatch.ps1 -Role review -PromptFile .planning/diff-to-review.diff

# Dual-audit on tricky bug or critical audit
pwsh scripts/ai/dispatch.ps1 -Role debug -PromptFile .planning/bug-repro.md -DualAudit

# Architecture decision (reserves weekly-capped Argon if available)
pwsh scripts/ai/dispatch.ps1 -Role architect -Reserve -PromptFile .planning/arch-rfc.md
```

## 2. Priority Hierarchy

Tasks follow a strict 3-tier precedence:
1. **Tier 1 — Direct Subscription Models**: Direct personal accounts (`claude-personal`, `codex`) with flat-rate or rolling 5-hour quota windows that are already paid for.
2. **Tier 2 — Antigravity Anthropic Models**: Antigravity Claude (`agy:claude-sonnet-5-5`, `agy:claude-opus-5-5`) workspace models, conserved as reliable secondary horsepower.
3. **Tier 3 — Gemini Family & OSS**: Google Gemini (`agy:gemini-3.8-flash`, `agy:gemini-4-argon!reserve`) and open-weights models (`agy:gpt-oss-120b`) acting as high-speed execution or resilient safety nets.

## 3. Core Routing Matrix

| Role | Preferred Model Order | Reviewer |
| :--- | :--- | :--- |\
| `implement` | `claude-personal:sonnet` &rarr; `codex:gpt-6.1-sol:medium` &rarr; `agy:claude-sonnet-5-5-medium` &rarr; `agy:gemini-3.8-flash-high` | Codex `gpt-6.1-sol` (if Claude implemented) |\
| `plan` | `claude-personal:opus` &rarr; `codex:gpt-6.1-sol:medium` &rarr; `agy:claude-opus-5-5-medium` &rarr; `agy:gemini-3.8-flash-high` | Codex or Opus |\
| `architect` | `codex:gpt-6.1-sol:high` &rarr; `claude-personal:opus` &rarr; `agy:claude-opus-5-5-high` &rarr; `agy:gemini-4-argon-high!reserve` &rarr; `agy:gemini-3.8-flash-high` | Cross-family critique |\
| `refactor` | `claude-personal:sonnet` &rarr; `codex:gpt-6.1-sol:high` &rarr; `agy:claude-sonnet-5-5-high` &rarr; `agy:gemini-3.8-flash-high` | Codex `gpt-6.1-sol` |\
| `review` | `codex:gpt-6.1-sol:medium` &rarr; `agy:gemini-4-argon-high!reserve` &rarr; `agy:gemini-3.8-flash-high` | *Gatekeeper* |\
| `review-of-gpt` | `claude-personal:opus` &rarr; `agy:claude-opus-5-5-medium` &rarr; `agy:gemini-3.8-flash-high` | *Gatekeeper* |\
| `debug` | `codex:gpt-6.1-sol:high` &rarr; `claude-personal:opus` &rarr; `agy:claude-opus-5-5-high` &rarr; `agy:gemini-4-argon-high!reserve` &rarr; `agy:gemini-3.8-flash-high` | Supports `-DualAudit` |\
| `fast` | `agy:gemini-3.8-flash-medium` &rarr; `agy:gpt-oss-120b-medium` | None needed |\

## 4. Principles & Invariants

1. **Cross-Family Independent Review**:
   - If an Anthropic model (Claude Sonnet/Opus via Personal or Antigravity) authored the code, OpenAI Codex (`gpt-6.1-sol`) MUST review it.
   - If OpenAI authored the code, Claude Opus MUST review it.
2. **Quota Cooldown Tracking**:
   - Cooldowns are maintained in `.planning/quota-ledger.json` (gitignored).
   - If a provider reports `429` or `rate limit`, it is marked in cooldown for 1 hour (or until next reset for weekly caps) and the dispatcher automatically routes to the next available tier.
3. **Dual Audit**:
   - Activated ONLY with explicit `-DualAudit` flag.
   - Dispatches to two distinct model families simultaneously and unifies their findings.

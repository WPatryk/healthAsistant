---
name: model-router
description: Dispatches tasks across Antigravity (Claude Sonnet/Opus/Flash/GPT-OSS), Claude Personal, and OpenAI Codex according to quota limits and cross-family review rules.
---

# Model Router & Quota Arbitrage

This skill routes a prompt to a local model CLI by role, falls back when a provider reports a usage limit, records cooldowns, and enforces cross-family review.

## 1. Quick Start

```powershell
# Implement a feature or task (Claude Personal -> Codex -> Antigravity Claude -> Gemini Flash)
pwsh scripts/ai/dispatch.ps1 -Role implement -PromptFile .planning/task-brief.md -Access write

# Review Claude-authored work (routes to Codex GPT-6.1, never to a Claude model)
pwsh scripts/ai/dispatch.ps1 -Role review -AuthorFamily anthropic -PromptFile .planning/diff-to-review.diff

# Review GPT-authored work (routes to Claude Opus)
pwsh scripts/ai/dispatch.ps1 -Role review-of-gpt -AuthorFamily openai -PromptFile .planning/diff-to-review.diff

# Dual audit on a tricky bug: two read-only audits from two families other than the author's, run one after the other
pwsh scripts/ai/dispatch.ps1 -Role debug -AuthorFamily anthropic -PromptFile .planning/bug-repro.md -DualAudit

# Architecture decision (allows the weekly-capped Argon reserve route)
pwsh scripts/ai/dispatch.ps1 -Role architect -Reserve -PromptFile .planning/arch-rfc.md

# Inline prompt, and print the resolved commands without running anything
pwsh scripts/ai/dispatch.ps1 -Role fast -Prompt "Summarise docs/README.md" -DryRun
```

Parameters: `-Prompt` or `-PromptFile` (one of them); `-WorkDir` (default repository root; used as the working directory and as `--add-dir`/`--cd` for every CLI); `-Access read|write` (default `read`); `-AuthorFamily anthropic|openai|google` (required for `review`, `review-of-gpt` and `-DualAudit`); `-LedgerPath` (default `.planning/quota-ledger.json`); `-ForceRoute`, `-Reserve`, `-DualAudit`, `-DryRun`, `-SimulateLimit`.

Output: one JSON object on stdout matching [`scripts/ai/result.schema.json`](../../../scripts/ai/result.schema.json) (`status`, `results`, and every `attempts` entry with its outcome). Progress goes to stderr. Exit codes: `0` ok, `1` invalid arguments, `2` all routes exhausted, cooling down or rejected, `3` write task stopped after a non-limit failure or changed/uncheckable files, `4` dual audit finished with fewer than two successful audits.

## 2. Priority Hierarchy

Tasks follow a strict 3-tier precedence:

1. **Tier 1 — Direct Subscription Models**: Direct personal accounts (`claude-personal`, `codex`) with flat-rate or rolling 5-hour quota windows that are already paid for.
2. **Tier 2 — Antigravity Anthropic Models**: Antigravity Claude (`agy:claude-sonnet-5-5`, `agy:claude-opus-5-5`) workspace models, conserved as reliable secondary horsepower.
3. **Tier 3 — Gemini Family & OSS**: Google Gemini (`agy:gemini-3.8-flash`, `agy:gemini-4-argon!reserve`) and open-weights models (`agy:gpt-oss-120b`) used when the higher tiers are cooling down.

## 3. Core Routing Matrix

Source of truth: [`scripts/ai/routes.json`](../../../scripts/ai/routes.json). Route format is `provider:model[:effort]`; effort defaults to `medium`, and Antigravity models carry effort in the model name.

| Role            | Preferred Model Order                                                                                                                                                     | Reviewer                                                           |
| :-------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------- |
| `implement`     | `claude-personal:sonnet:medium` &rarr; `codex:gpt-6.1-sol:medium` &rarr; `agy:claude-sonnet-5-5-medium` &rarr; `agy:gemini-3.8-flash-high`                                | `review` if Claude implemented, `review-of-gpt` if GPT implemented |
| `plan`          | `claude-personal:opus:medium` &rarr; `codex:gpt-6.1-sol:medium` &rarr; `agy:claude-opus-5-5-medium` &rarr; `agy:gemini-3.8-flash-high`                                    | Other family                                                       |
| `architect`     | `codex:gpt-6.1-sol:high` &rarr; `claude-personal:opus:high` &rarr; `agy:claude-opus-5-5-high` &rarr; `agy:gemini-4-argon-high!reserve` &rarr; `agy:gemini-3.8-flash-high` | Other family                                                       |
| `refactor`      | `claude-personal:sonnet:high` &rarr; `codex:gpt-6.1-sol:high` &rarr; `agy:claude-sonnet-5-5-high` &rarr; `agy:gemini-3.8-flash-high`                                      | Other family                                                       |
| `review`        | `codex:gpt-6.1-sol:medium` &rarr; `agy:gemini-4-argon-high!reserve` &rarr; `agy:gemini-3.8-flash-high`                                                                    | _Gatekeeper_                                                       |
| `review-of-gpt` | `claude-personal:opus:medium` &rarr; `agy:claude-opus-5-5-medium` &rarr; `agy:gemini-3.8-flash-high`                                                                      | _Gatekeeper_                                                       |
| `debug`         | `codex:gpt-6.1-sol:high` &rarr; `claude-personal:opus:high` &rarr; `agy:claude-opus-5-5-high` &rarr; `agy:gemini-4-argon-high!reserve` &rarr; `agy:gemini-3.8-flash-high` | Supports `-DualAudit`                                              |
| `fast`          | `agy:gemini-3.8-flash-medium` &rarr; `agy:gpt-oss-120b-medium`                                                                                                            | None needed                                                        |
| `filler`        | `agy:gpt-oss-120b-medium` &rarr; `agy:gemini-3.8-flash-low`                                                                                                               | None needed                                                        |

Model families: Claude models are `anthropic`; Codex and GPT-OSS are `openai`; Gemini models are `google`.

## 4. Principles & Invariants

1. **Cross-Family Independent Review**:
   - A family never reviews its own work. Pass `-AuthorFamily`; the dispatcher drops every route of that family, including `-ForceRoute`.
   - Claude-authored code is reviewed by Codex (`gpt-6.1-sol`); GPT-authored code is reviewed by Claude Opus; Gemini-authored code is reviewed by GPT or Claude.
   - Review roles and dual audits always run read-only; `-Access write` is rejected.
2. **Access Modes** (no permission-bypass flags in either mode):
   - Read: Claude `--permission-mode plan`, Codex `--sandbox read-only --config approval_policy=never`, Antigravity `--mode plan --sandbox`.
   - Write: Claude `--permission-mode acceptEdits`, Codex `--sandbox workspace-write --config approval_policy=never`, Antigravity `--mode accept-edits`.
   - Claude also runs with `--permission-prompts none`, so any action that would need approval is denied.
3. **Quota Cooldown Tracking**:
   - Cooldowns are kept in `.planning/quota-ledger.json` (gitignored), or the file given by `-LedgerPath`. Relative paths, including bare `ledger.json`, resolve against the caller's current directory before the worker changes directories.
   - A run counts as a usage limit only when it failed (non-zero exit or empty output) and its error output matches that provider's limit messages. That pool cools down for 1 hour (Argon: 3 days) and the next route is tried.
   - Write fallback requires a genuine usage-limit failure and matching before/after SHA-256 file bytes and directory entries throughout `-WorkDir`, including ignored files and dependencies. Only the root `.git` metadata and the exact quota ledger are excluded. Reparse points, unreadable files, non-limit failures and changed files stop with exit `3`. This checks persisted workspace effects, not external side effects, transient writes, file permissions or Git metadata; inspect those separately before retrying tasks that can affect them.
   - Antigravity takes the prompt on the command line; prompts over 24,000 characters are rejected for Antigravity routes instead of being truncated.
4. **Dual Audit**:
   - Activated ONLY with explicit `-DualAudit` flag.
   - Picks the first two families in the role's route order that differ from `-AuthorFamily`, respects `!reserve` unless `-Reserve` is passed, and runs the two audits one after the other (not in parallel). Each audit falls back within its family.
   - Exits `4` unless both audits succeed; the JSON lists every failed attempt.

## 5. Inside T3 Code

- Prefer T3 `delegate_task` for providers T3 exposes (Claude personal, Codex, Antigravity Gemini). The child thread keeps its checkout and can be resumed.
- Use `scripts/ai/dispatch.ps1` for Antigravity Claude or GPT-OSS models (T3 cannot list them), or when working outside T3.
- The cross-family rule applies either way: record every contributing family and pick a reviewer from an uninvolved family. For mixed Anthropic/OpenAI changes, use Google (for example, `-Role review -AuthorFamily openai -ForceRoute agy:gemini-3.8-flash-high`) and check the full contributor ledger; the single `-AuthorFamily` option alone cannot exclude multiple families.

## 6. Verified local capabilities — 2026-10-19 repair, review pending

Prefer T3 delegation for full implementation workers. A successful text response is not proof that a CLI can edit files and run checks.

- Codex `gpt-6.1-sol` with `workspace-write` and `approval_policy=never`: isolated file edit and `git rev-parse HEAD` verified through the dispatcher. Read mode refused edits after adding the explicit approval policy; an earlier failed read-only probe is preserved in the evidence.
- Claude personal native `sonnet`: read-mode workspace preservation and multiline stdin verified in prior repair runs. The default write route currently hits the personal session quota, so Claude editing and shell capability remain unverified. Its captured session-limit response now records a cooldown and permits unchanged-workspace fallback to Codex.
- Antigravity Gemini: read-mode workspace preservation and multiline prompt argument verified. Write mode created the requested file, then denied the shell command in headless mode. The dispatcher stopped with exit `3`, without another writer or a false cooldown. Use T3 for workers requiring shell commands; permission bypasses are not part of this route.
- Invalid models on all three providers and a forced same-family reviewer were rejected without false cooldowns in isolated real calls. This does not verify every model or live dual audits.

Raw commands, fixtures, outputs, snapshot hashes and remaining proof limits: [round-3 handoff](../../../.planning/multi-model-router/round3handoff.md). These subscription CLI checks used temporary repositories, no health data or live remote writes.

# Hybrid Implementation Plan

**Date**: January 26, 2026
**Duration**: 6 weeks (3 iterations x 2 weeks)
**Approach**: Foundation + Nutrition + UX Progressive Enhancement

## NI-03 training comparison — 2026-10-22 (pending PR/merge; not merged)

The user approved NI-03 on 2026-10-22 and confirmed O1, O5, report persistence and G1. NI-03 was implemented on `feature/ni-03-training-comparison` (base `origin/dev` `398709b`, the PR #48 merge) and is pending checks, independent review and publication as a pull request to `dev`; it is not merged and is not counted as done. It delivers task 2.3 as `compareTraining` and `saveTrainingWeekReport` in `src/analysis/` and `npm run nutrition:analyze -- --week <ref> --training [--no-save]`: planned sessions and minutes from the nutritionist plan against recorded activities, with unknown values kept unknown, and no energy, BMR, fueling-score or advice output (ADR 0005). It adds the training parts of 2.4 (tests) and 2.5 (command and report), which stay partial until merge. The Day 2.3 task text below is kept as originally written (including its energy-balance and recommendation items, which ADR 0003 and ADR 0005 replaced). Current status is in [TASK_TRACKER.md](TASK_TRACKER.md).

## NI-02 weekly nutrition analysis and saved report — 2026-10-22

The user approved NI-02 on 2026-10-22 (after NI-01 [PR #45](https://github.com/WPatryk/healthAsistant/pull/45) and the status followup [PR #46](https://github.com/WPatryk/healthAsistant/pull/46) merged). NI-02 (weekly analysis and saved report) was implemented on `feature/ni-02-weekly-nutrition-analysis` (base `origin/dev` `e7f2257`) with its checks and synthetic real runs recorded. Independent review was CLEAR in round 5 (implementing commit `97f3c6a`; rounds 1–3 were NOT CLEAR and repaired), and **[PR #47](https://github.com/WPatryk/healthAsistant/pull/47) merged into `dev` on 2026-10-22 (merge commit `10258ed`)**. It delivers task 2.2 as `analyzeWeek` and `saveWeekReport` in `src/analysis/`, `render(…, 'markdown')`, `writeFileAtomic`, the strict week-reference resolver and `npm run nutrition:analyze -- --week <ref> [--no-save]` (saved report `reports/nutrition/<monday>_nutrition-week-report.md`), and removes the unused `DailyNutritionAnalysisSchema`, `WeeklyNutritionAnalysisSchema` and `NutritionVarianceSchema`. It also adds the weekly parts of 2.4 (tests) and 2.5 (command and report). 2.4 and 2.5 stay partial until NI-03. Task 2.2 is complete. NI-03 is approved (2026-10-22), with O1, O5 and G1 confirmed; implementation is pending PR/merge. NI-04 to NI-06 remain unapproved and not started. The Day 2.2 and 2.5 task text below is kept as originally written (including its `<date>_nutrition-report.md` template and daily example, which the accepted decisions replaced with the weekly report). Current status is in [TASK_TRACKER.md](TASK_TRACKER.md).

## NI-01 daily nutrition analysis — 2026-10-22

The design documentation (PR #44) merged into `dev` on 2026-10-22 and the user approved NI-01. It was implemented and verified (tests and real runs), its independent review was CLEAR (Codex gpt-6.1-sol), and **[PR #45](https://github.com/WPatryk/healthAsistant/pull/45) merged into `dev` on 2026-10-22 (merge commit `8d95bc5`)**. It delivers task 2.1 as `analyzeDay` in `src/analysis/` and `npm run nutrition:analyze -- --date YYYY-MM-DD`, plus the daily parts of 2.4 (tests) and 2.5 (command). 2.4 and 2.5 stay partial until NI-02 and NI-03. The Day 2.1 and 2.5 task text below is kept as originally written; the accepted decisions listed under the next-batch design package apply (no score, targets from plan files, `--date` prints only). Current status is in [TASK_TRACKER.md](TASK_TRACKER.md).

## Documentation publication and implementation kickoff — 2026-10-21

The user authorized committing and pushing the design/preparation documentation and creating the [roadmap kickoff prompt](next-batch-design/ROADMAP-KICKOFF-PROMPT.md). Publication requires validation and fresh independent review before commit; results accompany the PR. No product task had started at that point (2026-10-21). After the docs PR merges into `dev`, explicitly invoke the kickoff in a new implementation conversation to start NI-01. Each later group keeps its approval, decision and merged-dependency gates. Fitatu stays on CSV; the user deferred the optional email.

## Next-batch design package — 2026-10-21

The design session has run. The user confirmed decisions D1–D30, recorded in the [design package](next-batch-design/README.md) alongside the [contracts](next-batch-design/CONTRACTS.md), the [Nutrition Insights queue NI-01–NI-06](next-batch-design/IMPLEMENTATION-QUEUE.md), `GLOSSARY.md` and `docs/adr/0001`–`0005`. Independent review is **CLEAR** (round 4, 2026-10-21), and the [NI-01 prompt](next-batch-design/FIRST-IMPLEMENTATION-PROMPT.md) stays **inactive** until the user approves execution. Manual meal logs are no longer read (D31). Research track R1 on Fitatu integration closed on 2026-10-21: the CSV export stays and there is no automated access (D34–D36).

The task definitions below are kept as originally written. Where they conflict with an accepted decision, the decision applies:

- **2.1–2.2:** no 0–100 score and no generated recommendations. Results use per-nutrient status within a ±10% tolerance, plus factual observations (ADR 0003).
- **Targets:** taken from the nutritionist weekly plan files rather than the "user profile" (ADR 0001).
- **2.3:** shows planned against recorded training, with no energy, BMR or fueling-score estimates (ADR 0005). Shown with `nutrition:analyze --week <ref> --training` (NI-03, awaiting merge).
- **2.5:** `--date` prints to the terminal only. The saved report is weekly, at `reports/nutrition/<monday>_nutrition-week-report.md` (`--week`, NI-02; `--no-save` prints only).
- **2.6:** menu items as listed in decision D18.
- **3.4:** deferred, because the dashboard ships read-only first (ADR 0004).

No product task was implemented by that 2026-10-21 update.

## Current position and next action — 2026-10-20

All 18 architecture-repair groups / 25 tickets are merged. Product iteration 1 is complete in the task tracker; iterations 2 and 3 each retain ten unfinished product tasks. The next action is a separate architecture/domain/interaction design session, then daily nutrition analysis. Use the [current roadmap and queue](NEXT-BATCH-ROADMAP.md) and the prepared [architecture and design prompt](NEXT-BATCH-ARCHITECTURE-PROMPT.md). The prompt is prepared; no design decisions or new implementations are approved by this update.

The current dev revision `a12f9348d7f0ce3947b04c7f825b7faa1e9445c6` contains merged master `bd74c5edd11b6d08125749e80f7a0007d9e795c0`. Older pending-merge/branch warnings and unchecked iteration-1 plan checklists below are historical; use the current roadmap/task tracker for delivery state. Evidence/review closure remains separate from shipped implementation. Preserve the original task definitions and dated history; the January six-week schedule is not a refreshed forecast.

---

## Training phase confirmation and role alignment — 2026-10-19

Local ticket 21 / Group 18 is implemented and locally verified on `t3/88e377da`, based on integrated `26ca744` (PR #41 / Group 17).
In `agents/context/current-phase.md` (Ticket 21), the confirmed athlete training phase is established as the authoritative single source of truth: 6-week post-season detraining without start date, effective resume date `2026-11-09` (concluding detraining and commencing the goal period), goal endpoint Full Ironman on `2027-07-11`, with other races in TrainingPeaks unspecified (imported from coach plan as scheduled), and ACL status fully cleared with no restrictions (left knee 2+ years post second reconstruction). Historical 2025/2026 baseline records are preserved under a dated section.
In `agents/context/shared-context.md`, competing present-tense "Phase: In-Season / Competition Phase" declarations (lines 9–15) were eliminated in favor of an explicit pointer designating `current-phase.md` as the sole authority for active phase, dates, and season priorities, with an inter-agent decision note logged for 2026-10-19.
In `agents/context/profile.md`, goals and target event references were aligned to cite `current-phase.md` as authoritative.
Planning agent roles and workflows (`agents/roles/nutritionist.md`, `agents/roles/training-analyst.md`, `agents/roles/triathlon-coach.md`, `agents/roles/strength-coach.md`, and `agents/workflows/plan-week.md`) were audited and updated to consistently cite `current-phase.md` as the authoritative single source of truth for phase, timeline, and volume priorities without competing phase assumptions.

Real-run child subprocess verification (`verify-phase-consistency.ts`) executed 17 positive consistency checks passing cleanly (exit code 0), and an automated failure-injection negative test proved that competing active phase assertions in `shared-context.md` are immediately rejected with exit code 1. Exactly 0 edits were made to `src/` or `package.json`. Full source and test type checking (`npm run type-check`) and focused Prettier formatting pass with 0 issues. Fresh independent review, normal-hook full-suite verification, commit, publication, and merge remain with the coordinator. Phase F is pending; no product milestone is marked complete.

## Documentation and planning guidance alignment — 2026-10-19

Local tickets 23, 24, and 25 / Group 17 are implemented and locally verified on `t3/0d91cf1b`, based on integrated `661705d` (PR #40 / Group 16).
In `README.md` (Ticket 23), the TrainingPeaks sync documentation is corrected: the unsupported `--auto-update` flag example on `npm run tp:import-and-sync` is replaced with the supported sequential workflow (`npm run scrape -- <week_start_date>` followed by `npm run intervals:sync -- --date <week_start_date> --auto-update` or `-y`), explicitly clarifying that `npm run tp:import-and-sync` executes the combined scrape-and-sync flow with interactive conflict resolution prompts.
In `docs/README.md` (Ticket 24), weekly nutrition file naming was audited against `src/nutrition/nutrition-repository.ts:51`, confirming that `data/nutrition/logs/YYYY-MM-DD_nutrition.json` (where the date is the Monday of each week) is already accurately documented without cosmetic diffs.
In `docs/planning/PROJECT_PLAN.md` and `docs/planning/PROJECT_ROADMAP.md` (Ticket 25), prominent superseded notices were added directing developers to authoritative planning artifacts (`docs/planning/HYBRID_IMPLEMENTATION_PLAN.md` and `docs/planning/TASK_TRACKER.md`), while preserving historical planning content and keeping Section 6 (Future Priorities backlog) intact.

Real-run child subprocess verification confirms CLI argument parsing rejection of unsupported options (`--auto-update` on `tp:import-and-sync`, `--bad-flag` on `intervals:sync`), acceptance of supported options, synthetic Fitatu CSV import matching `<week_start>_nutrition.json`, and all relative Markdown links resolving on disk. Type checking (`npm run type-check`) and Prettier formatting pass with 0 issues. Fresh independent review, normal-hook full-suite verification, commit, publication, and merge remain with the coordinator. Phase F is pending; no product milestone is marked complete.

## Workflow prompt and provenance maintenance — 2026-10-19

Local tickets 20 and 22 / Group 16 are implemented and locally verified on `t3/231fb5af`, based on integrated `66132bcd36ec54e66e5ccb2baf688ea3e351407e` (origin/master).
Executable prompt instructions in `agents/tools/import-trainer-plan.md` and `agents/roles/training-analyst.md` (Ticket 20) now execute from the repository root, removing machine-specific hardcoded paths (`/home/user/healthAsistant`) and dead script paths (`scripts/scrapers/pages/` -> `src/scrapers/pages/`). Scraper execution is updated to `npm run scrape -- <week_start_date>`. The training analyst prompt documents that `src/intervals/save-ai-insights.ts` exports helper functions rather than a CLI and provides a temporary root runner script pattern (`save-insights.local.ts`) for persisting structured analysis JSON and weekly markdown reports. Adapters `.claude/commands/tools/import-trainer-plan.md` and `.claude/commands/agents/training-analyst.md` forward cleanly to these neutral targets.

In `agents/tools/import-trainer-plan.md`, `agents/roles/nutritionist.md`, and `agents/tools/log-meal.md` (Ticket 22), shipped coach sync workflows (`npm run intervals:sync` and `npm run tp:import-and-sync`) and bulk food import (`npm run fitatu:import`) are documented with their full CLI options. Data provenance rules explicitly distinguish bulk imported weekly intake (`data/nutrition/logs/<week_start>_nutrition.json`, `WeeklyNutrition` schema) from manual monthly meal entries (`data/nutrition/logs/YYYY-MM.json`), establishing distinct analytical roles without inventing merged formats or double-counting, while maintaining human coach plan priority.

Real-run offline verifications confirm successful Fitatu CSV import and date-mismatch rejection, `save-insights.local.ts` persistence and missing-arg failure handling, and safe offline `--skip-scrape --dry-run` checks. Full source and test type checking (`npm run type-check`), focused Prettier formatting, and 133 unit tests pass. Fresh independent review, normal-hook full-suite verification, commit, publication, and merge remain with the coordinator. Phase F is pending; no product milestone is marked complete.

## Test-contract quality gate — 2026-10-19

Local ticket 19 / Group15 is implemented and locally verified on `t3/group15-ticket19-test-checklist`, based on integrated `a792310e4d5a537e9f8531f3c126d51cb3e36dcf` (including Group14 PR #38). The normal `npm run type-check` now runs source-only and test-inclusive checks; the latter reuses strict `tsconfig.eslint.json` with no emission and includes every source/test TypeScript file. All 77 baseline diagnostics are repaired across nine test files without production edits, relaxed checks or excluded tests. Existing report mocks and assertions remain; expected report text uses valid contract values captured from actual output.

Both type checks, focused lint/format and 327 affected tests pass, including all 72 report tests. Actual normal-command runs reject an invalid fixture and a missing import, then pass after exact restoration. Production build configuration/output and all existing hook steps are preserved. See [Group15 evidence](../../.planning/feature-hybrid-iteration-1/group-15/SUMMARY.md), [real tool runs](../../.planning/feature-hybrid-iteration-1/group-15/group15real-run.md) and [developer commands](../../README.md#for-developers).

This current note resolves the test-fixture caveats in earlier dated maintenance records below; those records retain their historical counts and status. Fresh uninvolved-family review, normal-hook full-suite verification, commit, publication and merge remain with the coordinator. Phase F is pending; no product milestone is marked complete.

## Report-test lint maintenance — 2026-10-19

Local ticket 18 / Group14 is implemented and locally verified on `t3/group14-report-test-lint`, based on integrated `d1b7dbf92f635d807bd448ed5e56c9c0344daa72`. The two report tests use typed Vitest filesystem mocks and explicitly narrow captured Markdown writes to text. Existing report-content assertions are preserved. Repository lint now passes with zero errors and zero warnings (measured baseline: 113 errors, 51 warnings); source types, focused lint/format and all 72 report tests pass. Actual lint rejects a temporarily restored unsafe mock access, and passes again with the exact delivered test bytes restored. See [Group14 evidence](../../.planning/feature-hybrid-iteration-1/group-14/SUMMARY.md) and [real tool runs](../../.planning/feature-hybrid-iteration-1/group-14/real-run.md).

The broad test-inclusive check remains unsuccessful with 77 pre-existing fixture diagnostics (baseline 78; the unused import was removed); Group15 / ticket19 owns fixture repair and the test type gate. Fresh independent review, normal-hook full-suite verification, commit, publication and merge remain with the coordinator. This note records authorized Group14 progress after the earlier stopped-batch records; those records and historical lint counts remain dated history. No product milestone is marked complete.

## Multi-model orchestration tooling — 2026-10-19

Added a role-based dispatcher (`scripts/ai/dispatch.ps1`, `scripts/ai/routes.json`, `scripts/ai/result.schema.json`, `scripts/ai/test-dispatch.ps1`) and the [.agents/skills/model-router/SKILL.md](../../.agents/skills/model-router/SKILL.md) skill. It sends prompts to the local Claude personal, OpenAI Codex (`gpt-6.1-sol`) and Antigravity CLIs, falls back on provider usage-limit failures with cooldowns in `.planning/quota-ledger.json`, rejects same-family reviewers via `-AuthorFamily`, stops write tasks that changed the tree before failing, and runs an explicit `-DualAudit` as two sequential read-only audits from different families. Verified by the offline test suite with stub CLIs and by dry-run command lines; see [router evidence](../../.planning/multi-model-router/EVIDENCE.md) for which provider calls were exercised live and which were not. Independent review is pending.

Router repair follow-up (2026-10-19, review pending): ignored and ordinary file bytes now participate in write-fallback checks; unreadable files and reparse points stop fallback. Only a captured usage-limit failure with unchanged workspace bytes can switch writers; other failures stop. Bare relative ledger paths resolve before worker invocation. Explicit Codex approval denial prevents read-mode approval escalation. Real isolated Codex edit/shell and Claude-quota-to-Codex fallback checks are recorded in the [round-3 handoff](../../.planning/multi-model-router/round3handoff.md). Claude write capability remains blocked by quota; Antigravity edited a file but could not run the shell in headless mode, so T3 remains preferred for complete workers. Authorship is mixed Anthropic/OpenAI; fresh Google review is required before hooks, commit or publication. No router merge is authorized, and Groups14–18 remain stopped after Group13 PR #35 / `1eb0df4`. Earlier dated delivery records below remain unchanged.

## Plan-versus-actual sports maintenance — 2026-10-19

Local tickets 12 and 13 / Group12 are implemented locally on `t3/match-sessions-sport-load`, based on integrated `d95bd7c4abe1390a4166ec7a315ce5da8c691fba` (including merged Group11 [PR #32](https://github.com/WPatryk/healthAsistant/pull/32), head `d151538fc533296e46cc083264b698ba2da21341`). Incompatible sports now stop before duration/load scoring; existing aliases, Ride→VirtualRide and Run→VirtualRun compatibility, same-day selection and one-use matching remain. Planned sport type now uses the load comparator's existing normalization alongside actual type, with category fallback for older plans. The pinned two-sport fixture produces Ride 100/90 and Swim 60/100 planned/actual load, retaining totals 160/190. See [current matching and load guidance](../README.md#plan-vs-actual-comparison) and [Group12 evidence](../../.planning/feature-hybrid-iteration-1/group-12/SUMMARY.md).

Separate red/green regressions, focused tests, source/scoped types and actual analysis CLI runs with legacy and published weekly inputs pass. A missing required input preserves saved data/reports; historical fitness and current-week totals match the captured baseline. The broad test-inclusive fixture type gate remains Group15 work. Fresh independent review, normal-hook full suite, commit, publication and merge remain with the coordinator; these tickets are not yet independently cleared or delivered. Earlier dated maintenance records remain historical. No new product milestone or personal facts are introduced.

## Complete weekly publication maintenance — 2026-10-19

Local ticket 10 / Group11 is implemented locally on `t3/publish-complete-weekly-refreshes`, based on integrated `d258e82c211b269c3fdf3ba0c34da2a94a925af2`. Dependency Group10 / ticket09 is independently CLEAR and merged in [PR #31](https://github.com/WPatryk/healthAsistant/pull/31); its reviewed head `b159516a5fad03cae142dfcf7c35f2f07b62095f` is an ancestor of this base. The earlier Group10 blocked/pending notes below remain dated history. Fetch now stages all three raw outputs, invalidates completion before replacing them, and publishes matching hashes last. Fetch reuse and current/history analysis share the completion check; unmarked legacy weeks remain readable without migration, with optional plan/history behavior retained. See [current storage/recovery guidance](../WEEKLY_STORAGE.md) and [Group11 evidence](../../.planning/feature-hybrid-iteration-1/group-11/SUMMARY.md). Focused source/scoped types, lint/format, disk tests and actual fetch/analysis CLI interruption/recovery runs pass; broad fixture type failures remain Group15. Fresh independent review, normal-hook full suite, commit, publication and merge remain with the coordinator. No new product milestone is claimed; cross-process concurrency and power-loss durability are not demonstrated.

## Shared weekly storage maintenance — 2026-10-18

Local ticket 09 / Group10 is implemented and locally verified on `t3/weekly-storage-contract`, based on integrated `c66b71d91c9b5ae9c26ea6514b91c580e87a0636` (including merged Group09 PR #30). All fetch paths and raw analysis readers now use one weekly storage module, preserving filenames, envelopes, commands, history calculations and backfill summaries. Missing/corrupt required inputs reject explicitly; absent optional plan data still skips comparison. Unused activity/wellness repositories and their mock-only tests are retired in favor of actual disk and fetch-to-analysis coverage. See [the current storage contract and test commands](../WEEKLY_STORAGE.md) and [Group10 evidence](../../.planning/feature-hybrid-iteration-1/group-10/SUMMARY.md). Focused checks and isolated actual CLI runs pass; fresh independent review, normal-hook commit, publication and merge remain with the coordinator. This is not a completed product milestone. Group11 / local ticket 10 remains blocked until the verified merged Group10 revision is available; sequential publication and filename-only skip checks remain unchanged. Earlier delivery notes and historical test counts are preserved.

## Client response validation maintenance — 2026-10-18

Local ticket 06 is implemented on `t3/4b0c1b9c`: remote activities, wellness records, and planned events now strictly validate incoming payload structures against required schemas before caching. Incompatible payloads throw an explicit `ValidationError` containing Zod issue details and request context (`endpoint`, `params`), preventing malformed payloads from entering the local in-memory cache and preventing corrupt or partial writes to disk repositories. Valid responses continue to support unmodeled upstream fields via schema passthrough (`.passthrough()`). Subsequent valid requests following a rejected response fetch fresh transport data and succeed. Three real-run scenarios in isolated child subprocesses prove weekly fetch rejection, non-pollution of output directories with preserved canary files, and clean cache recovery on a single client instance. Source type checking, 114 focused tests, and full test suite (925 tests across 30 files) pass cleanly. [Group 06 evidence](../../.planning/feature-hybrid-iteration-1/group-06/real-run.md) preserves command logs, output, and before/after file hashes. Delivery/review remains pending.

## Nutrition multi-week maintenance — 2026-10-18

Local ticket 05 is implemented on `t3/import-represented-weeks`: default import with no explicit selector now groups all valid entries by Monday-based week and saves each represented week automatically, without creating empty gap files. Explicit selection via `--date YYYY-MM-DD` or `--week current|last` remains limited to the selected week and clearly reports excluded valid entries. Five real-run scenarios in isolated child subprocesses prove unsorted entries across Sunday/Monday boundaries partition correctly, gap files are absent, explicit selection excludes out-of-range rows, and Group 02 numeric-validation and empty-selection safeguards preserve existing intake. Source type checking, 114 focused nutrition tests, changed-file lint/format and real-run subprocess verification pass with all 5 scenarios green. [Group 05 evidence](../../.planning/feature-hybrid-iteration-1/group-05/real-run.md) preserves command logs, output, and before/after file hashes. Delivery/review remains pending.

## Weekly analysis maintenance — 2026-10-18

Local ticket 04 is implemented on `fix/group-04-weekly-history` and delivered in [PR #25](https://github.com/WPatryk/healthAsistant/pull/25) (commit `a30ef52ee15a6d1ff10be9486bc9db738370d0b6`); verification, immutable hashes, and independent review records are preserved in [Group 04 evidence](../../.planning/feature-hybrid-iteration-1/group-04/checks.md). Weekly analysis now loads up to 6 preceding weeks of activity history for the 42-day rolling fitness (CTL) calculation while keeping weekly summary metrics (activities, hours, TSS, distance) strictly limited to the target week. Previous-week training load is derived directly from the prior week's non-breathing activities, correctly distinguishing missing history (`null`) from a confirmed zero-load week (`0`). Independent review with Codex `gpt-6.1-sol` concluded with an explicit CLEAR verdict. Offline orchestration tests (121 focused tests passing), persistent CLI real-run reproduction with disk fixtures, and full repository commit hooks (908 tests across 29 files passing) verify fitness warmup, load change, and isolation across multi-week, confirmed zero, missing history, and rejected input scenarios. Merge remains pending.

## Coach parsing maintenance — 2026-10-18

Local tickets 03 and 16 are implemented on `fix/group-03-coach-workout-parsing`: wrong-week, missing or unreadable day content aborts before persistence and combined sync; confirmed rest days create no placeholder workouts; compound durations retain hours. Source checking, 228 focused tests, changed-file lint/format and five actual browser/CLI fixture scenarios pass. Three rejected imports preserve exact existing synthetic plan bytes and never reach sync. [Group 03 evidence](../../.planning/feature-hybrid-iteration-1/group-03/SUMMARY.md) records acceptance checks and real-run proof. Fresh independent Codex review is CLEAR for both tickets and documentation/evidence. Normal hooks pass all 907 tests in 30 files. [PR #23](https://github.com/WPatryk/healthAsistant/pull/23) is open and linked to the implementation thread; merge remains pending. Live TrainingPeaks behavior is unverified. Existing report-test lint and test-inclusive type issues remain outside this group. Coordinator dashboard reconciliation remains separate.

## Development coordination — 2026-10-18

Shared guides and group templates now defer model selection and quota fallbacks to [ticket-group-executor](../../.agents/skills/ticket-group-executor/SKILL.md) from Group 04 onward. Every review still requires a fresh independent context. The user confirmed Group 03 is ongoing; its explicit model policy and prompt remain unchanged. This guidance update starts no implementation group and changes no ticket completion state. Validation and independent review status are recorded in [policy-update evidence](../../.planning/feature-hybrid-iteration-1/model-policy-update/documentation-impact.md).

## Nutrition maintenance — 2026-10-18

Local tickets 02 and 15 are implemented on `fix/safe-nutrition-import`; verification and independent review are recorded in [Group 02 evidence](../../.planning/feature-hybrid-iteration-1/group-02/checks.md). Both tickets and the documentation passed fresh independent Codex review (CLEAR). [PR #22](https://github.com/WPatryk/healthAsistant/pull/22) is open; merge remains pending. See the [delivery record](../../.planning/feature-hybrid-iteration-1/group-02/delivery.md) for revision and publication evidence. Empty selected weeks fail before saving. Required numeric headers and complete numeric cells are validated; zero/comma decimals remain supported, missing or blank fiber stays optional, and invalid supplied values follow the skipped-row policy. Existing intake is preserved after rejected imports.

The actual CLI was exercised with isolated temporary data for valid, absent-week, missing-header, malformed-number, fully rejected selection and mixed-row imports; see [real-run proof](../../.planning/feature-hybrid-iteration-1/group-02/real-run.md). Source type checking, 109 focused tests and normal commit hooks (904 tests in 29 files) pass. Existing report-test lint and test-fixture type issues remain separate; ticket 19 has not enabled a test-inclusive gate. Ticket 05 (automatic import of every represented week) and the rest of the architecture batch remain open. Master dashboard reconciliation belongs to the coordinator.

## Sync maintenance — 2026-10-18

Local tickets 01 and 14 shipped in [PR #20](https://github.com/WPatryk/healthAsistant/pull/20), merged into master on 2026-10-18 at `a6fc9f4b5f729fe3a03913840ff57132c438af7c`. They protect calendar identity matching and refresh changed coach instructions. Sync accepts external-ID or same-date name matches; unrelated events get a separate new event. Description, notes, zones and managed-tag changes enter conflict resolution; personal tags remain intact and unchanged mapped content is skipped. Completed-session protection remains in place.

Both tickets passed fresh independent review (CLEAR), 131 focused offline tests, source type checking, focused lint/format and the normal commit hooks (874 tests in 28 files). [The delivery record](../../.planning/feature-hybrid-iteration-1/group-01/delivery.md) contains exact revisions and retained evidence. New branches based on this merge include both fixes; do not reapply the original patch. Ticket 03 (scraper/rest-day handling), the other approved groups and existing broader lint/test-fixture type failures remain separate work. Master ticket-state reconciliation belongs to the coordinator.

## Overview

This plan breaks down the hybrid scenario into **30 one-day tasks** organized across 3 iterations. Each task is designed to be completable in a single focused work session (4-8 hours).

### Iteration Summary

| Iteration | Focus                             | Duration | Tasks    |
| --------- | --------------------------------- | -------- | -------- |
| 1         | Foundation + Fitatu CSV           | 2 weeks  | 10 tasks |
| 2         | Nutrition Analysis + Enhanced CLI | 2 weeks  | 10 tasks |
| 3         | Web Dashboard MVP                 | 2 weeks  | 10 tasks |

---

## Iteration 1: Foundation + Fitatu CSV MVP

**Goal:** Strengthen core, add basic nutrition import

### Week 1: Foundation

#### Day 1.1: Logging Infrastructure

**Task:** Implement standardized Winston logging

**Deliverables:**

- [ ] Install Winston: `npm install winston`
- [ ] Create `src/utils/logger.ts` with log levels (debug, info, warn, error)
- [ ] Add file transport (`logs/app.log`) + console transport
- [ ] Create logger factory: `createLogger(module: string)`
- [ ] Add log rotation (daily, max 7 days)

**Files to create/modify:**

- `src/utils/logger.ts` (new)
- `src/utils/index.ts` (export)

**Acceptance Criteria:**

```typescript
import { createLogger } from './utils/logger';
const log = createLogger('intervals-client');
log.info('Fetching wellness data', { date: '2026-01-26' });
// Output: 2026-01-26 10:30:00 [intervals-client] INFO: Fetching wellness data {"date":"2026-01-26"}
```

---

#### Day 1.2: Logging Integration

**Task:** Replace console.log with logger across codebase

**Deliverables:**

- [ ] Update `intervals-client.ts` to use logger
- [ ] Update `trainingpeaks-scraper.ts` to use logger
- [ ] Update all CLI entry points (fetch-week-data, analyze-week, sync)
- [ ] Add request/response logging for API calls
- [ ] Add timing logs for long operations

**Files to modify:**

- `src/clients/intervals-client.ts`
- `src/scrapers/trainingpeaks-scraper.ts`
- `src/intervals/fetch-week-data.ts`
- `src/intervals/analyze-week.ts`
- `src/intervals/sync/cli.ts`

**Acceptance Criteria:**

- All `console.log` replaced with structured logger
- Log files generated in `logs/` directory
- No console output in production (except CLI user feedback)

---

#### Day 1.3: Scraper Test Foundation

**Task:** Create test infrastructure for TrainingPeaks scraper

**Deliverables:**

- [ ] Create `tests/unit/scrapers/trainingpeaks-scraper.test.ts`
- [ ] Mock Playwright browser/page objects
- [ ] Test `inferDiscipline()` function (already pure)
- [ ] Test workout parsing logic with mock HTML
- [ ] Create fixture: `tests/fixtures/trainingpeaks-calendar.html`

**Files to create:**

- `tests/unit/scrapers/trainingpeaks-scraper.test.ts`
- `tests/fixtures/trainingpeaks-calendar.html`
- `tests/mocks/playwright-mocks.ts`

**Acceptance Criteria:**

- `inferDiscipline()` has 100% coverage
- At least 10 test cases for discipline inference
- Mock structure ready for page object tests

---

#### Day 1.4: Scraper Tests - Page Objects

**Task:** Test CalendarPage and LoginPage objects

**Deliverables:**

- [ ] Test `LoginPage.login()` with mocked page
- [ ] Test `CalendarPage.navigateToWeek()`
- [ ] Test `CalendarPage.getWorkoutElements()`
- [ ] Test error handling (login failure, timeout)
- [ ] Achieve 50% scraper coverage

**Files to create/modify:**

- `tests/unit/scrapers/pages/login-page.test.ts`
- `tests/unit/scrapers/pages/calendar-page.test.ts`

**Acceptance Criteria:**

- Page object methods tested with mocks
- Error scenarios covered
- Scraper module coverage ≥ 50%

---

#### Day 1.5: Repository Layer Tests

Current maintenance note (2026-10-18): this original plan named training/wellness repository tests. Group10 replaces the unused activity/wellness classes with `src/repositories/weekly-storage.ts`, exercised by `tests/unit/repositories/weekly-storage.test.ts` and `tests/integration/intervals/weekly-storage.test.ts`. The original proposed file list below remains historical. See [weekly storage](../WEEKLY_STORAGE.md).

**Task:** Add tests for data repository functions

**Deliverables:**

- [ ] Create `tests/unit/repositories/` directory
- [ ] Test file read/write operations with temp directories
- [ ] Test data path resolution
- [ ] Test JSON parsing error handling
- [ ] Test file-not-found scenarios

**Files to create:**

- `tests/unit/repositories/training-repository.test.ts`
- `tests/unit/repositories/wellness-repository.test.ts`

**Acceptance Criteria:**

- Repository functions have 80% coverage
- Tests use temp directories (cleanup after)
- Error cases documented and tested

---

### Week 2: Fitatu CSV Import

#### Day 1.6: Fitatu Data Schema

**Task:** Define nutrition data types and Zod schemas

**Deliverables:**

- [ ] Research Fitatu CSV export format (columns, date format)
- [ ] Create `src/types/nutrition-types.ts`
- [ ] Define `MealEntry`, `DailyNutrition`, `WeeklyNutrition` types
- [ ] Create Zod schemas for validation
- [ ] Document expected CSV format in comments

**Files to create:**

- `src/types/nutrition-types.ts`

**Types to define:**

```typescript
interface MealEntry {
  date: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g?: number;
}

interface DailyNutrition {
  date: string;
  meals: MealEntry[];
  totals: NutritionTotals;
}
```

**Acceptance Criteria:**

- Types match Fitatu export structure
- Zod schemas validate real export data
- Types exported from `src/types/index.ts`

---

#### Day 1.7: CSV Parser Implementation

**Task:** Build Fitatu CSV parser

**Deliverables:**

- [ ] Install csv-parse: `npm install csv-parse`
- [ ] Create `src/nutrition/fitatu-parser.ts`
- [ ] Parse CSV to `MealEntry[]`
- [ ] Handle Polish date format (DD.MM.YYYY)
- [ ] Handle encoding issues (UTF-8 with BOM)
- [ ] Aggregate meals into `DailyNutrition`

**Files to create:**

- `src/nutrition/fitatu-parser.ts`
- `src/nutrition/index.ts`

**Acceptance Criteria:**

```typescript
const meals = await parseFitatuCsv('fitatu-export.csv');
// Returns: MealEntry[] with proper types
```

---

#### Day 1.8: CSV Parser Tests

**Task:** Test Fitatu parser thoroughly

**Deliverables:**

- [ ] Create sample CSV fixture from real Fitatu export
- [ ] Test happy path parsing
- [ ] Test date format variations
- [ ] Test encoding handling
- [ ] Test malformed CSV error handling
- [ ] Test empty file handling

**Files to create:**

- `tests/unit/nutrition/fitatu-parser.test.ts`
- `tests/fixtures/fitatu-export-sample.csv`
- `tests/fixtures/fitatu-export-malformed.csv`

**Acceptance Criteria:**

- Parser has 90% test coverage
- Edge cases documented and tested
- Real Fitatu export parses correctly

---

#### Day 1.9: Fitatu Import CLI

**Task:** Create CLI command for Fitatu import

**Deliverables:**

- [ ] Create `src/nutrition/import-fitatu.ts` CLI entry point
- [ ] Add `npm run fitatu:import` script
- [ ] Accept `--file` argument for CSV path
- [ ] Accept `--date` to filter specific week
- [ ] Save to `data/nutrition/logs/YYYY-MM-DD_nutrition.json`
- [ ] Print summary after import

**Files to create:**

- `src/nutrition/import-fitatu.ts`

**package.json addition:**

```json
"fitatu:import": "npx tsx src/nutrition/import-fitatu.ts"
```

**Acceptance Criteria:**

```bash
npm run fitatu:import -- --file ~/Downloads/fitatu.csv --date 2026-01-20
# Output: Imported 21 meals for week of 2026-01-20
# File: data/nutrition/logs/2026-01-20_nutrition.json
```

---

#### Day 1.10: Iteration 1 Integration & Testing

**Task:** Integration testing and documentation

**Deliverables:**

- [ ] End-to-end test: export from Fitatu → import → verify JSON
- [ ] Update README with Fitatu import instructions
- [ ] Run full test suite, fix any regressions
- [ ] Verify logging works across all commands
- [ ] Update test coverage report
- [ ] Tag release: `v0.5.0-nutrition-import`

**Acceptance Criteria:**

- All 605+ tests passing
- Test coverage ≥ 70%
- Fitatu import documented
- No regressions in existing features

---

## Iteration 2: Nutrition Analysis + Enhanced CLI

**Goal:** Analyze nutrition data, improve command-line experience

### Week 3: Nutrition Analysis

#### Day 2.1: Daily Nutrition Analyzer

**Task:** Calculate daily nutrition metrics

**Deliverables:**

- [ ] Create `src/nutrition/analyze-daily.ts`
- [ ] Calculate daily totals (calories, macros)
- [ ] Calculate macro ratios (% protein/carbs/fat)
- [ ] Compare to targets (from user profile)
- [ ] Generate daily nutrition score (0-100)

**Files to create:**

- `src/nutrition/analyze-daily.ts`

**Acceptance Criteria:**

```typescript
const analysis = analyzeDailyNutrition(dailyData, targets);
// Returns: { totals, ratios, score, deficit_surplus }
```

---

#### Day 2.2: Weekly Nutrition Analyzer

**Task:** Aggregate weekly nutrition with trends

**Deliverables:**

- [ ] Create `src/nutrition/analyze-week.ts`
- [ ] Aggregate 7 days of nutrition data
- [ ] Calculate weekly averages
- [ ] Identify best/worst days
- [ ] Calculate consistency score
- [ ] Track weekly trends (vs previous week)

**Files to create:**

- `src/nutrition/analyze-week.ts`

**Acceptance Criteria:**

```typescript
const weeklyAnalysis = analyzeWeeklyNutrition(weekData);
// Returns: { averages, consistency, trends, recommendations }
```

---

#### Day 2.3: Training-Nutrition Correlation

**Task:** Correlate training load with nutrition intake

**Deliverables:**

- [ ] Create `src/nutrition/training-correlation.ts`
- [ ] Load training data for same week
- [ ] Calculate calorie needs based on training volume
- [ ] Compare actual vs required intake
- [ ] Identify under/over-fueling days
- [ ] Generate fueling score

**Files to create:**

- `src/nutrition/training-correlation.ts`

**Acceptance Criteria:**

```typescript
const correlation = correlateTrainingNutrition(trainingData, nutritionData);
// Returns: { calorieBalance, fuelingScore, recommendations }
```

---

#### Day 2.4: Nutrition Analysis Tests

**Task:** Test all nutrition analyzers

**Deliverables:**

- [ ] Test daily analyzer with various scenarios
- [ ] Test weekly aggregation
- [ ] Test correlation calculations
- [ ] Test edge cases (missing days, partial data)
- [ ] Create realistic test fixtures

**Files to create:**

- `tests/unit/nutrition/analyze-daily.test.ts`
- `tests/unit/nutrition/analyze-week.test.ts`
- `tests/unit/nutrition/training-correlation.test.ts`
- `tests/fixtures/nutrition-week-sample.json`

**Acceptance Criteria:**

- Nutrition module has 85% test coverage
- Edge cases handled gracefully
- Test fixtures represent real scenarios

---

#### Day 2.5: Nutrition CLI & Reports

**Task:** CLI for nutrition analysis and report generation

**Deliverables:**

- [ ] Create `src/nutrition/cli.ts` - unified nutrition CLI
- [ ] Add `npm run nutrition:analyze` command
- [ ] Generate markdown report in `reports/nutrition/`
- [ ] Include charts data (for future dashboard)
- [ ] Update weekly report to include nutrition section

**Files to create:**

- `src/nutrition/cli.ts`
- Template: `reports/nutrition/YYYY-MM-DD_nutrition-report.md`

**Acceptance Criteria:**

```bash
npm run nutrition:analyze -- --date 2026-01-20
# Generates: reports/nutrition/2026-01-20_nutrition-report.md
```

---

### Week 4: Enhanced CLI

#### Day 2.6: Ink Setup & Menu System

**Task:** Install Ink and create main menu

**Deliverables:**

- [ ] Install Ink: `npm install ink ink-select-input ink-spinner`
- [ ] Create `src/cli/app.tsx` - main Ink application
- [ ] Create main menu with options:
  - Sync TrainingPeaks
  - Import Fitatu
  - Analyze Week
  - View Reports
  - Settings
- [ ] Add `npm run assistant` entry point

**Files to create:**

- `src/cli/app.tsx`
- `src/cli/components/MainMenu.tsx`
- `src/cli/index.tsx`

**Acceptance Criteria:**

- `npm run assistant` shows interactive menu
- Arrow keys navigate, Enter selects
- ESC/q exits

---

#### Day 2.7: Progress Components

**Task:** Create progress indicators for long operations

**Deliverables:**

- [ ] Create `src/cli/components/Progress.tsx` - progress bar
- [ ] Create `src/cli/components/Spinner.tsx` - loading spinner
- [ ] Create `src/cli/components/StatusLine.tsx` - status updates
- [ ] Integrate with scraper (show page load progress)
- [ ] Integrate with sync (show event progress)

**Files to create:**

- `src/cli/components/Progress.tsx`
- `src/cli/components/Spinner.tsx`
- `src/cli/components/StatusLine.tsx`

**Acceptance Criteria:**

- Scraping shows: "Scraping day 3/7... [=====> ] 43%"
- Sync shows: "Syncing event 5/12..."
- Smooth animations, no flickering

---

#### Day 2.8: Output Formatting

**Task:** Color-coded, formatted CLI output

**Deliverables:**

- [ ] Create `src/cli/components/Output.tsx` - styled output
- [ ] Success messages in green
- [ ] Warnings in yellow
- [ ] Errors in red with details
- [ ] Tables for data display (weekly summary)
- [ ] Box components for sections

**Files to create:**

- `src/cli/components/Output.tsx`
- `src/cli/components/Table.tsx`
- `src/cli/components/Box.tsx`

**Acceptance Criteria:**

- All CLI output is styled consistently
- Errors are clearly visible
- Tables align properly in terminal

---

#### Day 2.9: CLI Integration

**Task:** Integrate Ink CLI with existing commands

**Deliverables:**

- [ ] Wrap `scrape` command with Ink progress
- [ ] Wrap `intervals:sync` with Ink progress
- [ ] Wrap `fitatu:import` with Ink progress
- [ ] Wrap `intervals:analyze` with Ink output
- [ ] Add confirmation prompts where needed
- [ ] Preserve non-interactive mode (`--no-interactive`)

**Files to modify:**

- `src/scrapers/trainingpeaks-scraper.ts`
- `src/intervals/sync/cli.ts`
- `src/nutrition/import-fitatu.ts`

**Acceptance Criteria:**

- All commands work with enhanced UI
- `--no-interactive` flag bypasses Ink
- CI/CD compatible (headless mode)

---

#### Day 2.10: Iteration 2 Polish & Release

**Task:** Final testing, documentation, release

**Deliverables:**

- [ ] Full regression test suite
- [ ] Update all documentation
- [ ] Record CLI demo GIF for README
- [ ] Performance benchmark (before/after)
- [ ] Tag release: `v0.6.0-nutrition-analysis`
- [ ] Update PROJECT_ROADMAP.md

**Acceptance Criteria:**

- All tests passing (650+ expected)
- Test coverage ≥ 75%
- Documentation complete
- Demo GIF in README

---

## Iteration 3: Web Dashboard MVP

**Goal:** Read-only web dashboard for data visualization

### Week 5: Backend & API

#### Day 3.1: Express Server Setup

**Task:** Create Express server foundation

**Deliverables:**

- [ ] Install dependencies: `npm install express cors helmet`
- [ ] Create `src/server/index.ts` - Express app
- [ ] Add `npm run server` script
- [ ] Configure CORS for local development
- [ ] Add health check endpoint: `GET /api/health`
- [ ] Add graceful shutdown handling

**Files to create:**

- `src/server/index.ts`
- `src/server/app.ts`
- `src/server/middleware/`

**Acceptance Criteria:**

```bash
npm run server
# Server running at http://localhost:3001
curl http://localhost:3001/api/health
# {"status":"ok","version":"0.6.0"}
```

---

#### Day 3.2: Data API Endpoints

**Task:** REST API for dashboard data

**Deliverables:**

- [ ] `GET /api/training/week/:date` - training data
- [ ] `GET /api/nutrition/week/:date` - nutrition data
- [ ] `GET /api/wellness/week/:date` - wellness data
- [ ] `GET /api/analysis/week/:date` - combined analysis
- [ ] `GET /api/weeks` - list available weeks
- [ ] Add request validation with Zod

**Files to create:**

- `src/server/routes/training.ts`
- `src/server/routes/nutrition.ts`
- `src/server/routes/wellness.ts`
- `src/server/routes/analysis.ts`

**Acceptance Criteria:**

- All endpoints return JSON
- 404 for missing weeks
- Validation errors return 400

---

#### Day 3.3: API Tests

**Task:** Test all API endpoints

**Deliverables:**

- [ ] Install supertest: `npm install -D supertest @types/supertest`
- [ ] Create `tests/integration/api/` directory
- [ ] Test each endpoint with mock data
- [ ] Test error handling (404, 400, 500)
- [ ] Test date validation

**Files to create:**

- `tests/integration/api/training.test.ts`
- `tests/integration/api/nutrition.test.ts`
- `tests/integration/api/wellness.test.ts`

**Acceptance Criteria:**

- API has 90% test coverage
- All edge cases tested
- Tests run in CI

---

#### Day 3.4: Action Endpoints

> **Deferred on 2026-10-20 by user decision D5 ([ADR 0004](../adr/0004-read-only-local-dashboard-first.md)).** The dashboard ships read-only first. This task will be revisited once the read-only dashboard is in use and the user wants to start imports from the browser. The original definition below is kept for history.

**Task:** API endpoints for triggering operations

**Deliverables:**

- [ ] `POST /api/sync/trainingpeaks` - trigger scrape + sync
- [ ] `POST /api/import/fitatu` - trigger Fitatu import (with file upload)
- [ ] `GET /api/jobs/:id` - check job status
- [ ] Implement job queue (simple in-memory)
- [ ] WebSocket for real-time progress (optional)

**Files to create:**

- `src/server/routes/actions.ts`
- `src/server/services/job-queue.ts`

**Acceptance Criteria:**

```bash
curl -X POST http://localhost:3001/api/sync/trainingpeaks?date=2026-01-20
# {"jobId":"abc123","status":"running"}
curl http://localhost:3001/api/jobs/abc123
# {"jobId":"abc123","status":"completed","result":{...}}
```

---

#### Day 3.5: Static File Serving

**Task:** Serve dashboard static files

**Deliverables:**

- [ ] Configure Express to serve `public/` directory
- [ ] Add build script for dashboard: `npm run dashboard:build`
- [ ] Serve index.html for SPA routing
- [ ] Add cache headers for assets
- [ ] Create placeholder `public/index.html`

**Files to create/modify:**

- `src/server/index.ts` (static serving)
- `public/index.html` (placeholder)

**Acceptance Criteria:**

- `http://localhost:3001/` serves dashboard
- API routes take precedence over static
- SPA routing works (all paths serve index.html)

---

### Week 6: Frontend Dashboard

#### Day 3.6: React Setup

**Task:** Initialize React dashboard

**Deliverables:**

- [ ] Create `dashboard/` directory with Vite + React
- [ ] Configure TypeScript for dashboard
- [ ] Install Tailwind CSS for styling
- [ ] Create basic layout (header, sidebar, main)
- [ ] Add routing with React Router
- [ ] Configure proxy to API server

**Files to create:**

- `dashboard/` (new Vite project)
- `dashboard/src/App.tsx`
- `dashboard/src/layouts/MainLayout.tsx`

**Acceptance Criteria:**

- `npm run dashboard:dev` starts dev server
- Hot reload working
- Can fetch from API (proxy configured)

---

#### Day 3.7: Week Overview Component

**Task:** Dashboard home with week overview

**Deliverables:**

- [ ] Create `WeekOverview.tsx` component
- [ ] Fetch and display current week data
- [ ] Show summary cards (training load, calories, sleep)
- [ ] Add week selector (date picker)
- [ ] Show loading and error states

**Files to create:**

- `dashboard/src/pages/WeekOverview.tsx`
- `dashboard/src/components/SummaryCard.tsx`
- `dashboard/src/components/WeekSelector.tsx`

**Acceptance Criteria:**

- Home page shows current week
- Can navigate to different weeks
- Data loads from API

---

#### Day 3.8: Training Charts

**Task:** Training data visualizations

**Deliverables:**

- [ ] Install Recharts: `npm install recharts`
- [ ] Create `TrainingChart.tsx` - weekly load chart
- [ ] Create `WorkoutList.tsx` - workout table
- [ ] Create `DisciplineBreakdown.tsx` - pie chart by sport
- [ ] Add tooltips and legends

**Files to create:**

- `dashboard/src/components/TrainingChart.tsx`
- `dashboard/src/components/WorkoutList.tsx`
- `dashboard/src/components/DisciplineBreakdown.tsx`
- `dashboard/src/pages/Training.tsx`

**Acceptance Criteria:**

- Charts render correctly
- Interactive (hover for details)
- Responsive on mobile

---

#### Day 3.9: Nutrition & Wellness Views

**Task:** Nutrition and wellness dashboard pages

**Deliverables:**

- [ ] Create `Nutrition.tsx` page with macro charts
- [ ] Create `Wellness.tsx` page with HRV/sleep trends
- [ ] Create `CalendarView.tsx` - visual calendar
- [ ] Add data comparison (this week vs last week)
- [ ] Mobile-responsive design

**Files to create:**

- `dashboard/src/pages/Nutrition.tsx`
- `dashboard/src/pages/Wellness.tsx`
- `dashboard/src/components/CalendarView.tsx`
- `dashboard/src/components/ComparisonChart.tsx`

**Acceptance Criteria:**

- All data types visualized
- Comparison shows trends
- Works on mobile viewport

---

#### Day 3.10: Final Integration & Release

**Task:** Production build, documentation, release

**Deliverables:**

- [ ] Production build: `npm run dashboard:build`
- [ ] Integrate build into Express server
- [ ] Full end-to-end testing
- [ ] Update all documentation
- [ ] Create deployment guide
- [ ] Tag release: `v0.7.0-dashboard`
- [ ] Update PROJECT_ROADMAP.md with completion

**Acceptance Criteria:**

- `npm run server` serves complete dashboard
- All features working end-to-end
- Documentation complete
- Ready for daily use

---

## Task Tracking Checklist

### Iteration 1 Progress

- [ ] Day 1.1: Logging Infrastructure
- [ ] Day 1.2: Logging Integration
- [ ] Day 1.3: Scraper Test Foundation
- [ ] Day 1.4: Scraper Tests - Page Objects
- [ ] Day 1.5: Repository Layer Tests
- [ ] Day 1.6: Fitatu Data Schema
- [ ] Day 1.7: CSV Parser Implementation
- [ ] Day 1.8: CSV Parser Tests
- [ ] Day 1.9: Fitatu Import CLI
- [ ] Day 1.10: Iteration 1 Integration

### Iteration 2 Progress

- [ ] Day 2.1: Daily Nutrition Analyzer
- [ ] Day 2.2: Weekly Nutrition Analyzer
- [ ] Day 2.3: Training-Nutrition Correlation
- [ ] Day 2.4: Nutrition Analysis Tests
- [ ] Day 2.5: Nutrition CLI & Reports
- [ ] Day 2.6: Ink Setup & Menu System
- [ ] Day 2.7: Progress Components
- [ ] Day 2.8: Output Formatting
- [ ] Day 2.9: CLI Integration
- [ ] Day 2.10: Iteration 2 Polish

### Iteration 3 Progress

- [ ] Day 3.1: Express Server Setup
- [ ] Day 3.2: Data API Endpoints
- [ ] Day 3.3: API Tests
- [ ] Day 3.4: Action Endpoints
- [ ] Day 3.5: Static File Serving
- [ ] Day 3.6: React Setup
- [ ] Day 3.7: Week Overview Component
- [ ] Day 3.8: Training Charts
- [ ] Day 3.9: Nutrition & Wellness Views
- [ ] Day 3.10: Final Integration

---

## Dependencies & Package Additions

### Iteration 1

```bash
npm install winston winston-daily-rotate-file csv-parse
npm install -D @types/node
```

### Iteration 2

```bash
npm install ink ink-select-input ink-spinner ink-text-input
npm install -D @types/ink
```

### Iteration 3

```bash
npm install express cors helmet
npm install -D supertest @types/supertest @types/express @types/cors

# Dashboard (separate package.json in dashboard/)
npm create vite@latest dashboard -- --template react-ts
cd dashboard && npm install recharts react-router-dom tailwindcss
```

---

## Risk Mitigation

| Risk                      | Mitigation                         |
| ------------------------- | ---------------------------------- |
| Fitatu CSV format changes | Version detection, flexible parser |
| Ink compatibility issues  | Fallback to basic console output   |
| Dashboard scope creep     | Strict MVP features only           |
| Test coverage regression  | Pre-commit hooks, CI checks        |

---

## Success Metrics

| Metric        | Current | After Iter 1 | After Iter 2 | After Iter 3 |
| ------------- | ------- | ------------ | ------------ | ------------ |
| Test Coverage | 63%     | 70%          | 75%          | 78%          |
| Test Count    | 605     | 680          | 750          | 820          |
| Features      | 3       | 4            | 5            | 6            |
| CLI UX        | Basic   | Basic        | Enhanced     | Enhanced     |
| Dashboard     | None    | None         | None         | MVP          |

---

_Document created: January 26, 2026_
_Next review: After each iteration completion_

## Group07 retry maintenance — 2026-10-18

Ticket 07 changes are implemented locally: the API client owns the retry budget, fetch callers invoke it once, and exhausted rate limits retain the final structured error. Focused checks and actual fetch CLI verification are recorded in the Group07 handoff. Independent review, commit, publication and merge remain pending; this is not a completed roadmap milestone.

## Group08 deadline maintenance — 2026-10-18

Ticket 08 is implemented locally: GET, create, update and delete attempts share a fixed 30-second deadline covering headers and response bodies. Timeout errors retain their TimeoutError cause, use the existing single retry budget and release their timers; empty HTTP204 deletes remain supported. Source types, changed-file lint/format, 131 focused tests and 19 child-process loopback HTTP scenarios pass, including actual fetch CLI persistence and unchanged seeded output hashes after rejected reads. [Group08 evidence](../../.planning/feature-hybrid-iteration-1/group-08/SUMMARY.md) records the source snapshot and command logs. Fresh independent review, normal-hook commit, publication and merge are pending with the coordinator; this is not a completed product milestone. The Group07 baseline is integrated through merged [PR #28](https://github.com/WPatryk/healthAsistant/pull/28); its earlier pending-delivery note above is retained as dated history.

## Group09 backfill reporting maintenance — 2026-10-18

Local ticket 11 is implemented and locally verified: historical fetches count fetched, skipped and failed weeks separately, list failed Monday dates, and exit unsuccessfully if any requested week fails. Successfully saved weeks remain reusable on the next run; an empty fetched week counts as fetched. Source types, a scoped type check for the new command tests, changed-file lint/format, 106 focused tests and six actual fetch-command scenarios pass. The existing broad test-fixture type failures remain assigned to Group15. [Group09 evidence](../../.planning/feature-hybrid-iteration-1/group-09/SUMMARY.md) records baseline reproduction, loopback HTTP runs, saved output and preservation hashes. Fresh independent review, normal-hook commit, publication and merge remain with the coordinator; this is not a completed product milestone. This work starts at integrated revision `003b62bbb1056f16218a975c1a103c8104c0a0b7`, which includes merged Group08 PR #29 and Group07 PR #28. Earlier delivery notes above remain dated history.

## Group13 local-calendar maintenance — 2026-10-19

Local ticket 17 is implemented and locally verified on `t3/validate-local-calendar-dates`, based on integrated `b6789e3c5d09c41cba305c460bee3e4c9666ae22` (including merged Group12 PR #33). CLI dates, fetch ranges, client week queries and derived calendar-day analysis use the existing validated local-date seam. Impossible dates and partial/fractional week counts reject before persistence; documented whole-week selectors and timestamp semantics remain supported. See [calendar guidance](../WEEKLY_STORAGE.md#calendar-dates-and-week-selectors) and [Group13 evidence](../../.planning/feature-hybrid-iteration-1/group-13/SUMMARY.md). Source types, new-calendar-test types, focused lint/format, 652 tests in 20 relevant files and 174 actual nutrition/analysis/loopback-fetch CLI scenarios pass under Europe/Budapest and America/New_York. Behaviour change: weekly CTL/ATL/TSB now includes activities on the target Sunday (Europe/Budapest) and on the first day of the 42-day window (America/New_York) that were previously dropped, so re-analysed weeks can differ from older saved reports; analysis validates only the date portion of an activity's `start_date_local`, so `not-a-date` now stops the analysis while an invalid time such as `T25:00:00` is still accepted; fetch only checks the field is a string. Rejected scenarios preserve seeded intake, raw data and reports. Broad fixture checking has the same 78 diagnostics as the parent revision and remains Group15 work. Fresh independent review, normal-hook full-suite run, commit, publication and merge remain with the coordinator; no new product milestone is claimed. Earlier records remain dated history.

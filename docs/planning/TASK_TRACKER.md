# Task Tracker - Hybrid Implementation

**Started**: January 26, 2026
**Status**: Iteration 1 Complete; Iteration 2 in progress (2/10)

## NI-03 training comparison — 2026-10-22 (pending PR/merge; not merged)

The user approved NI-03 on 2026-10-22 and confirmed O1 (a `--training` flag on `nutrition:analyze --week`), report persistence (`--training` prints and saves the comparison in the weekly report; `--no-save` writes nothing), O5 (unknown planned duration; recorded sums with "N of M activities"; out-of-week activities, a wrong envelope week or duplicate ids reject the file) and G1 (a plan entry without `training`/`sessions` has unknown sessions and no mismatch flag). It is implemented on `feature/ni-03-training-comparison` (base `origin/dev` `398709b`) and pending PR/merge; verification and independent review evidence accompany delivery to `dev`, then **the user's merge**; no merge permission was given to the agent. No PR is claimed before publication; this work is not merged.

- Implementation scope (pending publication): `compareTraining`, `saveTrainingWeekReport`, `buildTraining`, the activities loader and its subset schema, the training section of `render`, `--training` on `npm run nutrition:analyze -- --week <ref> [--training] [--no-save]`, an additive `root` option for `getWeekDataPaths` and `assertWeekPublication`, and removal of the unused `TrainingNutritionCorrelationSchema`. No energy-expenditure, net-energy, BMR, fueling-score, score or advice output (ADR 0003, ADR 0005). See [CONTRACTS](next-batch-design/CONTRACTS.md) and [docs/README.md](../README.md#training-comparison).
- Tracker effect: task 2.3 is **in review** (pending PR/merge; not merged); it is not complete until merged. Tasks 2.4 and 2.5 stay **partial**. Counts are unchanged until merge: iteration 2 is 2/10, overall 12/30 (18 remaining). After merge and verified acceptance, a reviewed docs-only follow-up may mark 2.3, 2.4 and 2.5 complete and recount.
- Next: the user merges the PR; NI-04 to NI-06 remain unapproved and not started.

## NI-02 weekly nutrition analysis and saved report — 2026-10-22

NI-02 was approved on 2026-10-22 and implemented on `feature/ni-02-weekly-nutrition-analysis` (base `origin/dev` `e7f2257`, the PR #46 merge). Tests, type-check, lint and synthetic real runs are recorded. Independent review was CLEAR in round 5 on commit `97f3c6a` (rounds 1–3 were NOT CLEAR and repaired). **[PR #47](https://github.com/WPatryk/healthAsistant/pull/47) merged into `dev` on 2026-10-22 (merge commit `10258ed`).**

- Delivered scope: `analyzeWeek`, `saveWeekReport`, `render(…, 'markdown')`, `buildWeek`, `writeFileAtomic` (`src/utils/atomic-write.ts`), the strict week-reference resolver `resolveWeekReference` (`src/utils/cli-helpers.ts`) and `npm run nutrition:analyze -- --week <ref> [--no-save]` with the saved report `reports/nutrition/<monday>_nutrition-week-report.md`. The unused `DailyNutritionAnalysisSchema`, `WeeklyNutritionAnalysisSchema` and `NutritionVarianceSchema` are removed. See [CONTRACTS](next-batch-design/CONTRACTS.md) and [docs/README.md](../README.md#weekly-nutrition-analysis-and-saved-report).
- Tracker effect: task 2.2 is **done**. Tasks 2.4 and 2.5 stay **partial** (the weekly tests, command and report are merged; training comparison remains for NI-03). Iteration 2 counts 2/10 done. Task 3.4 stays deferred.
- Next: NI-03 is approved (2026-10-22), with O1, O5 and G1 confirmed; implementation is pending PR/merge. NI-04 to NI-06 remain unapproved and not started.

## NI-01 daily nutrition analysis — 2026-10-22

NI-01 is implemented on `feature/ni-01-daily-nutrition-analysis` (base `origin/dev` `2c0c2dd`, the PR #44 merge) and verified locally with tests and real runs. Independent review is CLEAR (Codex gpt-6.1-sol). **[PR #45](https://github.com/WPatryk/healthAsistant/pull/45) merged into `dev` on 2026-10-22 (merge commit `8d95bc5`).**

- Delivered scope: `npm run nutrition:analyze -- --date YYYY-MM-DD` and the `src/analysis/` core (`analyzeDay`, `render` text, `AnalysisError`, `exitCodeFor`, `httpStatusFor`), the nutrition plan schema and loader, validation on load in `FileSystemNutritionRepository.load`, and a strict ISO date parser. See [CONTRACTS](next-batch-design/CONTRACTS.md) and [docs/README.md](../README.md#daily-nutrition-analysis).
- Tracker effect: task 2.1 is **done**. Tasks 2.4 and 2.5 are **partial**: the daily tests and the `--date` command exist; weekly, training-comparison and report parts remain for NI-02 and NI-03. Iteration 2 counts 1/10 done.
- Evidence: facade, builder and CLI subprocess tests, real runs against synthetic data in a temporary directory, the documentation-impact record and the independent review rounds are listed in the [PR #45](https://github.com/WPatryk/healthAsistant/pull/45) test plan.
- Next: NI-02 (weekly analysis and saved report) followed; see the NI-02 section above.

## Current queue — 2026-10-20

Architecture-repair batch delivered: all 18 groups / 25 tickets merged. Product task counts remain iteration 1: 10/10, iteration 2: 0/10, iteration 3: 0/10. Existing nutrition schemas and aggregation helpers are groundwork, not completed analyzer tasks. Dated “pending PR/merge/merge” entries below retain their historical meaning; they are not the current remote delivery state.

**Superseded 2026-10-22:** the documentation PR #44 merged into `dev` and NI-01 started; see the NI-01 section above.

**Next action (updated 2026-10-21): publish the completed design documentation and [roadmap kickoff prompt](next-batch-design/ROADMAP-KICKOFF-PROMPT.md).** The user authorized documentation commit/push; fresh publication validation and independent review are required before commit; results accompany the PR. After the docs PR merges into `dev`, explicitly invoke the kickoff in a new implementation conversation to start NI-01. Later groups retain their separate approval and merge gates. The optional Fitatu email is deferred. No implementation had started at that point (2026-10-21).

As of 2026-10-21, the design session has run. The user has confirmed decisions D1–D30. The [design package](next-batch-design/README.md) contains:

- [contracts](next-batch-design/CONTRACTS.md)
- the [Nutrition Insights queue NI-01 to NI-06](next-batch-design/IMPLEMENTATION-QUEUE.md)
- the root `GLOSSARY.md`
- `docs/adr/0001` to `0005`
- an **inactive** [NI-01 prompt](next-batch-design/FIRST-IMPLEMENTATION-PROMPT.md)

Status:

- The independent review is **CLEAR**: round 4, Codex gpt-6.1-sol, 2026-10-21. It includes D31–D33.
- Assumptions A1–A4, A6 and A7 are confirmed. A5 was withdrawn on 2026-10-21 (D31: manual logs are not read).
- Decisions D31–D33 (manual logs dropped, research track R1 on Fitatu integration, targets stay with the nutritionist plan) were made after review round 2 and were reviewed CLEAR in round 4.

NI-01 (daily analysis: 2.1, plus part of 2.4 and 2.5) starts only after the user explicitly approves it. The review is already CLEAR.

R1 closed on 2026-10-21: the CSV export stays and there is no automated Fitatu access (D34–D36).

Task 3.4 is **deferred**. The user decided on 2026-10-20 that the dashboard ships read-only first (ADR 0004). The full queue is in [NEXT-BATCH-ROADMAP.md](NEXT-BATCH-ROADMAP.md).

This preparation is not an additional product milestone and completes none of tasks 2.1–3.10. Saved evidence/review closure for the delivered repair batch remains a separate follow-up. Current dev contains the integrated repair batch; earlier branch warnings are superseded.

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

## Quick Status

| Iteration               | Status      | Progress | Tasks Done |
| ----------------------- | ----------- | -------- | ---------- |
| 1 - Foundation + Fitatu | Complete    | 100%     | 10/10      |
| 2 - Nutrition + CLI     | In Progress | 20%      | 2/10       |
| 3 - Dashboard           | Not Started | 0%       | 0/10       |

**Overall Progress**: 12/30 tasks (40%; 18 remaining). Iteration 2: task 2.1 done by NI-01 ([PR #45](https://github.com/WPatryk/healthAsistant/pull/45), merged 2026-10-22); 2.2 done by NI-02 ([PR #47](https://github.com/WPatryk/healthAsistant/pull/47), merged 2026-10-22); 2.4 and 2.5 partial.

---

## Iteration 1: Foundation + Fitatu CSV MVP

### Week 1: Foundation

| #   | Task                         | Status       | Date Started | Date Completed | Notes                                                  |
| --- | ---------------------------- | ------------ | ------------ | -------------- | ------------------------------------------------------ |
| 1.1 | Logging Infrastructure       | [x] Complete | 2026-01-26   | 2026-01-26     | Winston + daily rotate, 15 tests added                 |
| 1.2 | Logging Integration          | [x] Complete | 2026-01-26   | 2026-01-26     | Updated 5 core modules                                 |
| 1.3 | Scraper Test Foundation      | [x] Complete | 2026-01-26   | 2026-01-26     | 45 tests (inferDiscipline, convertToWorkout)           |
| 1.4 | Scraper Tests - Page Objects | [x] Complete | 2026-01-26   | 2026-01-26     | 28 tests (LoginPage, CalendarPage), 95%+ page coverage |
| 1.5 | Repository Layer Tests       | [x] Complete | 2026-01-27   | 2026-01-27     | Fixed cross-platform path tests, 39 tests total        |

### Week 2: Fitatu CSV Import

| #    | Task                      | Status       | Date Started | Date Completed | Notes                                                               |
| ---- | ------------------------- | ------------ | ------------ | -------------- | ------------------------------------------------------------------- |
| 1.6  | Fitatu Data Schema        | [x] Complete | 2026-01-27   | 2026-01-27     | Zod schemas + 33 tests, utility functions                           |
| 1.7  | CSV Parser Implementation | [x] Complete | 2026-01-27   | 2026-01-27     | BOM handling, European format, date parsing                         |
| 1.8  | CSV Parser Tests          | [x] Complete | 2026-01-27   | 2026-01-27     | 52 tests for parser functions                                       |
| 1.9  | Fitatu Import CLI         | [x] Complete | 2026-01-27   | 2026-01-27     | npm run fitatu:import, nutrition repository                         |
| 1.10 | Iteration 1 Integration   | [x] Complete | 2026-01-27   | 2026-02-02     | 843 tests passing, scraper isMainModule fix, all modules integrated |

**Iteration 1 Blockers**: None

**Iteration 1 Notes**:

- Fixed TrainingPeaks scraper `isMainModule` check on Windows (pathToFileURL)
- All 843 tests passing across 27 test files
- Nutrition import CLI verified working
- Logger enhanced with structured Winston logging across all modules

---

## Iteration 2: Nutrition Analysis + Enhanced CLI

### Week 3: Nutrition Analysis

| #   | Task                           | Status        | Date Started | Date Completed | Notes                                                                                                                                                                                                                                                        |
| --- | ------------------------------ | ------------- | ------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2.1 | Daily Nutrition Analyzer       | [x] Complete  | 2026-10-22   | 2026-10-22     | NI-01: `analyzeDay` + `nutrition:analyze --date`; merged via [PR #45](https://github.com/WPatryk/healthAsistant/pull/45)                                                                                                                                     |
| 2.2 | Weekly Nutrition Analyzer      | [x] Complete  | 2026-10-22   | 2026-10-22     | NI-02: `analyzeWeek` + `saveWeekReport` + `nutrition:analyze --week`; merged via [PR #47](https://github.com/WPatryk/healthAsistant/pull/47)                                                                                                                 |
| 2.3 | Training-Nutrition Correlation | [~] In review | 2026-10-22   |                | NI-03: `compareTraining` + `saveTrainingWeekReport` + `nutrition:analyze --training`; pending PR/merge; not merged (not complete until merged)                                                                                                               |
| 2.4 | Nutrition Analysis Tests       | [~] Partial   | 2026-10-22   |                | NI-01 daily facade, builder and CLI tests (merged, PR #45); NI-02 weekly facade, builder, atomic-write, resolver and CLI tests (merged, PR #47); training facade, builder, rendering and CLI tests are in NI-03 pending PR/merge; stays partial until merged |
| 2.5 | Nutrition CLI & Reports        | [~] Partial   | 2026-10-22   |                | NI-01 `--date` command (merged, PR #45); NI-02 `--week`, `--no-save` and the saved weekly report (merged, PR #47); `--training` is in NI-03 pending PR/merge; stays partial until merged                                                                     |

### Week 4: Enhanced CLI

| #    | Task                    | Status          | Date Started | Date Completed | Notes |
| ---- | ----------------------- | --------------- | ------------ | -------------- | ----- |
| 2.6  | Ink Setup & Menu System | [ ] Not Started |              |                |       |
| 2.7  | Progress Components     | [ ] Not Started |              |                |       |
| 2.8  | Output Formatting       | [ ] Not Started |              |                |       |
| 2.9  | CLI Integration         | [ ] Not Started |              |                |       |
| 2.10 | Iteration 2 Polish      | [ ] Not Started |              |                |       |

**Iteration 2 Blockers**: Requires Iteration 1 completion

## **Iteration 2 Notes**:

- 2026-10-21 (design session): tasks 2.1–2.10 are mapped to the Nutrition Insights groups NI-01 to NI-04 ([queue](next-batch-design/IMPLEMENTATION-QUEUE.md)). Five accepted decisions differ from the original task text:
  - There is no 0–100 score and no generated recommendations (ADR 0003).
  - Targets come from the nutritionist plan files (ADR 0001).
  - The saved report is weekly, `reports/nutrition/<monday>_nutrition-week-report.md`, not daily.
  - The training comparison makes no energy estimates (ADR 0005).
  - The menu items are those in D18.

  As of 2026-10-22, NI-01 delivered 2.1 and the daily parts of 2.4 and 2.5 (merged via [PR #45](https://github.com/WPatryk/healthAsistant/pull/45)). NI-02 delivered 2.2 and the weekly parts of 2.4 and 2.5 (merged via [PR #47](https://github.com/WPatryk/healthAsistant/pull/47)). NI-03 (task 2.3 and the training parts of 2.4 and 2.5) is pending PR/merge and is not counted. The other tasks have not started.

---

## Iteration 3: Web Dashboard MVP

### Week 5: Backend & API

| #   | Task                 | Status          | Date Started | Date Completed | Notes                                                                                                                                                   |
| --- | -------------------- | --------------- | ------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3.1 | Express Server Setup | [ ] Not Started |              |                |                                                                                                                                                         |
| 3.2 | Data API Endpoints   | [ ] Not Started |              |                |                                                                                                                                                         |
| 3.3 | API Tests            | [ ] Not Started |              |                |                                                                                                                                                         |
| 3.4 | Action Endpoints     | [ ] Deferred    |              |                | Deferred 2026-10-20: dashboard ships read-only first (ADR 0004); revisit once the read-only dashboard is in use and imports are wanted from the browser |
| 3.5 | Static File Serving  | [ ] Not Started |              |                |                                                                                                                                                         |

### Week 6: Frontend Dashboard

| #    | Task                       | Status          | Date Started | Date Completed | Notes |
| ---- | -------------------------- | --------------- | ------------ | -------------- | ----- |
| 3.6  | React Setup                | [ ] Not Started |              |                |       |
| 3.7  | Week Overview Component    | [ ] Not Started |              |                |       |
| 3.8  | Training Charts            | [ ] Not Started |              |                |       |
| 3.9  | Nutrition & Wellness Views | [ ] Not Started |              |                |       |
| 3.10 | Final Integration          | [ ] Not Started |              |                |       |

**Iteration 3 Blockers**: Requires Iteration 2 completion

## **Iteration 3 Notes**:

- 2026-10-21 (design session): tasks 3.1–3.3 belong to group NI-05. NI-05 also starts 3.5 with a placeholder static route, which NI-06 completes by serving the built dashboard. Tasks 3.6–3.10 belong to NI-06. Task 3.4 is deferred. The API is GET-only, binds to `127.0.0.1` and has no login (ADR 0004, [contracts §6–7](next-batch-design/CONTRACTS.md)). None of these tasks has started.

---

## Releases

| Version                   | Date       | Features                              | Notes       |
| ------------------------- | ---------- | ------------------------------------- | ----------- |
| v0.5.0-nutrition-import   | 2026-02-02 | Fitatu CSV import, logging, 843 tests | Iteration 1 |
| v0.6.0-nutrition-analysis | TBD        | Nutrition analysis, Ink CLI           | Iteration 2 |
| v0.7.0-dashboard          | TBD        | Web dashboard MVP                     | Iteration 3 |

---

## Blockers & Issues Log

| Date | Issue | Impact | Resolution | Status |
| ---- | ----- | ------ | ---------- | ------ |
|      |       |        |            |        |

---

## Test Coverage Tracking

| Date       | Statements | Functions | Lines  | Tests |
| ---------- | ---------- | --------- | ------ | ----- |
| 2026-01-26 | 63.15%     | 77.51%    | -      | 605   |
| 2026-01-26 | ~65%       | ~79%      | -      | 664   |
| 2026-01-26 | 66.73%     | 80.75%    | 65.46% | 692   |
| 2026-01-27 | 68.82%     | 83.25%    | 67.69% | 731   |
| 2026-01-27 | 70.15%     | 83.77%    | 69.18% | 816   |
| 2026-02-02 | -          | -         | -      | 843   |

---

## Daily Log

### 2026-02-02

- Day 1.10: Closed iteration 1
- Fixed scraper isMainModule Windows path detection (pathToFileURL)
- All 843 tests passing across 27 test files
- Tagged v0.5.0-nutrition-import

### 2026-01-27

- Day 1.5: Fixed cross-platform path issues in repository tests
- Day 1.6: Created nutrition types with Zod schemas (33 tests)
- Day 1.7: Implemented Fitatu CSV parser
- Day 1.8: Added parser tests (52 tests)
- All 816 tests passing

### 2026-01-26

- Created implementation plan
- Created task tracker
- Day 1.1: Logging infrastructure (Winston)
- Day 1.2: Logging integration (5 modules)
- Day 1.3: Scraper test foundation (45 tests)
- Day 1.4: Page Object tests (28 tests)

---

_Last updated: February 2, 2026_

## Group07 retry maintenance — 2026-10-18

Ticket 07 changes are implemented locally: the API client owns the retry budget, fetch callers invoke it once, and exhausted rate limits retain the final structured error. Focused checks and actual fetch CLI verification are recorded in the Group07 handoff. Independent review, commit, publication and merge remain pending; this is not a completed roadmap milestone.

## Group08 deadline maintenance — 2026-10-18

Ticket 08 is implemented locally: GET, create, update and delete attempts share a fixed 30-second deadline covering headers and response bodies. Timeout errors retain their TimeoutError cause, use the existing single retry budget and release their timers; empty HTTP204 deletes remain supported. Source types, changed-file lint/format, 131 focused tests and 19 child-process loopback HTTP scenarios pass, including actual fetch CLI persistence and unchanged seeded output hashes after rejected reads. [Group08 evidence](../../.planning/feature-hybrid-iteration-1/group-08/SUMMARY.md) records the source snapshot and command logs. Fresh independent review, normal-hook commit, publication and merge are pending with the coordinator; this is not a completed product milestone. The Group07 baseline is integrated through merged [PR #28](https://github.com/WPatryk/healthAsistant/pull/28); its earlier pending-delivery note above is retained as dated history.

## Group09 backfill reporting maintenance — 2026-10-18

Local ticket 11 is implemented and locally verified: historical fetches count fetched, skipped and failed weeks separately, list failed Monday dates, and exit unsuccessfully if any requested week fails. Successfully saved weeks remain reusable on the next run; an empty fetched week counts as fetched. Source types, a scoped type check for the new command tests, changed-file lint/format, 106 focused tests and six actual fetch-command scenarios pass. The existing broad test-fixture type failures remain assigned to Group15. [Group09 evidence](../../.planning/feature-hybrid-iteration-1/group-09/SUMMARY.md) records baseline reproduction, loopback HTTP runs, saved output and preservation hashes. Fresh independent review, normal-hook commit, publication and merge remain with the coordinator; this is not a completed product milestone. This work starts at integrated revision `003b62bbb1056f16218a975c1a103c8104c0a0b7`, which includes merged Group08 PR #29 and Group07 PR #28. Earlier delivery notes above remain dated history.

## Group13 local-calendar maintenance — 2026-10-19

Local ticket 17 is implemented and locally verified on `t3/validate-local-calendar-dates`, based on integrated `b6789e3c5d09c41cba305c460bee3e4c9666ae22` (including merged Group12 PR #33). CLI dates, fetch ranges, client week queries and derived calendar-day analysis use the existing validated local-date seam. Impossible dates and partial/fractional week counts reject before persistence; documented whole-week selectors and timestamp semantics remain supported. See [calendar guidance](../WEEKLY_STORAGE.md#calendar-dates-and-week-selectors) and [Group13 evidence](../../.planning/feature-hybrid-iteration-1/group-13/SUMMARY.md). Source types, new-calendar-test types, focused lint/format, 652 tests in 20 relevant files and 174 actual nutrition/analysis/loopback-fetch CLI scenarios pass under Europe/Budapest and America/New_York. Behaviour change: weekly CTL/ATL/TSB now includes activities on the target Sunday (Europe/Budapest) and on the first day of the 42-day window (America/New_York) that were previously dropped, so re-analysed weeks can differ from older saved reports; analysis validates only the date portion of an activity's `start_date_local`, so `not-a-date` now stops the analysis while an invalid time such as `T25:00:00` is still accepted; fetch only checks the field is a string. Rejected scenarios preserve seeded intake, raw data and reports. Broad fixture checking has the same 78 diagnostics as the parent revision and remains Group15 work. Fresh independent review, normal-hook full-suite run, commit, publication and merge remain with the coordinator; no new product milestone is claimed. Earlier records remain dated history.

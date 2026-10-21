# What remains and what to do next

Queue update, 2026-10-20: [the current roadmap](NEXT-BATCH-ROADMAP.md) now puts the separate architecture/domain/interaction design session before the daily-analysis implementation recommended below. Dev `a12f934` now contains integrated master `bd74c5e`; the earlier branch-lag observation below is historical. Use [the prepared design prompt](NEXT-BATCH-ARCHITECTURE-PROMPT.md) for the next conversation. Design decisions remain pending.

Checked 2026-10-20 against remote master `bd74c5edd11b6d08125749e80f7a0007d9e795c0`. No open PRs at this check. Inspected the integrated master worktree, not the older dev checkout. This is a read-only roadmap reconciliation, not a new implementation or full correctness/security audit. No tests or application runs were performed.

## Current position

- **Architecture repair batch: delivered.** All 18 groups/25 tickets merged. The tracking dashboard's15 verified/10 reported split concerns review/evidence closure, not remaining feature implementation.
- **Product iteration 1: complete in the task tracker.** Foundation, logging, Fitatu import, repository and scraper tests exist. Subsequent repair groups strengthened this implementation.
- **Product iteration 2: still to implement.** Ten tracker tasks cover nutrition analysis and a unified interactive terminal interface. Nutrition schemas, macro ratios, daily totals and weekly averages already exist; reuse them.
- **Product iteration 3: still to implement.** Ten tracker tasks cover the application API and web dashboard. No server/dashboard implementation, corresponding scripts or Express/React/Ink dependencies were found in the integrated tree. The HTML project-progress report is a tracking artifact, not the application dashboard.

The 20 remaining tracker entries are bookkeeping units, not20 equal-sized sessions. Do not calculate product completion from the 25 repair tickets or estimate calendar duration from the old January six-week plan.

## Recommended queue

| Order | Product outcome | Existing roadmap IDs | State / completion boundary |
| --- | --- | --- | --- |
| 1 — next | Explain one day's intake against explicit targets | 2.1, relevant 2.4 tests; minimal 2.5 command surface only if needed for real-run proof | Reuse totals/ratio helpers and analysis schema. Define score/flags and target source; show totals, ratios, target differences and traceable result. Test missing/invalid targets, zero intake and missing intake as distinct cases. |
| 2 | Explain a week's intake and changes | 2.2, relevant 2.4 tests, remaining 2.5 reports | Build on daily results; show logged-day coverage, weekly consistency, comparison to available previous week and a saved report. Missing days/prior week must not masquerade as zero consumption or no change. |
| 3 | Compare training with food intake | 2.3, remaining 2.4 tests and2.5 integration | Align same local dates using shipped weekly training storage and imported intake. Define supported energy estimates, provenance and missing-data behavior before scoring. Preserve coach-plan priority and avoid double-counting monthly manual logs. |
| 4 | Make existing workflows easier to operate | 2.6 menu,2.7 progress,2.8 formatting,2.9 command integration,2.10 release/polish | One terminal entry point for sync/import/analysis/reports, useful progress and clear errors; preserve existing script/noninteractive workflows. |
| 5 | Read saved data through a local API | 3.1 server,3.2 data endpoints,3.3 tests,3.5 serving | Expose validated week data and clear missing/corrupt-data errors, with real HTTP tests. Define the public data contract from completed analysis. |
| 6 | View training, food and recovery in the application | 3.6 frontend,3.7 overview,3.8 charts,3.9 nutrition/wellness views,3.10 integration/release | Week selection, summaries/charts, missing/error states and responsive screens backed by the actual API. |
| Scope decision | Trigger imports/sync from the web UI | 3.4 action endpoints | Roadmap says read-only MVP but also includes writes/jobs. Resolve this before API implementation; recommendation is read views first, then explicitly scoped write actions. This is proposed sequencing, not removal of the accepted task. |

This order is a recommendation grounded in the current roadmap. It keeps its numbered tasks and distinguishes partial task delivery: the first slice must not mark all 2.4/2.5 complete. Tests accompany each feature. This is not an authorization to implement or launch workers.

## Next implementation brief

**Daily nutrition analysis using imported intake and explicit targets.** Start with 2.1 and matching 2.4 tests, adding only the minimum supported command needed to demonstrate the result under 2.5. Keep weekly analysis, training-based calorie estimates, terminal redesign and web UI for later groups.

Before editing, resolve these contract gaps from existing project context or document a proposed rule: where typed targets come from; score/flag formulas and thresholds; zero target behavior; absent intake versus logged zero intake; optional fiber; valid local dates and output/error contract. Do not infer personal targets from prose, a schema's existence or outdated seasonal context. No new nutrition guidance or personal-data changes are authorized by this planning report.

Done means focused meaningful tests and source/test type checks pass; an actual supported command processes isolated synthetic intake/targets successfully, rejects invalid input and preserves existing data on rejection; docs/roadmap/tracker reflect exactly the delivered scope; fresh independent review passes under the applicable policy; normal-hook commit, push, PR registration and user merge request follow root AGENTS. Future implementation prompts must carry all these gates. Current master contains the prerequisites; default dev has separate application history.

## Separate closure work

Groups 04–06,13,16–18 retain tracking evidence/review gaps as recorded in `.planning/feature-hybrid-iteration-1/ticket-tracking/2026-10-20-refresh.md`. Recover saved logs/final mappings and eligible reviews in their implementation contexts. Missing records do not establish a product defect. Treat this as a closure queue alongside feature planning; an actual unresolved correctness finding would take priority.

Update current roadmap status alongside the next authorized implementation while preserving history. The hybrid plan's unchecked iteration 1 boxes conflict with the task tracker's complete status, and dated PhaseE notes still describe already merged work as pending. TECHNICAL_SPECS.md:172 also describes the obsolete single-week default import; the current CLI imports all represented weeks. These are documentation reconciliation items, not a reason to repeat delivered features.

## Later options, not the active queue

The historical PROJECT_ROADMAP.md section 6 preserves multi-week sync, Garmin/Strava integrations, scheduling, mobile app, workout classification, predictive analytics, real-time updates, collaboration, multi-athlete support and third-party API ideas. These are backlog proposals whose individual implementation state was not exhaustively audited here. No deadlines or old effort estimates are carried forward. Web dashboard/API overlap the active hybrid roadmap and must not be counted twice. No database migration or new integration is needed to begin nutrition analysis.

## Evidence reference

All paths below are relative to the integrated master worktree `C:/Users/wiecz/.t3/worktrees/healthAsistant/execution-revival-groups-14-18` at the pinned revision.

- `docs/planning/TASK_TRACKER.md:102`:10/10 iteration 1,0/10 iteration 2,0/10 iteration 3; detailed remaining tasks at 147 and 175.
- `docs/planning/HYBRID_IMPLEMENTATION_PLAN.md:413`: nutrition and terminal scope;681 onward: web scope, including read-only/write-action discrepancy at 3.4.
- `src/types/nutrition-types.ts:194`: analysis schemas exist. Helpers at 336, 356, 372 calculate ratios, totals and averages.
- `src/nutrition/fitatu-parser.ts:303`: daily and weekly import aggregation already implemented. `src/nutrition/nutrition-repository.ts:118`: weekly reads available.
- `src/nutrition/index.ts`: exports parser and repository; no analyzer implementation. Source inventory and package.json scripts/dependencies confirm no nutrition-analysis command, unified Ink app, API server or React dashboard.
- `docs/planning/TECHNICAL_SPECS.md:230`: daily/weekly/correlation output contracts; score fields have no accompanying implementation/formula in inspected nutrition code/spec section.
- `docs/planning/PROJECT_ROADMAP.md:3`: historical/superseded notice; section 6 retains aspirational backlog.
- `package.json`: current verification scripts. `.husky/pre-commit`: normal lint-staged, type checks and tests. Existing tests include nutrition types/parser/repository and import integration; no analyzer tests found.

Checked but unchanged: source/test/config, roadmap/tracker and historical plans. Only this advisory report and its HTML presentation were created. Full implementation plans and new ticket/group numbering are intentionally left for the selected next scope.

# Next-batch design package: Nutrition Insights

**Status (2026-10-21):** the user confirmed decisions D1–D33 and assumptions A1–A4, A6 and A7. A5 was withdrawn. **Independent review is CLEAR** (round 4, Codex gpt-6.1-sol, which also covers the D31–D33 changes; see [Review status](#review-status)). Research track R1 is closed (D34–D36).

**Implementation status (2026-10-22):** NI-01 (daily nutrition analysis), implemented following [FIRST-IMPLEMENTATION-PROMPT.md](FIRST-IMPLEMENTATION-PROMPT.md) with independent review CLEAR, is **merged**: [PR #45](https://github.com/WPatryk/healthAsistant/pull/45) merged into `dev` on 2026-10-22 (merge commit `8d95bc5`). NI-02 (weekly analysis and saved report), approved on 2026-10-22 with independent review CLEAR, is **merged**: [PR #47](https://github.com/WPatryk/healthAsistant/pull/47) merged into `dev` on 2026-10-22 (merge commit `10258ed`). NI-03 to NI-06 have not been approved or started.

**Design session:** 2026-10-20 to 2026-10-21, run from [NEXT-BATCH-ARCHITECTURE-PROMPT.md](../NEXT-BATCH-ARCHITECTURE-PROMPT.md). It was design-only: no changes to source, tests, config or personal data, and no commits, pushes or PRs.

**Baseline inspected:**
- Local `dev` was at `a12f9348d7f0ce3947b04c7f825b7faa1e9445c6`, which contains `origin/master` `bd74c5edd11b6d08125749e80f7a0007d9e795c0`.
- `origin/dev` is one commit ahead, at `c59fec9` (PR #43, docs-only). That commit adds the AGENTS.md "feature branch → dev → master" pipeline, which the implementation docs follow.
- The local checkout was not reset or switched.

**Publication update (2026-10-21):** the user authorized committing and pushing the documentation and preparing the [roadmap kickoff prompt](ROADMAP-KICKOFF-PROMPT.md). This supersedes the design session's publication restriction. Documentation publication is in progress; fresh validation and independent publication review are required before commit; results accompany the publication PR. Implementation remains inactive. Start NI-01 in a new conversation only after the docs merge into `dev` and the user invokes the kickoff.

## Package contents

| Document | Purpose |
|---|---|
| [CONTRACTS.md](CONTRACTS.md) | Inputs, result types, calculations, CLI/report/menu/API/dashboard contracts, changes to existing code |
| [IMPLEMENTATION-QUEUE.md](IMPLEMENTATION-QUEUE.md) | The six Nutrition Insights groups NI-01 to NI-06, their gates, open per-group decisions and deferrals |
| [FIRST-IMPLEMENTATION-PROMPT.md](FIRST-IMPLEMENTATION-PROMPT.md) | NI-01 prompt (executed 2026-10-22 through the kickoff; merged via [PR #45](https://github.com/WPatryk/healthAsistant/pull/45)) |
| [ROADMAP-KICKOFF-PROMPT.md](ROADMAP-KICKOFF-PROMPT.md) | New-conversation entry point for implementing the roadmap one approved group at a time |
| [DOCUMENTATION-IMPACT.md](DOCUMENTATION-IMPACT.md) | What was checked and updated in this session |
| [R1-FITATU-INTEGRATION.md](R1-FITATU-INTEGRATION.md) | Research on Fitatu integration routes and unofficial MCP servers, plus the user's decision (D34–D36) |
| [mockups.html](mockups.html) | Architecture alternatives, plus terminal and dashboard mock-ups (synthetic data) |
| [GLOSSARY.md](../../../GLOSSARY.md) | Domain language |
| [docs/adr/0001–0005](../../adr/) | Targets from plan files · single analysis core · status instead of score/advice · read-only dashboard · training comparison without energy estimates |

## Architecture in one picture

```
 nutrition:analyze CLI   assistant (Ink)   local API (Express, 127.0.0.1, GET)   dashboard (React+Vite)
          \                   |                    |                                   | (HTTP + types only)
           \                  |                    |                                   |
            +---------- src/analysis/index.ts ----+-------------------------------------+
            | analyzeDay · analyzeWeek · compareTraining · saveWeekReport · listWeeks · render |
            | AnalysisError · exitCodeFor · httpStatusFor        option: { root } only     |
            +---------------------------------------------------------------------------------+
               pure builders (day/week/training) · TOLERANCE record · strict date parser
               sources: nutrition log (validated) · nutrition plan (new schema)
                        · activities (publication-checked) · atomic report write
               files: data/nutrition/logs/<mon>_nutrition.json · data/nutrition/plans/week-<mon>.json
                      data/nutrition/logs/YYYY-MM.json (notice only) · data/training/analysis/<mon>_*.json
                      reports/nutrition/<mon>_nutrition-week-report.md
 commands/importFitatu()  (extracted for the menu; future reuse point for deferred task 3.4)
```

Expected outcomes such as *not logged*, *no target set*, *no logged days* and *previous week unavailable* come back as values. Only invalid input, broken files and I/O failures throw. Each consumer maps those errors to an exit code (2 or 1) or an HTTP status (400 or 500). The API also returns 404 when a week's file is missing.

## Decision log

All decisions below were confirmed by the user. Each was proposed as a recommendation with a stated default and then accepted. Dates are when the user answered.

| ID | Decision | Date |
|---|---|---|
| D1 | Slice 1 is daily analysis plus `nutrition:analyze --date`. It prints only and saves nothing. Weekly analysis and the saved report come in slice 2, and the training comparison in slice 3. Tests ship with each slice. | 2026-10-20 |
| D2 | Targets come from the nutritionist plan `week-<monday>.json`, read through a typed schema. Malformed plans are rejected. No plan, or no entry for a date, means *no target set*. Targets are never parsed from prose, and there are no overrides. ([ADR 0001](../../adr/0001-nutrition-targets-from-weekly-plan-files.md)) | 2026-10-20 |
| D3 | No 0–100 score. Each nutrient gets a status: under, on target or over. ([ADR 0003](../../adr/0003-status-and-observations-instead-of-score-and-advice.md)) | 2026-10-20 |
| D4 | A day with no rows is *not logged*, never zero. A day with rows is *logged*, with no claim that it is complete. Logged-zero days and completeness are deferred. | 2026-10-20 |
| D5 | The dashboard is read-only, localhost-only and has no login. Task 3.4 is deferred, with a revisit trigger. ([ADR 0004](../../adr/0004-read-only-local-dashboard-first.md)) | 2026-10-20 |
| D6 | Tolerance is ±10% for calories and each macro, and the boundary counts as on target. It is a code constant. | 2026-10-20 |
| D7 | Calories are the sum of meals. Macro shares use the 4/4/9 energy shares. When stored totals disagree with the meal sum by more than 1 kcal or 0.5 g, the meal sum wins and a warning is shown. | 2026-10-20 |
| D8 | Fiber is shown only if at least one meal recorded it; otherwise the day shows *fiber not recorded*. Fiber has no target. | 2026-10-20 |
| D9 | Only imported intake is analysed. Manual logs are never summed. (The one-line notice was later dropped by D31.) | 2026-10-20 |
| D10 | Exit code 0 means the day was analysed or is not logged. Exit 2 is a usage or date error. Exit 1 means a broken log or plan, or a duplicate plan date; nothing is written. Matching is by `date`. The repository validates on load. | 2026-10-20 |
| D11 | Weekly averages use logged days only, and the output shows "N of 7 days logged". A week with no logged days still exits 0. | 2026-10-20 |
| D12 | No weekly score. The week shows status counts, calorie min, max and SD, and the best and worst day by absolute calorie deviation. | 2026-10-20 |
| D13 | The previous week is compared with both weeks' logged-day counts and no minimum. If no previous week exists, it says *previous week unavailable*. | 2026-10-20 |
| D14 | The output gives factual observations only, never advice. | 2026-10-20 |
| D15 | `--week` writes `reports/nutrition/<monday>_nutrition-week-report.md` atomically. A rerun replaces the report and says so. A failed run leaves the old report in place. `--no-save` is available. | 2026-10-20 |
| D16 | The training comparison shows planned against recorded training plus intake against target, and flags presence mismatches only. ([ADR 0005](../../adr/0005-training-comparison-without-energy-estimates.md)) | 2026-10-20 |
| D17 | Energy expenditure estimates are deferred until stored data includes energy. Training load (TSS) is never converted to energy. | 2026-10-20 |
| D18 | The menu offers: analyse day, analyse week, import Fitatu, view reports, exit. It reuses the same code as the commands. Writes ask for confirmation. | 2026-10-20 |
| D19 | Dependencies are added per slice: Ink+React, then Express, then React+Vite. Nothing was installed during design. | 2026-10-20 |
| D20 | The API is read-only GET routes on localhost. Errors return 400, 404 or 500, and error bodies contain no file contents. | 2026-10-20 |
| D21 | Architecture: design B (facade) plus four inexpensive parts of C. ([ADR 0002](../../adr/0002-single-analysis-core-facade.md)) | 2026-10-21, after mock-ups |
| D22 | `--week` accepts a date, `last`, `current` or N, the same way `fitatu:import` does. | 2026-10-20 |
| D23 | A week with no logged days saves nothing and exits 0. | 2026-10-20 |
| D24 | A plan entry without a nutrition block makes the plan malformed (exit 1). A date with no entry means *no target set*. | 2026-10-20 |
| D25 | `/api/analysis` serves the stored intervals weekly analysis. There is no comparison endpoint. A missing file returns 404; an empty file returns 200 with `no_logged_days`. | 2026-10-20 |
| D26 | ~~An unreadable manual log produces a warning and the analysis continues.~~ Superseded by D31. | 2026-10-20 |
| D27–D30 | Test seams (see [below](#test-seams)). | 2026-10-21 |
| D31 | Analysis never reads the manual monthly log, because meal logging is moving to a Fitatu integration. A5 is withdrawn. | 2026-10-21 |
| D32 | A separate read-only research track, R1, covers the Fitatu integration, including unofficial or community MCP servers (see [below](#research-track-r1-fitatu-integration)). It runs in parallel with NI-01. | 2026-10-21 |
| D33 | Targets stay with the nutritionist plan (D2). Fitatu goals are reconsidered only if R1 shows they can be read and would serve better. | 2026-10-21 |
| D34–D36 | R1 outcome: no automated access to Fitatu (no community MCP servers, private API or scraping). The CSV export stays the primary route, and its convenience improvements are candidates only. The Health Connect field test was declined. See [R1](R1-FITATU-INTEGRATION.md#decision-2026-10-21). | 2026-10-21 |

The working log with full wording is in `.planning/next-batch-design/decisions.md`. That folder is gitignored scratch space.

## Assumptions

These rules fill gaps the decisions left open.

| ID | Rule | Status | Blocks |
|---|---|---|---|
| A1 | Results keep unrounded numbers. The display shows calories as integers, grams to one decimal place and percentages as integers. Status is computed before rounding. | **Confirmed 2026-10-21** | — |
| A2 | A 0 g macro target counts as on target only when intake is 0; otherwise it is over. The percentage deviation is blank. A calorie target must be greater than 0. | **Confirmed 2026-10-21** | — |
| A3 | Calorie spread uses the population SD (dividing by n). | **Confirmed 2026-10-21** | — |
| A4 | When the best or worst day is a tie, the earliest date wins. | **Confirmed 2026-10-21** | — |
| A5 | ~~Manual-log probe shapes~~ | **Withdrawn 2026-10-21** (D31: manual logs are not read) | — |
| A6 | Contradictions inside an imported log are handled as follows. A wrong `weekEnd`, or a meal whose `date` differs from its day's date, rejects the file (exit 1). A stored `mealCount` that differs from the number of meals is replaced by the meal count and produces a warning. A day entry with no meals counts as *not logged*. | **Confirmed 2026-10-21** | — |
| A7 | The weekly macro energy share is pooled: macro energy is summed across the logged days before taking shares, rather than averaging the daily percentages. Weekly fiber appears in the day table only, plus "fiber recorded on N of M logged days". | **Confirmed 2026-10-21** | — |

## Alternatives considered (Design It Twice)

Three fresh, read-only design subagents (Claude Opus, native Plan agents) each worked under a different constraint. All were launched on 2026-10-20.

| Alternative | Shape | Outcome |
|---|---|---|
| A: minimal interface | `openWorkspace(root).query({kind,…})` with a single dispatcher | Rejected. The query union grows into a catch-all, the conditional result types are awkward, and individual loaders can't be reused. |
| B: common-caller simplicity | Plain per-task functions with `root` as the only option | **Selected** as the base. |
| C: flexibility within scope | `createAnalysisService` with four source ports and `Outcome<T>` results | Mostly rejected. The ports would each have only one implementation, and every caller would carry error plumbing. Four parts were adopted: the per-nutrient tolerance record, reason codes, the extracted `importFitatu()` and the strict date parser. |

The comparison is shown in [mockups.html](mockups.html).

## Scenarios

All scenarios use synthetic data and describe the approved contract. They are not test results.

| # | Scenario | Synthetic input | Expected |
|---|---|---|---|
| S1 | Complete day with target | 3 meals; plan entry for the date | *Logged*, 3 meals. Calories are the meal sum. Status per nutrient. Exit 0. |
| S2 | Tolerance edges | Target 2000 kcal; intake 1800 / 2200 / 1799 / 2201 | On / on / under / over |
| S3 | Missing targets | Log present; no plan file, or no entry for the date | *Logged* with *no target set* (`no_plan_file` / `no_plan_entry`). Exit 0. |
| S4 | Missing intake | No week file, or no rows for the date | *Not logged* (`no_week_file` / `no_rows`), never 0. Exit 0. |
| S5 | Logged zero | Not representable from Fitatu | Unsupported (D4). No test fabricates it. |
| S6 | Invalid date | `--date 2026-02-30`, `--date foo`, `--date 2026-01-20T10:00Z`, flag missing | Exit 2 before any read |
| S7 | Fiber absent | No meal has `fiber_g` | *Fiber not recorded* |
| S8 | Fiber partial | One meal has `fiber_g` = 6 | Fiber 6 g |
| S9 | Inconsistent totals | Stored calories 5 kcal off the meal sum | Meal sum used, plus a `stored_totals_mismatch` warning. Exit 0. |
| S10 | Within rounding | Difference of 1 kcal or 0.5 g | No warning |
| S11 | Corrupt log | Invalid JSON, or a meal failing the schema | Error naming the file. Exit 1. All files byte-identical. |
| S11b | Contradictory log (A6) | (a) `weekEnd` ≠ `weekStart`+6; (b) meal `date` ≠ its day `date`; (c) `mealCount` 2 while 3 meals; (d) day entry with `meals: []` | (a)/(b) exit 1 naming file and field; (c) analysed with 3 meals plus a `stored_count_mismatch` warning; (d) *not logged* (`no_rows`) |
| S12 | Corrupt or duplicate plan | Malformed JSON, two entries for the same date, or an entry without `nutrition` | Error naming the file and field. Exit 1. |
| S13 | ~~Manual log~~ | Removed by D31 | Analysis never reads the monthly manual-log file. |
| S14 | Partial week | 5 of 7 logged, 4 with targets | Averages over 5. Counts over 4. Best and worst day shown. |
| S15 | No logged days | Week file missing or empty | "no logged days". Nothing saved. Exit 0. |
| S16 | Previous week unavailable | No prior file, or no logged days in it | *Previous week unavailable* |
| S17 | Previous week partial | 1 logged day in the prior week | Deltas shown with both counts |
| S18 | Report saved or replaced | `--week` twice | Saved, then "Replaced existing report" |
| S19 | Rejection preserves files | Existing report; corrupt log on rerun | Exit 1. Report byte-identical. No `.tmp` files left. |
| S20 | `--no-save` | `--week … --no-save` | Prints only. Writes nothing. |
| S23 | Report write fails after analysis | Existing report; analysis succeeds; the write or rename fails (unit test: fs operation injected into `writeFileAtomic`; real run: `reports/nutrition` is a regular file, so the write cannot proceed) | Exit 1, `io`. Unit test: the existing report is byte-identical and no `.tmp` is left. Real run: the occupying file is byte-identical and nothing else is created. |
| S24 | Calendar boundaries | Weeks spanning a year boundary (Mon 2025-12-29) and a DST change (week of 2026-03-23, `TZ=Europe/Warsaw`); `--week current` and `--week 1` with a pinned clock | Correct Monday and 7 dates; previous week resolves across the boundary |
| S21 | Training mismatch | Activity on an unplanned day; planned session with no activity | `recorded_not_planned` / `planned_not_recorded`. Missing durations, loads and out-of-week items get their outcomes once **O5** is decided (before NI-03). |
| S22 | API errors | Bad date; missing week; corrupt file | 400 / 404 / 500 with `fileType` only |

## Test seams

The user confirmed these on 2026-10-21 (D27–D30).

| Seam | Catches | Misses |
|---|---|---|
| **Facade** `analyzeDay/analyzeWeek/saveWeekReport(…, { root: tmp })` with synthetic files and hand-computed literal expectations | Rules, states, validation, warnings, atomic write and preservation (S1–S20) | Argument parsing, exit codes, terminal formatting |
| **Pure builders**, numeric edges only | Tolerance boundaries, zero targets, SD, ties, fiber | File handling |
| **CLI subprocess**: real `tsx` entry, temp cwd, pinned `TZ` (as in `tests/integration/nutrition/import-cli.test.ts`) | Exit codes 0/1/2, key output lines, byte-identical preservation, no temp files left | Interactive menu |
| **HTTP** (NI-05): app on port 0, built-in `fetch` | Status codes, bodies without paths, read-only routes | Browser rendering |
| **Menu** (NI-04): plain non-TTY mode in a subprocess plus `ink-testing-library` | Item wiring and confirmation prompts | Real terminal feel; covered by the real run |

Coverage: 85% for `src/analysis/**`, reported in each PR. It is not a gate for other folders.

Real runs invoke the real CLI entry through the repository's `tsx` (`node <repo>/node_modules/tsx/dist/cli.mjs <repo>/src/…`), with a temporary directory of synthetic data as the cwd. They never touch the real `data/`. Don't use `npm --prefix`: npm switches the cwd to the repo. `npm run … -- --help` shows the script is wired up.

## Research basis (training comparison)

Checked on 2026-10-20 with web search (secondary sources; no primary physiology papers were retrieved):

- **Gross cycling efficiency** is about 20–25%, so 1 kJ of mechanical work is roughly 1 kcal of food energy. Sources: [TrainerRoad](https://www.trainerroad.com/blog/?p=25777) and [Stages](https://stagescycling.com/en_au/content/what-it-means-watts-to-kjs-to-kcals).
- **TSS** is a unitless measure of intensity × duration. It is not an energy figure. Source: [TrainRight](https://trainright.com/training-stress-score-what-is-tss-for-cycling/).
- **intervals.icu `calories`** appear to be passed through from the recording app. Source: a [forum thread](https://forum.intervals.icu/t/download-all-activities-in-csv-format/599). The method is unknown and the claim is unverified.
- **Stored activity files**, checked locally by key names only, have no calories or joules fields.

Because of these limits, nothing in the design depends on an energy estimate (ADR 0005). This is software design, not medical advice.

## Deferred decisions

The [implementation queue § Deferred](IMPLEMENTATION-QUEUE.md#deferred-items-not-in-any-group) lists each deferred item with its revisit trigger. These per-group decisions don't block NI-01:

- O1: how the training comparison is surfaced (before NI-03)
- O2: the 2.7 progress scope (before NI-04)
- O3: release tag and GIF (NI-04)
- O4: chart library (NI-06)
- O5: training missing values and week alignment (before NI-03; CONTRACTS §1.4)
- R1: Fitatu integration research is closed (D34–D36; see below)

## Research track R1: Fitatu integration

The user decided on 2026-10-21 (D32) to choose how meals get from Fitatu into the weekly nutrition log. Today this is a manual CSV export. R1 is read-only research that ends in a recommendation for the user to decide on. It uses no credentials, makes no live-account writes and leaves production code untouched. It does not block NI-01, because the analysis reads only the stored weekly log, however that log was filled.

Options in scope:

- the current CSV export
- Fitatu's sync to Health Connect and Apple Health ([Fitatu help](https://www.fitatu.com/en/help/can-fitatu-sync-with-other-devices-and-apps)), and how that data can be exported
- any web-app or private API
- scraping
- **unofficial or community Fitatu MCP servers**
- writing our own MCP server on top of whichever route is chosen

Each option is assessed on:

- Fitatu terms of service
- authentication and credential handling
- available fields (per-meal kcal, macros and fiber; Fitatu goals, relevant to D33)
- reliability and maintenance
- privacy of personal health data, including third-party code that would handle credentials
- effort
- fit with the current weekly-log format

**Result (2026-10-21):** see [R1-FITATU-INTEGRATION.md](R1-FITATU-INTEGRATION.md). The user decided on 2026-10-21: CSV export stays the primary route, with no automated access because Fitatu's Terms appear to ban it. Health Connect was not tested. R1 is closed. An earlier quick search that reported "no published MCP server" is superseded: several unofficial servers exist.

## Review status

The package was written only by Anthropic models: Claude Opus 5.5 coordinated, and three Claude Opus design subagents contributed. Under the router's contributor-family rule, the eligible independent reviewer is Codex `gpt-6.1-sol`. Fable is excluded.

### Round 1: Codex gpt-6.1-sol (medium), 2026-10-21, T3 `clientRequestId` `nextbatch-design-review-r1`: **NOT CLEAR**

The review was static and read-only. Findings and responses:

| # | Severity | Finding | Response |
|---|---|---|---|
| 1 | Blocking | NI-01 removed `DailyNutritionAnalysisSchema`, but `WeeklyNutritionAnalysisSchema` embeds it, so type-checking would break. | **Fixed.** NI-01 leaves the old schemas alone. NI-02 removes the daily and weekly schemas together (queue, prompt, CONTRACTS §8). |
| 2 | Blocking | `npm --prefix <repo> run …` switches the working directory to the repo, so the "isolated" real run would read the real `data/`. | **Fixed.** Real runs now call `node <repo>/node_modules/tsx/dist/cli.mjs <repo>/src/…` with the synthetic directory as the working directory. `npm run … --help` is used only to show the script is wired up (prompt, queue gate 4, test seams). |
| 3 | Blocking | The manual-log container shape was undefined. | **Proposed A5** (CONTRACTS §1.3, S13 variants). Later withdrawn: the user decided to stop reading manual logs (D31). |
| 4 | Major | Contradictory meal dates, `weekEnd` and `mealCount` were unresolved, and calendar-boundary cases were missing. | **Proposed A6** (CONTRACTS §1.1). Added S11b and S24. A6 needs user confirmation and blocks NI-01. |
| 5 | Major | The training contract had no way to represent missing durations or loads. | **Gated.** Added open decision **O5**, which blocks NI-03. The training types are marked provisional (CONTRACTS §1.4). |
| 6 | Major | Weekly macro share (pooled or averaged) and weekly fiber were undefined. | **Proposed A7** (CONTRACTS §2.2 and the type change). It needs user confirmation and blocks NI-02. |
| 7 | Major | No test covered a report-write failure. | **Fixed.** Added S23: an injected fs failure in the unit test, plus a real run with `reports/nutrition` occupied by a file. Added to NI-02 acceptance and real runs. |
| 8 | Major | Training publication failures, week alignment and storage-path root awareness were unspecified. | **Fixed or gated.** Pending and hash-mismatch states map to `invalid_file`. A root-aware storage option is now required (NI-03, or NI-05 if it lands first). Alignment rules are part of O5. |
| 9 | Major | The queue allowed the iteration-2 release without NI-03, and 3.5's placeholder had no owner to replace it. | **Fixed.** The release step (2.10) requires NI-03 to be merged. NI-06 completes 3.5. |
| 10 | Minor | The glossary held implementation and storage details. | **Fixed.** The manual log, logged zero, weekly report and energy expenditure entries were rewritten. |

### Round 2: Codex gpt-6.1-sol (medium), 2026-10-21, T3 `clientRequestId` `nextbatch-design-review-r2`: **CLEAR**

This round received the original brief, the user's answers, the round 1 findings and the responses above. It confirmed that findings 1, 2, 7, 9 and 10 are resolved. Findings 3, 4, 5 and 6 are correctly gated behind A5, A6, O5 and A7, and finding 8 is resolved, with alignment gated behind O5. No blocking or major issues remain for NI-01. Three minor findings were applied after the round. They are wording-only changes, so no re-review was run:

| # | Minor finding | Response |
|---|---|---|
| 1 | The NI-01 prompt omitted the day-level parts of S24. | Added the year-boundary and Europe/Warsaw daylight-saving week lookup to the facade tests in prompt step 2. |
| 2 | The tracker assigned all of task 3.5 to NI-05. | The tracker now says NI-05 adds the placeholder route and NI-06 completes it. |
| 3 | The documentation-impact record predated the review fixes. | Updated to separate A1–A4 (confirmed) from A5–A7 (proposed) and to list O5. |

### Round 3 (changes since round 2: D31–D33): Codex gpt-6.1-sol (medium), 2026-10-21, T3 `clientRequestId` `nextbatch-design-review-r3`: **NOT CLEAR**

The reviewer found these parts consistent:
- the contract and type changes
- the NI-01 scope, prompt, queue and acceptance criteria
- the scope of R1 and the fact that it doesn't block NI-01
- D33

| # | Severity | Finding | Response |
|---|---|---|---|
| 1 | Major | `mockups.html` still showed the monthly manual log as an input to the recommended architecture, plus a manual-entry notice in the terminal mock-up. | **Fixed.** Both are removed and a note about D31 is added. The rejected design C's mention of manual logs is labelled as historical. |
| 2 | Minor | Two rows in `DOCUMENTATION-IMPACT.md` still listed withdrawn or confirmed assumptions as open gates. | **Fixed.** The rows now say D1–D33, A5 withdrawn, A6 and A7 confirmed, and only re-review and execution approval pending. |

### Round 4: Codex gpt-6.1-sol (medium), 2026-10-21, T3 `clientRequestId` `nextbatch-design-review-r4`: **CLEAR**

The reviewer confirmed both round 3 fixes. A final check of the whole package found nothing still in scope for the manual-log probe, A5 or S13, and no conflicting readiness statuses. NI-01 now has one remaining start condition: the user's explicit approval to run it.

## Next action

Both steps below are done (2026-10-22): PR #44 merged into `dev` and NI-01 was invoked. They are kept as the 2026-10-21 plan.

1. Complete the authorized documentation publication and ask the user to merge its PR into `dev`.
2. Use [ROADMAP-KICKOFF-PROMPT.md](ROADMAP-KICKOFF-PROMPT.md) in a new implementation conversation with an explicit NI-01 invocation. Later groups retain their own approval and dependency gates.

The 2026-10-21 publication authorization covers documentation only; no implementation had started then. NI-01 status: see the implementation status at the top of this file.

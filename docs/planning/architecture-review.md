# Whole-project fix-first architecture review — 2026-10-17

Phase A is committed as a731399eacee877ead3a9759d83d1a083b901181. Phase B contains 27 ranked issues across all nine areas; source fixes are proposals only. Fable is excluded by the user's resumed-session instruction. Report gate: **CLEAR**.

HTML: .planning/feature-hybrid-iteration-1/2026-10-17-architecture-review.html

## Review basis and limits

Reviewed the current checkout, the walkthrough and its glossary, and the authoritative hybrid plan plus task tracker. Iteration 2 is nutrition analysis; the older project plan and roadmap sections 1–5 and 8 are superseded. Ranked impact on today's coach-plan → sync → fetch → analysis → nutrition loop, then the smallest fix that removes the problem. Actual destructive writes rank ahead of reports, then consolidation. All estimates include focused regression coverage and are engineering estimates, not promises.

No production, test, config or data files changed. No installs, live requests, pushes, PRs or posted comments. Three Codex/high evidence walks supported the main synthesis; all gate reviews used fresh read-only gpt-6.1-sol/high/standard. Synthetic probes used in-memory inputs and mocked transport/logging, not the athlete's live accounts. No new coverage run was performed. Browser selectors/current remote behavior remain unverified.

Validation: root no-emit type check passed; repository lint failed with the existing 113 errors and 53 warnings; commit 1's normal hook passed all 843 tests in 27 files. A test-inclusive no-emit check failed on existing fixture/type drift. The lint failure is a finding, not a hook failure.

## Walkthrough Section 5 lead table

| Lead | Verdict | Re-verified evidence / disposition |
| --- | --- | --- |
| B1 — no-headless | confirmed | src/intervals/sync/import-and-sync.ts:74 sets false correctly, but :193 uses options.headless \|\| true. Below the three calendar-integrity findings. |
| B2 — fitness history | confirmed | src/intervals/analyze-week.ts:136,166 supplies only the target week to a function requiring prior history. Ranked in 3.1. |
| B3 — previous-week load | confirmed | src/intervals/analyze-week.ts:174 passes 0; analyze-training.ts:265 returns zero change. Same missing-input fix as 3.1. |
| B4 — sport load buckets | confirmed | src/intervals/plan-comparison/load-comparison.ts:62,67 uses category, while mapper.ts:218 separates WORKOUT from sport type. Ranked 3.3. |
| B5 — personal titles | confirmed | src/intervals/sync/mapper.ts:39–40 contains exact personal-title mapping keys. Lower priority than demonstrated sync corruption. |
| Smaller — scrape hint | confirmed | src/intervals/sync/sync-week.ts:71 recommends --date; trainingpeaks-scraper.ts:302,317 reads the date as a positional argument. |
| Smaller — URL defaults | confirmed | credentials.ts:24–25 uses app.; .env.example:9–10 uses www.; config/trainingpeaks.json.template:4–5 uses home. No claim about current redirects. |
| Smaller — DATA_DIR | confirmed | .env.example:14 advertises it; src/utils/config.ts:29 fixes data paths; rg finds no environment-variable consumption. Unranked fourth storage candidate. |
| A1 — missing output directories | confirmed, narrowed | All four named directories are absent; scripts/init-directories.sh:10–12 creates only plans, nutrition root and screenshots. Missing bootstrap is not proof that an agent cannot create a directory. |
| A2 — bad prompt targets | confirmed | agents/tools/import-trainer-plan.md:73,330 and agents/roles/training-analyst.md:372,376 retain pre-existing nonexistent paths. Ranked 8.1. |
| A3 — missing integration | confirmed, narrowed | rg for intervals:sync, tp:import-and-sync and fitatu:import under agents returns no matches. Update existing prompts; new command files are unnecessary. Ranked 8.3. |
| A4 — training repositories | confirmed, narrowed | Activity/wellness classes have only definition/test references. Nutrition import uses its repository at import-cli.ts:16,236. Ranked 2.3. |
| A4 — saveAIInsights invocation | confirmed, narrowed | No automatic production caller; the analyst explicitly invokes the exported function. The manual handoff alone does not establish dead code. |
| C1 — phase context | confirmed | agents/context/current-phase.md:5–8 and shared-context.md:10–11 conflict and reference expired context. Ranked 8.2; requires current user information to fix. |
| C2 — active rehab wording | confirmed as wording drift | medical-trainer.md:3, strength-coach.md:36,55 and triathlon-coach.md:86–89 still give rehab-oriented operative instructions. Required context says fully cleared; no unsafe agent run was observed. |
| C3 — imposed dietary restrictions | dropped (evidence) | cook.md:17 and nutritionist.md:18 require the profile. Vegetarian examples and lactose-specific sections do not prove an unrestricted user receives restrictions. |
| C4 — memory provenance | confirmed as unverified | data/shared/agent-memory.json:3 has a placeholder date; entries at :16,33 have no per-entry confirmation/source. No individual memory is declared false and no private entry is reproduced. |
| T1 — lint failures | confirmed | npm run lint exits 1 with 113 errors, 53 warnings; the errors are in the two cited report test files. Staged-only lint explains the green unrelated commit. Ranked 7.2. |
| T2 — reserved-name junk | confirmed | Node lstat confirms the nul entry is a regular 28-byte file under training analysis; git check-ignore identifies the existing ignore rule. Not deleted. |
| T2 — temporary cwd file | dropped (evidence) | Node lstat of tmpclaude-26af-cwd returns ENOENT in this checkout. |
| T3 — leftover branches | confirmed, narrowed | The two local branches are absent; remote-tracking refs remain. Stable patch IDs match squashes 2e06811 and a651417. Cleanup only, no lost work established; no network used. |
| Docs — README test count | confirmed | README.md:151,155 still says 605 tests / 63.15% coverage. Commit-1 hook ran 843 tests; coverage was not remeasured in this run. |
| Docs — old project plan | confirmed | .planning/dev/PROJECT_PLAN.md:4,70–72 remains active-labelled and includes dropped scraper/upload work. Ranked 9.3. |
| Docs — old roadmap sections | confirmed | .planning/dev/PROJECT_ROADMAP.md:79–80,293–294,432 has outdated coverage/iteration claims; section 6 backlog remains useful. Ranked 9.3. |
| Docs — hybrid roadmap authority | confirmed | .planning/dev/TASK_TRACKER.md:12–14,58–62 confirms iteration 1 complete and nutrition analysis next. Original unchecked plan deliverables are specifications, not proof of missing implementation. |
| Docs — technical specs | confirmed for future design, qualified | .planning/dev/TECHNICAL_SPECS.md supports iterations 2–3, but :186 shows a parser returning MealEntry[] rather than the shipped result object. Its storage suffix at :212 agrees with code. |
| Additional — walkthrough weekly recipe | confirmed | .planning/feature-hybrid-iteration-1/PROJECT_WALKTHROUGH.md:68 combines analysis with --compare; analyze-week.ts:299–310 only reads existing analyses on that branch. Document separate analysis then comparison. The agent workflow already runs normal analysis separately at :62; do not blame it. |

## Ranked issues — 9 areas × 3

Evidence excerpts describe the cited code; the offline probe outcomes are observations, not invented expectations.

| ID / area | Kind | Issue / impact | Evidence | Smallest fix | Effort | Rank reason |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 intervals.icu client | bug | Reject malformed responses before caching — A synthetic activity with training load as text was returned as text; two reads made one mocked HTTP call, proving invalid data was cached. | src/clients/intervals-client.ts:252 — schema.parse(json) is caught; line 259 returns json as T; line 269 caches it. | Reject incompatible response fields before caching, with schemas limited to the fields callers actually require. | 2–3 hours | Normal weekly reads use this path; the fourth candidate, stale wellness cache after writes, has no production write caller. |
| 1.2 intervals.icu client | deepening | Give retries one owner — An offline 429 probe made nine HTTP attempts and ended with a plain Error without status. | src/clients/intervals-client.ts:144 — The 429 branch waits and continues without retaining the error; line 187 throws a generic fallback. src/intervals/fetch-week-data.ts:173 — withRetry adds a second retry budget around the client. | Keep one retry policy in the client, preserve its final structured error, and remove the fetcher’s duplicate retry loop. | 3–4 hours | Repeated reads already exercise this policy; the fourth candidate’s wellness-cache invalidation requires an unused write path. |
| 1.3 intervals.icu client | bug | Bound every remote request — The weekly command has no application-defined deadline or cancellation for a stalled response; Node’s underlying timeouts still exist. | src/clients/intervals-client.ts:227 — GET fetch options have no signal; the same omission occurs at POST 285, PUT 321 and DELETE 357. | Apply a named application request deadline to all HTTP operations and preserve timeout failures through the retry policy. | 2–3 hours | Every production fetch and sync needs bounded requests; the fourth candidate concerns wellness writes with no production caller. |
| 2.1 Fetch + storage | bug | Make failed backfills fail visibly — A synthetic one-week 401 printed both “failed” and “Weeks fetched: 1”, then resolved successfully. | src/intervals/fetch-week-data.ts:309 — Per-week errors are caught and ignored; line 321 always prints completion and line 323 counts totalWeeks - skipped as fetched. | Track failed weeks separately, show their dates, and return failure when any requested week fails. | 1–2 hours | A false successful history rebuild blocks recovery of the weekly loop; the fourth candidate is the unsupported DATA_DIR setting. |
| 2.2 Fetch + storage | bug | Publish complete weekly snapshots — A forced refresh interrupted after the first write can leave new wellness alongside old activity/event data; the next fetch can skip that mixed set. Source-proven failure path, without a disk-interruption experiment. | src/intervals/fetch-week-data.ts:246 — Wellness, activities and events are overwritten sequentially; line 166 checks only the three filenames exist. | Stage all outputs, invalidate the old generation before publishing, and make reuse/read checks require a completed generation. | 3–5 hours | Mixed-generation input corrupts present analysis; the fourth candidate only advertises an unsupported location setting. |
| 2.3 Fetch + storage | deepening | Put real persistence behind one exercised seam — Repository coverage currently protects a different implementation from the weekly loop. Keep snapshot publication (2.2) a separate concrete correctness fix. | src/intervals/fetch-week-data.ts:84 — Production save helpers own the actual writes through line 152. src/repositories/activity-repository.ts:52 — This storage class and wellness-repository.ts:52 are referenced by tests, not production. src/intervals/analyze-training.ts:313 — Analysis reads through its own loader; analyze-wellness.ts:198 has another. | Consolidate the real training-week readers and writers in one storage module, then retire the unused repository implementations. | 1 working day | It removes the split between tested and executed persistence before nutrition adds another reader; fourth is DATA_DIR documentation drift. |
| 3.1 Analysis engine | bug | Load the history that fitness calculations require — The historical window is filled with artificial zero-load days when only the target week is supplied; previous-week change is always zero. B2 and B3 share this missing-input fix. | src/intervals/analyze-week.ts:136 — Only the target activity file is loaded; line 166 passes it to calculateFitnessWithHistory and line 174 passes previous load as 0. src/intervals/calculate-fitness.ts:150 — The function expects historical activities and starts 42 days before the target week. src/intervals/analyze-training.ts:265 — A nonpositive previousWeekLoad forces the reported weekly load change to zero. | Load preceding activity weeks and derive the previous week’s load before calling the existing calculators, making missing history explicit. | 2–4 hours | This corrupts CTL/ATL/TSB and load-change inputs to every weekly review; fourth is the heuristic HRV coefficient presented as correlation. |
| 3.2 Analysis engine | bug | Require compatible sports before matching sessions — Same-day workouts of different sports can pass the score threshold when duration and load agree. This is a source-proven score path, not a recorded athlete incident. | src/intervals/plan-comparison/workout-matching.ts:130 — A score of at least 50 is accepted. src/intervals/plan-comparison/workout-matching.ts:154 — Sport contributes zero on mismatch, but exact duration at 166 and load at 205 can still contribute 30 each. | Reject incompatible sport pairs before comparing duration and load, retaining the existing explicit indoor/outdoor compatibility cases. | 1–2 hours | False completion changes coach-plan adherence; fourth changes recovery interpretation rather than the underlying match result. |
| 3.3 Analysis engine | bug | Compare sport with sport in load buckets — Planned WORKOUT and actual Ride/Run/Swim do not meet in the same bucket, even when the individual session matcher uses the correct type. | src/intervals/plan-comparison/load-comparison.ts:62 — Planned buckets use w.category; line 67 filters that category, while actual buckets use a.type. src/intervals/sync/mapper.ts:218 — Synced events set category WORKOUT and carry the actual sport separately in type. | Use the planned event’s sport type with the same normalization applied to actual activities. | 45–90 minutes | Routine per-sport totals are split into incomparable buckets; fourth is the heuristic HRV correlation label, which needs a separate honest-label correction. |
| 4.1 TrainingPeaks scrape + sync | bug | Stop matching unrelated calendar events by position — An offline new coach run matched a manually created gym event. With auto-update enabled, that unrelated event is the update target. | src/intervals/sync/conflict-resolver.ts:58 — All same-date events are candidates; lines 75–77 return sameDate[workoutIndex] without identity agreement. src/intervals/sync/sync-week.ts:285 — Auto-update selects update and line 296 writes into the matched event ID. | Remove positional fallback and create a new event when neither external ID nor an explicitly accepted identity match exists. | 1–2 hours | It can overwrite unrelated calendar data; fourth is fallback sport inference misclassifying a title. |
| 4.2 TrainingPeaks scrape + sync | bug | Keep unreadable and empty days out of sync — An in-memory date-only placeholder mapped to an Other Workout with a sync external ID. Live page behavior was not checked. | src/scrapers/pages/CalendarPage.ts:75 — Week verification failure is swallowed; lines 109–122 return an empty list for unreadable day content. src/scrapers/trainingpeaks-scraper.ts:217 — An empty workout list creates a date-only placeholder. src/intervals/sync/mapper.ts:174 — Missing discipline falls back to Other; lines 216–224 construct a real WORKOUT event. | Fail when the requested calendar day cannot be read and omit confirmed empty days from the sync workout list. | 1–2 hours | It can invent sessions across the whole week, including real rest days; fourth affects sport inference for particular titles. |
| 4.3 TrainingPeaks scrape + sync | bug | Sync changed coach instructions — Changing only notes or zones still returns identical, leaving the prior instructions on the calendar. | src/intervals/sync/conflict-resolver.ts:150 — Identity comparison checks name, moving_time and type only. src/intervals/sync/mapper.ts:187 — Coach notes and zones enter the mapped description. src/intervals/sync/sync-week.ts:274 — An identical verdict skips the update. | Include the complete mapped description and managed tags when deciding whether a synced event is unchanged. | 45–90 minutes | Ordinary reruns lose real coach changes; fourth needs missing discipline and a problematic inferred title. |
| 5.1 Nutrition (Fitatu) | bug | Protect existing nutrition from empty selections — A valid CSV outside the requested week produces empty days, zero meals and zero averages, which the CLI still saves. | src/nutrition/import-cli.ts:185 — The nonempty check happens before week filtering at 218; lines 239–243 only warn before saving. src/nutrition/nutrition-repository.ts:97 — writeFileSync replaces the selected week’s existing file. | Abort before saving when the selected week contains no valid entries. | 30–60 minutes | It can replace valid stored intake with empty data; fourth is acceptance of impossible source dates. |
| 5.2 Nutrition (Fitatu) | bug | Import every week in a normal CSV export — A synthetic two-week CSV parsed both rows but produced only the oldest week’s entry in the saved weekly object. | src/nutrition/import-cli.ts:199 — Default selection uses dateRange.oldest and constructs one week at line 218. src/nutrition/fitatu-parser.ts:316 — createWeeklyNutrition filters entries to the selected week at line 331. | When no week is explicitly selected, group entries by calendar week and save every represented week. | 2–3 hours | Valid multi-week exports routinely lose later data; fourth needs malformed date text. |
| 5.3 Nutrition (Fitatu) | bug | Reject invalid intake numbers instead of inventing zeroes — An offline BAD calorie cell was accepted as zero with no skipped row. Missing headers can follow the same fallback. | src/nutrition/fitatu-parser.ts:92 — Missing or invalid values become zero; line 98 uses permissive parseFloat. src/nutrition/fitatu-parser.ts:197 — Absent numeric columns get empty-string defaults before row validation. | Validate required numeric columns and complete numeric strings, sending malformed rows through the existing error path. | 1–2 hours | Silent zero calories corrupt the next analysis with normal dates; fourth needs an impossible calendar date. |
| 6.1 Shared utils + CLI | bug | Parse compound durations before minute fragments — An offline parseDuration("1h 30min") returned 30, dropping its hour. | src/utils/date-helpers.ts:256 — Minutes-only matching runs before the hours-and-minutes form at line 262. src/scrapers/trainingpeaks-scraper.ts:138 — Parsed duration becomes the coach workout duration. | Check the complete hours-and-minutes form before accepting a minutes-only match. | 30–45 minutes | It changes stored and synced session duration; fourth is display-only rollover to 1:60. |
| 6.2 Shared utils + CLI | bug | Reject incomplete week values and impossible dates — Offline probes accepted 2026-02-30 as March 2, and accepted 2garbage and 1.9 as week counts. | src/utils/cli-helpers.ts:34 — new Date accepts normalized impossible dates; line 53 uses partial parseInt for week counts. | Require complete input matches, verify calendar components, and accept only nonnegative whole week counts. | 1–2 hours | It selects the data a command reads or syncs; fourth merely misformats an hour display. |
| 6.3 Shared utils + CLI | bug | Keep date-only inputs in one calendar convention — With America/New_York, an offline 2026-10-12 input selected 2026-10-05. This specific failure does not occur in the user’s current timezone. | src/utils/cli-helpers.ts:34 — Date-only input is parsed as UTC, then date-helpers.ts:64–69 uses local calendar getters. src/clients/intervals-client.ts:639 — The client repeats date-only construction before local week calculations. | Use one local calendar-date parser consistently for date-only inputs and week calculations. | 2–3 hours | Conditional wrong-week operations beat the fourth candidate’s display-only rollover; lower local priority because Budapest does not reproduce this shift. |
| 7.1 Tests + tooling | bug | Type-check the test contracts too — The normal type check passes, but the read-only test-inclusive configuration exits 1; Vitest’s transpilation still lets the current suite pass. | tsconfig.json:51 — Only src/**/*.ts is included, and tests are explicitly excluded at line 57. tests/unit/intervals/analyze-week.test.ts:15 — RecoveryAnalysis is imported from a module that does not export it. tests/unit/intervals/save-ai-insights.test.ts:41 — well_recovered and the optimal value at line 52 do not match their declared unions. | Repair the invalid test fixtures and add a test-inclusive no-emit TypeScript check to the quality gate. | 3–5 hours | Actual invalid fixture contracts beat fourth-place saved-browser-fixture coverage. |
| 7.2 Tests + tooling | debt | Restore a clean lint baseline — npm run lint reports 113 errors and 53 warnings; the errors are confined to these two files, so unrelated commits can still pass staged lint. | tests/unit/intervals/generate-recovery-summary.test.ts:95 — Captured filesystem calls are read through an any cast. tests/unit/intervals/save-ai-insights.test.ts:173 — Filesystem mocks are cast to any. .husky/pre-commit:5 — The hook runs lint-staged rather than repository-wide lint. | Use vi.mocked and typed captured write arguments in the two failing test files. | 1–2 hours | A reproducibly failing baseline beats fourth-place additional browser fixture coverage. |
| 7.3 Tests + tooling | debt | Exercise the weekly orchestration in one offline test — The green helper tests do not cover the wiring that supplies one week and zero previous load. | tests/unit/intervals/analyze-week.test.ts:147 — The imported functions at lines 147–161 are comparison helpers; no suite invokes analyzeWeek. src/intervals/analyze-week.ts:136 — History is lost in the orchestration, not in the independently tested calculator. | Once the history bug is fixed, invoke exported analyzeWeek with pinned multi-week inputs and assert the persisted fitness and previous-week totals. | 2–3 hours | It guards demonstrated weekly-loop bugs; fourth-place DOM-fixture coverage mainly protects scraper selectors. |
| 8.1 AI-agent layer | drift | Point executable prompt instructions at real files — The migration deliberately retained these pre-existing bad targets under the amended stability exception. | agents/tools/import-trainer-plan.md:73 — Execution paths use /home/user/healthAsistant; line 330 names nonexistent scripts/scrapers files. agents/roles/training-analyst.md:372 — The insights command names scripts/intervals/save-ai-insights.ts; line 376 imports ../interfaces/ai-insights-types.js. | Resolve commands from the repository root and replace obsolete executable/type paths with their actual src targets. | 30–45 minutes | These instructions fail in the present checkout; fourth is missing first-run output-directory bootstrap. |
| 8.2 AI-agent layer | drift | Use one dated current-phase record — The current request can feed mutually incompatible season assumptions into training and nutrition advice; no replacement season is invented here. | agents/context/current-phase.md:5 — Off-season context targets April 2026. agents/context/shared-context.md:10 — Shared context instead declares In-Season / Competition Phase. agents/roles/nutritionist.md:19 — Both conflicting records are mandatory inputs. | Refresh the phase from user-confirmed current information, date it once, and reference that authoritative record elsewhere. | 30–60 minutes plus user input | Contradictory mandatory inputs affect normal planning; fourth-place missing output folders can be created on demand. |
| 8.3 AI-agent layer | drift | Connect existing prompts to shipped sync and CSV import — The package exposes sync and CSV import, but entering through the prompts does not reach those paths. No extra prompt is required. | agents/tools/import-trainer-plan.md:82 — The automatic path only scrapes. agents/tools/log-meal.md:28 — Manual nutrition entries use a separate monthly shape. agents/roles/nutritionist.md:15 — Required reading omits imported nutrition logs; rg of agents finds no shipped sync or Fitatu import command. | Update the existing prompts to use shipped sync/import commands and identify how weekly imported intake relates to manual entries. | 1–2 hours | It reconnects current capabilities and prepares nutrition analysis; fourth is bootstrap for optional output folders. |
| 9.1 Documentation | drift | Document the automation flags the combined CLI supports — The unattended weekly-import example is not runnable as written. | README.md:106 — The combined import-and-sync example passes --auto-update. src/intervals/sync/import-and-sync.ts:49 — Its option declaration through line 74 has no auto-update option; standalone sync cli.ts:56 does. | Replace the example with supported scrape plus standalone sync --auto-update, or describe the combined command’s interactive behavior. | 15–30 minutes | An advertised command fails at parsing; fourth is the missing secondary scraper setup guide. |
| 9.2 Documentation | drift | Name the weekly nutrition file correctly — A successful import writes a different filename from the one future readers are told to find. | docs/README.md:559 — The guide names YYYY-MM-DD_weekly-nutrition.json. src/nutrition/nutrition-repository.ts:51 — The importer writes weekStart plus _nutrition.json. | Change the nutrition guide to the repository’s _nutrition.json convention. | 10–15 minutes | This is the data handoff needed by iteration 2; fourth-place obsolete setup links have usable adjacent configuration instructions. |
| 9.3 Documentation | drift | Mark the superseded plans at their entry points — The review brief selects the authoritative roadmap, but the plans themselves still invite readers to follow older goals. | .planning/dev/PROJECT_PLAN.md:4 — The old plan still says Active Development and proposes a Fitatu scraper at lines 70–72. .planning/dev/PROJECT_ROADMAP.md:432 — The old iteration sequence defines iteration 1 as sync. .planning/dev/TASK_TRACKER.md:12 — The current tracker instead records foundation plus Fitatu complete and nutrition analysis next. | Add superseded notices pointing to the hybrid plan and tracker, retaining the roadmap’s useful section 6 backlog. | 30–45 minutes | Contradictory next-work instructions can send iteration 2 back into shipped or dropped work; fourth is a missing optional setup guide. |

## Cross-area Top 5 fix-first

1. **4.1 — Stop matching unrelated calendar events by position** (1–2 hours). Protect unrelated calendar entries first: removing the fallback prevents writes to an event whose identity was never established.
2. **5.1 — Protect existing nutrition from empty selections** (30–60 minutes). A small pre-save guard protects existing intake from being replaced by an empty selection.
3. **4.2 — Keep unreadable and empty days out of sync** (1–2 hours). Stop inventing sessions on rest days or after failed calendar reads, before refreshing the next coach week.
4. **3.1 — Load the history that fitness calculations require** (2–4 hours). Repair the history inputs behind CTL/ATL/TSB and weekly load change before trusting the next recovery report.
5. **5.2 — Import every week in a normal CSV export** (2–3 hours). Preserve valid multi-week intake before building nutrition trends and training-to-fueling comparisons.

Top recommendation: **Stop matching unrelated calendar events by position**. It prevents a write into an unrelated calendar event with a small matching-policy correction. Fix first; do not build a larger sync framework.

## Lower-ranked candidates and counterevidence

| Area | Actual fourth candidate | Evidence / why lower |
| --- | --- | --- |
| 1 | Wellness cache after writes | intervals-client.ts updateWellness has no production caller; event reads explicitly disable cache at :541. |
| 2 | Unsupported DATA_DIR setting | .env.example:14 advertises a setting not consumed by src/utils/config.ts:29. |
| 3 | Heuristic coefficient labelled correlation | analyze-recovery.ts:117–125 selects fixed coefficients from load/trend; generate-recovery-summary.ts:277 labels them correlation. Worth correcting, below core fitness/matching errors. |
| 4 | Fallback title sport inference | trainingpeaks-scraper.ts:59–60 uses unrestricted nn/rr substrings; an offline Running title inferred Swim. B1’s ignored flag is also real but below calendar corruption. |
| 5 | Impossible source dates | fitatu-parser.ts:51–59 formats date components; nutrition-types.ts:47 checks date shape only. |
| 6 | Hour display rollover | date-helpers.ts:333–336 can show 1:60; current training callers round hours first. |
| 7 | Saved TrainingPeaks DOM fixture | calendar-page.test.ts:254–265 routes selectors into invented locators; there is no saved browser DOM fixture. |
| 8 | Missing optional output bootstrap | scripts/init-directories.sh:10–12 omits four prompt output folders; this is incomplete setup, not proof an agent cannot create them. |
| 9 | Obsolete secondary setup links | docs/README.md:55,161 links nonexistent scripts/scrapers/README.md; adjacent configuration instructions are still usable. |

The walkthrough's combined analysis/comparison recipe is an additional confirmed documentation error outside the area-9 path set; normal analysis and comparison must be separate commands. The existing weekly agent workflow already does that correctly. No live medical guidance or replacement personal context was generated.

## Complexity lens — areas 3 and 4

Existing ESLint, command-line complexity reporting threshold 10; no config change and no repository threshold exists. These are tool-reported CC values. No refactor was performed, so there is no claimed after measurement. High CC supports investigation but does not outrank the concrete integrity failures.

| Function | Location | CC |
| --- | --- | --- |
| inferDiscipline | src/scrapers/trainingpeaks-scraper.ts:44 | 42 |
| generateRecoveryInsights | src/intervals/analyze-recovery.ts:506 | 32 |
| detectRedFlags | src/intervals/analyze-recovery.ts:270 | 23 |
| detectLifestyleContext | src/intervals/analyze-recovery.ts:619 | 19 |
| generateRecoveryRecommendations | src/intervals/analyze-recovery.ts:422 | 18 |
| analyzeWeek | src/intervals/analyze-week.ts:99 | 15 |
| scoreMatch | src/intervals/plan-comparison/workout-matching.ts:145 | 14 |
| determineOverallRecoveryStatus | src/intervals/analyze-recovery.ts:387 | 13 |
| processWorkout | src/intervals/sync/sync-week.ts:221 | 12 |
| import-and-sync main | src/intervals/sync/import-and-sync.ts:166 | 11 |
| syncWeek | src/intervals/sync/sync-week.ts:115 | 11 |

## Phase A migration log

28 files moved with git mv: 15 prompts, five context files and eight planning docs. Fifteen pointers and the root AGENTS.md index were created. No root CLAUDE.md exists. Protected directories and the existing settings edit are unchanged. Original planning inputs remain untracked and excluded from the two commits.

### Kept grep hits

The prescribed tracked-file grep returned no hits after staging. The adapter directory .claude/commands is intentionally retained; its directory-tree nodes in docs/CLAUDE.md and docs/README.md describe the real pointers, not canonical prompts. PROJECT_PLAN.md exists only at .planning/dev/PROJECT_PLAN.md. Historical brief, original prompt and historical gate quotes intentionally retain old source paths; these are untracked input/history records rather than stale executable references.

### Tool-neutral wording changes

Slash-prefixed invocation examples were changed to plain prompt names so any model can follow them. The actual slash aliases remain available through the pointers. No Claude-only tool calls or Claude wording remain in agents/. Each change below preserves the instruction and arguments.

| File:line | Old text → new text |
| --- | --- |
| agents/roles/medical-trainer.md:79 | - Request analysis if user reports knee pain or concerns: &#96;/training-analyst&#96; → - Request analysis if user reports knee pain or concerns: &#96;training-analyst&#96; |
| agents/roles/training-analyst.md:34 | When user requests analysis (typically with &#96;/training-analyst&#96; or after running &#96;npm run intervals:analyze&#96;): → When user requests analysis (typically with &#96;training-analyst&#96; or after running &#96;npm run intervals:analyze&#96;): |
| agents/roles/training-analyst.md:481 | **User:** &#96;/training-analyst&#96; → **User:** &#96;training-analyst&#96; |
| agents/roles/training-analyst.md:484 | **User:** &#96;/training-analyst --date 2025-11-17&#96; → **User:** &#96;training-analyst --date 2025-11-17&#96; |
| agents/roles/training-analyst.md:487 | **User:** &#96;/training-analyst --compare 4&#96; → **User:** &#96;training-analyst --compare 4&#96; |
| agents/roles/training-analyst.md:515 | - User can request deeper historical analysis: &#96;/training-analyst --compare 8&#96; → - User can request deeper historical analysis: &#96;training-analyst --compare 8&#96; |
| agents/roles/triathlon-coach.md:7 | **PRIMARY**: The user has a real triathlon coach who provides weekly plans via TrainingPeaks. Those plans are imported using &#96;/import-trainer-plan&#96; and stored as the PRIMARY training source. → **PRIMARY**: The user has a real triathlon coach who provides weekly plans via TrainingPeaks. Those plans are imported using &#96;import-trainer-plan&#96; and stored as the PRIMARY training source. |
| agents/roles/triathlon-coach.md:109 | - Request analysis before making major plan changes: &#96;/training-analyst&#96; → - Request analysis before making major plan changes: &#96;training-analyst&#96; |
| agents/roles/triathlon-coach.md:234 | 9. Note: "I've created a plan since your trainer's plan isn't available yet. Import it with &#96;/import-trainer-plan&#96; when you receive it." → 9. Note: "I've created a plan since your trainer's plan isn't available yet. Import it with &#96;import-trainer-plan&#96; when you receive it." |
| agents/workflows/health-review.md:324 | **User**: "/health-review - I want to see how I've progressed this month" → **User**: "health-review - I want to see how I've progressed this month" |
| agents/workflows/injury-check.md:189 | **User**: "/injury-check - my knee is swollen after yesterday's run" → **User**: "injury-check - my knee is swollen after yesterday's run" |
| agents/workflows/intervals-weekly-review.md:22 | Then run &#96;/training-analyst&#96; for AI-powered insights. → Then run &#96;training-analyst&#96; for AI-powered insights. |
| agents/workflows/intervals-weekly-review.md:91 | When user runs &#96;/intervals-weekly-review&#96;: → When user runs &#96;intervals-weekly-review&#96;: |
| agents/workflows/intervals-weekly-review.md:151 | User: /intervals-weekly-review → User: intervals-weekly-review |
| agents/workflows/intervals-weekly-review.md:158 | User: /intervals-weekly-review → User: intervals-weekly-review |
| agents/workflows/intervals-weekly-review.md:166 | User: /intervals-weekly-review → User: intervals-weekly-review |
| agents/workflows/intervals-weekly-review.md:186 | - &#96;/training-analyst&#96; - Just get AI insights (skip fetch/analyze) → - &#96;training-analyst&#96; - Just get AI insights (skip fetch/analyze) |
| agents/workflows/intervals-weekly-review.md:187 | - &#96;/medical-trainer&#96; - Discuss ACL concerns → - &#96;medical-trainer&#96; - Discuss ACL concerns |
| agents/workflows/intervals-weekly-review.md:188 | - &#96;/triathlon-coach&#96; - Adjust training plan → - &#96;triathlon-coach&#96; - Adjust training plan |
| agents/workflows/plan-week.md:30 | - **If NO**: Prompt user to import it using &#96;/import-trainer-plan&#96; first → - **If NO**: Prompt user to import it using &#96;import-trainer-plan&#96; first |
| agents/workflows/plan-week.md:38 | - Have you imported your trainer's plan for this week? (if not, use &#96;/import-trainer-plan&#96;) → - Have you imported your trainer's plan for this week? (if not, use &#96;import-trainer-plan&#96;) |
| agents/workflows/plan-week.md:201 | **User**: "/plan-week" → **User**: "plan-week" |
| agents/tools/log-exam.md:6 | &#96;/log-exam [description]&#96; or just &#96;/log-exam&#96; for guided entry → &#96;log-exam [description]&#96; or just &#96;log-exam&#96; for guided entry |
| agents/tools/log-exam.md:60 | /log-exam PT session today - Week 12 ACL rehab. Progressing well, cleared for jogging! → log-exam PT session today - Week 12 ACL rehab. Progressing well, cleared for jogging! |
| agents/tools/log-exam.md:102 | User: /log-exam → User: log-exam |
| agents/tools/log-exam.md:142 | User: /log-exam PT today - ACL Week 14. Cleared for running progression! → User: log-exam PT today - ACL Week 14. Cleared for running progression! |
| agents/tools/log-exam.md:160 | User: /log-exam Annual physical yesterday, all good, nothing notable → User: log-exam Annual physical yesterday, all good, nothing notable |
| agents/tools/log-exam.md:175 | User: /log-exam schedule PT appointment Nov 28 → User: log-exam schedule PT appointment Nov 28 |
| agents/tools/log-exam.md:193 | User: /log-exam schedule → User: log-exam schedule |
| agents/tools/log-exam.md:230 | User: /log-exam attach blood-work-results.pdf → User: log-exam attach blood-work-results.pdf |
| agents/tools/log-exam.md:236 | /log-exam view nov-blood-work → log-exam view nov-blood-work |
| agents/tools/log-exam.md:242 | User: /log-exam history iron → User: log-exam history iron |
| agents/tools/log-meal.md:6 | &#96;/log-meal [description]&#96; or just &#96;/log-meal&#96; for guided entry → &#96;log-meal [description]&#96; or just &#96;log-meal&#96; for guided entry |
| agents/tools/log-meal.md:58 | /log-meal Breakfast - oats, eggs, coffee. From meal plan, felt great → log-meal Breakfast - oats, eggs, coffee. From meal plan, felt great |
| agents/tools/log-meal.md:90 | User: /log-meal → User: log-meal |
| agents/tools/log-meal.md:115 | User: /log-meal Snack - banana and protein shake, post-workout → User: log-meal Snack - banana and protein shake, post-workout |
| agents/tools/log-meal.md:124 | User: /log-meal Dinner - pizza and salad, went out with friends → User: log-meal Dinner - pizza and salad, went out with friends |
| agents/tools/log-meal.md:137 | User: /log-meal summary → User: log-meal summary |
| agents/tools/log-meal.md:166 | User: /log-meal remind → User: log-meal remind |
| agents/tools/log-meal.md:175 | User: /log-meal what should I eat → User: log-meal what should I eat |
| agents/tools/log-workout.md:6 | &#96;/log-workout [description]&#96; or just &#96;/log-workout&#96; for guided entry → &#96;log-workout [description]&#96; or just &#96;log-workout&#96; for guided entry |
| agents/tools/log-workout.md:51 | /log-workout Run 30min easy - felt good, no knee issues → log-workout Run 30min easy - felt good, no knee issues |
| agents/tools/log-workout.md:74 | 2. Suggest using &#96;/injury-check&#96; workflow → 2. Suggest using &#96;injury-check&#96; workflow |
| agents/tools/log-workout.md:96 | User: /log-workout → User: log-workout |
| agents/tools/log-workout.md:131 | User: /log-workout Strength 45min moderate - good session, knee stable → User: log-workout Strength 45min moderate - good session, knee stable |
| agents/tools/log-workout.md:142 | User: /log-workout Run 20min easy - had to stop, knee pain → User: log-workout Run 20min easy - had to stop, knee pain |
| agents/tools/log-workout.md:147 | 2. Use /injury-check to get Medical Trainer assessment → 2. Use injury-check to get Medical Trainer assessment |
| agents/tools/log-workout.md:157 | User: /log-workout summary → User: log-workout summary |
| agents/context/shared-context.md:81 |   - New tool: &#96;/import-trainer-plan&#96; to import weekly plans →   - New tool: &#96;import-trainer-plan&#96; to import weekly plans |
| agents/context/shared-context.md:148 |   - **Tool**: &#96;/import-trainer-plan&#96; →   - **Tool**: &#96;import-trainer-plan&#96; |

### Named-path audit and permitted exceptions

The path audit scans prompt/index/adapter path tokens, manually distinguishes template examples from required files, and verifies each concrete canonical target. Patterns under data/ and reports/ describe runtime inputs/outputs; their missing directories/files are created when the relevant prompt writes them. Pre-existing broken source paths are preserved under the resumed-session amendment and remain Phase B drift leads. No migration-created missing path was found.

| Location | Path | Classification |
| --- | --- | --- |
| agents/context/shared-context.md:88 | data/training/plans/trainer-plan-*.json | runtime output/input example |
| agents/context/shared-context.md:94 | data/training/plans/strength-16week-periodization.xlsx | runtime output/input example |
| agents/context/shared-context.md:133 | data/training/plans/strength-16week-periodization.xlsx | runtime output/input example |
| agents/roles/cook.md:20 | data/nutrition/recipes/ | runtime output/input example |
| agents/roles/cook.md:181 | data/nutrition/recipes/ | runtime output/input example |
| agents/roles/cook.md:225 | data/nutrition/recipes/ | runtime output/input example |
| agents/roles/cook.md:235 | data/nutrition/recipes/ | runtime output/input example |
| agents/roles/exam-manager.md:19 | data/health/medical/ | runtime output/input example |
| agents/roles/exam-manager.md:119 | data/health/examinations/2025-11-blood-work.pdf | runtime output/input example |
| agents/roles/exam-manager.md:218 | data/health/examinations/YYYY-MM-testtype.json | runtime output/input example |
| agents/roles/medical-trainer.md:21 | data/health/medical/acl-injury.md | runtime output/input example |
| agents/roles/medical-trainer.md:137 | data/health/medical/acl-injury.md | runtime output/input example |
| agents/roles/medical-trainer.md:138 | data/health/medical/restrictions.json | runtime output/input example |
| agents/roles/nutritionist.md:17 | data/training/plans/trainer-plan-*.json | runtime output/input example |
| agents/roles/nutritionist.md:216 | data/training/plans/trainer-plan-*.json | runtime output/input example |
| agents/roles/nutritionist.md:227 | data/nutrition/plans/week-[date].json | runtime output/input example |
| agents/roles/nutritionist.md:281 | data/nutrition/recipes/index.json | runtime output/input example |
| agents/roles/strength-coach.md:20 | data/training/plans/trainer-plan-*.json | runtime output/input example |
| agents/roles/strength-coach.md:26 | data/health/medical/restrictions.json | runtime output/input example |
| agents/roles/strength-coach.md:213 | data/training/plans/strength-[month].json | runtime output/input example |
| agents/roles/strength-coach.md:237 | data/training/plans/strength-*.json | runtime output/input example |
| agents/roles/strength-coach.md:238 | data/training/logs/ | runtime output/input example |
| agents/roles/training-analyst.md:37 | data/training/analysis/YYYY-MM-DD_weekly-analysis.json | runtime output/input example |
| agents/roles/training-analyst.md:38 | reports/weekly/YYYY-MM-DD_weekly-report.md | runtime output/input example |
| agents/roles/training-analyst.md:49 | data/training/analysis/YYYY-MM-DD_ai-insights.json | runtime output/input example |
| agents/roles/training-analyst.md:50 | reports/weekly/YYYY-MM-DD_weekly-report.md | runtime output/input example |
| agents/roles/training-analyst.md:195 | data/training/analysis/2025-11-03_weekly-analysis.json | runtime output/input example |
| agents/roles/training-analyst.md:196 | data/training/analysis/2025-11-10_weekly-analysis.json | runtime output/input example |
| agents/roles/training-analyst.md:198 | data/training/analysis/2025-11-24_weekly-analysis.json | runtime output/input example |
| agents/roles/training-analyst.md:372 | scripts/intervals/save-ai-insights.ts | pre-existing stale target |
| agents/roles/training-analyst.md:376 | ../interfaces/ai-insights-types.js | pre-existing stale target |
| agents/roles/training-analyst.md:416 | data/training/analysis/YYYY-MM-DD_weekly-analysis.json | runtime output/input example |
| agents/roles/training-analyst.md:418 | data/health/wellness/YYYY-MM-DD_wellness.json | runtime output/input example |
| agents/roles/training-analyst.md:419 | data/training/analysis/YYYY-MM-DD_activities.json | runtime output/input example |
| agents/roles/training-analyst.md:422 | data/training/analysis/YYYY-MM-DD_ai-insights.json | runtime output/input example |
| agents/roles/training-analyst.md:425 | reports/weekly/YYYY-MM-DD_weekly-report.md | runtime output/input example |
| agents/roles/training-analyst.md:426 | reports/training/YYYY-MM-DD_recovery-summary.md | runtime output/input example |
| agents/roles/training-analyst.md:427 | reports/training/YYYY-MM-DD_plan-comparison-summary.md | runtime output/input example |
| agents/roles/triathlon-coach.md:15 | data/training/plans/trainer-plan-*.json | runtime output/input example |
| agents/roles/triathlon-coach.md:27 | data/training/plans/trainer-plan-*.json | runtime output/input example |
| agents/roles/triathlon-coach.md:33 | data/training/logs/ | runtime output/input example |
| agents/roles/triathlon-coach.md:203 | data/training/plans/trainer-plan-[date].json | runtime output/input example |
| agents/roles/triathlon-coach.md:232 | data/training/plans/ai-coach-week-[date].json | runtime output/input example |
| agents/roles/triathlon-coach.md:247 | data/training/plans/triathlon-*.json | runtime output/input example |
| agents/roles/triathlon-coach.md:248 | data/training/logs/ | runtime output/input example |
| agents/tools/import-trainer-plan.md:73 | /home/user/healthAsistant/config/trainingpeaks.json | pre-existing stale target |
| agents/tools/import-trainer-plan.md:77 | /home/user/healthAsistant/node_modules | pre-existing stale target |
| agents/tools/import-trainer-plan.md:82 | /home/user/healthAsistant | pre-existing stale target |
| agents/tools/import-trainer-plan.md:129 | data/training/plans/trainer-plan-YYYY-MM-DD.json | runtime output/input example |
| agents/tools/import-trainer-plan.md:255 | data/training/plans/trainer-plan-2025-11-18.json | runtime output/input example |
| agents/tools/import-trainer-plan.md:270 | data/training/plans/trainer-plan-*.json | runtime output/input example |
| agents/tools/import-trainer-plan.md:290 | /home/user/healthAsistant | pre-existing stale target |
| agents/tools/import-trainer-plan.md:297 | /home/user/healthAsistant | pre-existing stale target |
| agents/tools/import-trainer-plan.md:304 | /home/user/healthAsistant | pre-existing stale target |
| agents/tools/import-trainer-plan.md:310 | /home/user/healthAsistant/config/trainingpeaks.json.template | pre-existing stale target |
| agents/tools/import-trainer-plan.md:310 | /home/user/healthAsistant/config/trainingpeaks.json | pre-existing stale target |
| agents/tools/import-trainer-plan.md:326 | /home/user/healthAsistant | pre-existing stale target |
| agents/tools/import-trainer-plan.md:330 | scripts/scrapers/pages/CalendarPage.ts | pre-existing stale target |
| agents/tools/import-trainer-plan.md:330 | scripts/scrapers/pages/LoginPage.ts | pre-existing stale target |
| agents/tools/import-trainer-plan.md:335 | /home/user/healthAsistant | pre-existing stale target |
| agents/tools/import-trainer-plan.md:340 | /home/user/healthAsistant | pre-existing stale target |
| agents/tools/log-exam.md:28 | data/health/examinations/YYYY-MM-[type].json | runtime output/input example |
| agents/tools/log-exam.md:233 | data/health/examinations/2025-11-blood-work.pdf | runtime output/input example |
| agents/tools/log-meal.md:28 | data/nutrition/logs/YYYY-MM.json | runtime output/input example |
| agents/tools/log-meal.md:182 | data/nutrition/recipes/dinner/baked-salmon.md | runtime output/input example |
| agents/tools/log-workout.md:29 | data/training/logs/YYYY-MM.json | runtime output/input example |
| agents/workflows/health-review.md:333 | data/reviews/health-review-[date].md | runtime output/input example |
| agents/workflows/health-review.md:347 | data/reviews/health-review-[date].md | runtime output/input example |
| agents/workflows/injury-check.md:22 | data/health/medical/ | runtime output/input example |
| agents/workflows/injury-check.md:23 | data/training/logs/ | runtime output/input example |
| agents/workflows/injury-check.md:215 | data/health/medical/injury-log.md | runtime output/input example |
| agents/workflows/intervals-weekly-review.md:30 | data/training/analysis/YYYY-MM-DD_weekly-analysis.json | runtime output/input example |
| agents/workflows/intervals-weekly-review.md:31 | reports/training/YYYY-MM-DD_recovery-summary.md | runtime output/input example |
| agents/workflows/intervals-weekly-review.md:32 | reports/training/YYYY-MM-DD_comparison-Nw.md | runtime output/input example |
| agents/workflows/intervals-weekly-review.md:46 | data/training/analysis/YYYY-MM-DD_weekly-analysis.json | runtime output/input example |
| agents/workflows/intervals-weekly-review.md:47 | data/health/wellness/YYYY-MM-DD_wellness.json | runtime output/input example |
| agents/workflows/intervals-weekly-review.md:176 | reports/training/YYYY-MM-DD_comparison-4w.md | runtime output/input example |
| agents/workflows/plan-week.md:19 | data/training/plans/trainer-plan-*.json | runtime output/input example |
| agents/workflows/plan-week.md:29 | data/training/plans/trainer-plan-[date].json | runtime output/input example |
| agents/workflows/plan-week.md:57 | data/training/plans/trainer-plan-[date].json | runtime output/input example |
| agents/workflows/plan-week.md:208 | data/training/plans/week-[date]-integrated.md | runtime output/input example |
| agents/workflows/plan-week.md:225 | data/training/plans/week-[date]-integrated.md | runtime output/input example |


## Gate log

| Gate / round | Verdict | Findings and disposition |
| --- | --- | --- |
| Plan, historical round 1 | CHANGES NEEDED | Missing description source and directory-tree checks; stale-target policy unclear. Initial Fable attempt returned no verdict before cancellation. This round stopped the initial run. |
| Session amendment | Fable excluded | User resumed and excluded Fable for the entire remaining session. Descriptions, tree edits and logged pre-existing path exceptions were explicitly covered. |
| Plan, round 2 | CLEAR | Fresh Codex read-only review; all three prior findings resolved; target layout accepted. |
| Diff, round 1 | CLEAR | Fresh Codex review of staged migration: all 28 moved contents, 15 pointers, index and protected directories verified; no findings. |
| Stability | CLEAR | After Diff: zero tracked old-path hits in the migration; 205 path occurrences audited, 82 missing runtime/template/stale-source occurrences enumerated; all concrete canonical targets exist. |
| Commit 1 hook | PASS | Normal hook: staged checks, type check, 27 Vitest files and 843 tests passed. No bypass. |
| Report, round 1 | CLEAR | Fresh Codex read-only review: all 27 issues, ranking and no-padding checks passed. One LOW citation in the fourth-candidate notes corrected nutrition-types.ts line 50 to 47 in both reports, verified against source. CLEAR retained under dual-review’s LOW-after-CLEAR rule. The reviewed issue/lead/ranking snapshot hash is unchanged; this receipt and final state metadata were filled after the verdict. |

Reviewed issue/lead/ranking snapshot SHA-256: 35594d51dd156e7a6c6485165ef621f6dd8b439979d55593904ef3358815035b. Final gate receipts may update this log without changing the reviewed evidence snapshot. No Fable invocation was started after the user excluded it. Original settings edits and planning input documents remain outside the two commits.

## Final artifact grep ledger

<!-- KEPT_HITS -->

Every retained tracked hit from the prescribed grep is listed below. No live reference points at a moved source. Rows contain locations only so the ledger does not recursively create new path hits. Original untracked brief/prompt inputs intentionally retain the migration’s origin paths.

| Retained location | Reason |
| --- | --- |
| .planning/feature-hybrid-iteration-1/2026-10-17-architecture-review.html:3 | Canonical superseded-plan filename/evidence, retained deliberately |
| .planning/feature-hybrid-iteration-1/architecture-review.md:41 | Canonical superseded-plan filename/evidence, retained deliberately |
| .planning/feature-hybrid-iteration-1/architecture-review.md:79 | Canonical superseded-plan filename/evidence, retained deliberately |
| .planning/feature-hybrid-iteration-1/architecture-review.md:131 | Canonical superseded-plan filename/evidence, retained deliberately; Retained compatibility adapter directory or historical audit record |

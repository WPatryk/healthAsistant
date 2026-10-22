# Nutrition Insights batch: implementation queue

**Batch name:** Nutrition Insights (group IDs `NI-01` to `NI-06`). The architecture-repair IDs Group01–Group18 are historical and are not reused.

**Status (2026-10-22):** NI-01 is **merged** ([PR #45](https://github.com/WPatryk/healthAsistant/pull/45) merged into `dev` on 2026-10-22 (merge commit `8d95bc5`)). NI-02 is **merged** ([PR #47](https://github.com/WPatryk/healthAsistant/pull/47) merged into `dev` on 2026-10-22 (merge commit `10258ed`)); NI-03 is approved (2026-10-22), with O1, O5 and G1 confirmed; implementation is pending PR/merge. NI-04 to NI-06 remain unapproved and not started. (2026-10-21: the queue was designed; nothing was approved or implemented.) A group starts only when all three of these are true:

1. Every group it depends on is **merged**. An open PR is not enough.
2. Its open decisions below are resolved.
3. The user explicitly approves running it.

**Kickoff:** after the documentation publication PR merges into `dev`, use [ROADMAP-KICKOFF-PROMPT.md](ROADMAP-KICKOFF-PROMPT.md) in a new implementation conversation. It walks the queue in order while preserving the three start gates above. Preparing or publishing the prompt does not approve a group.

There is no standing permission to merge, and merge permissions from the repair batch do not carry over.

Sources: [CONTRACTS.md](CONTRACTS.md) and the [design README](README.md) (decisions, scenarios and test seams).

## Gates that apply to every group

Each implementation prompt must restate or link these gates. [FIRST-IMPLEMENTATION-PROMPT.md](FIRST-IMPLEMENTATION-PROMPT.md) shows the full form.

1. **Root `AGENTS.md`:** follow **Required for every implementation task**, **Required real-run verification** and **Required delivery after implementation**, plus the model-router skill (`.agents/skills/model-router/SKILL.md`) and the executor and review-family rules. The default implementer is the `implement` route. Review goes to a family that did not contribute to the change.
2. **Skills** (from `C:/Users/wiecz/.agents/skills/`):
   - `tdd`: red/green at the confirmed seams.
   - `codebase-design`: keep the facade deep and its options limited to `root`.
   - `domain-modeling`: use the terms in `GLOSSARY.md` and update it if a term changes.
   - `writing-for-agents`: when editing agent docs.
3. **Tests** at the seams confirmed in [README § Test seams](README.md#test-seams):
   - facade calls with `{ root: tmp }`
   - pure builders, only for numeric edge cases
   - CLI runs as a subprocess in a temp cwd with a pinned `TZ`

   Expected values are worked out by hand as literals and never computed by the code under test. Run the normal checks: `npm test`, `npm run type-check`, `npm run lint` and `npm run format:check`, or whatever the scripts provide when the group starts.

4. **Real run:** run the actual CLI entry with a temporary directory as the cwd. That directory must contain only **synthetic** data. Invoke `node <repo>/node_modules/tsx/dist/cli.mjs <repo>/src/<entry>.ts …`, following the pattern of the existing CLI subprocess tests. Never use `npm --prefix`, because npm changes the cwd to the repo and would read the real `data/`. Use `npm run <script> -- --help` only to show the script is wired up. Run one representative success and the relevant rejection cases. For each run, record:
   - the working directory and prerequisites
   - fixture identity
   - the revision
   - expected and observed output
   - the exit code
   - the resulting files, including byte-identical preservation where relevant

   Never run against the user's real `data/`. If a real run is blocked, the group is incomplete.

5. **Docs:**
   - roadmap: `docs/planning/NEXT-BATCH-ROADMAP.md` and `HYBRID_IMPLEMENTATION_PLAN.md`
   - `TASK_TRACKER.md`
   - `TECHNICAL_SPECS.md`
   - README command docs
   - agent docs it touches
   - a documentation-impact record in the same review snapshot

   Partial delivery of 2.4 or 2.5 must not be marked as completing the whole task.

6. **Review:** a fresh, eligible, independent review of the final code, tests, docs and real-run evidence. Fix every finding, then get a re-review.
7. **Delivery:** once the checks pass:
   1. Create a task branch from `origin/dev`. The PR targets `dev`, following the AGENTS.md "feature branch → dev → master" pipeline on `origin/dev`.
   2. Commit with normal hooks. If a hook changes files, re-verify.
   3. Push normally.
   4. Open or update one PR.
   5. Register its full URL with T3.
   6. Report the revision, checks, review and CI, then ask the user to merge.

   Do not use any of these: force push, `--no-verify`, auto-merge, self-approval or issue mutations.

## Groups

| Group     | Outcome                                                      | Original tasks                | Depends on                                                                                                                       | Open decisions before start                                                                                       |
| --------- | ------------------------------------------------------------ | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **NI-01** | Daily nutrition analysis plus `nutrition:analyze --date`     | 2.1; part of 2.4 and 2.5      | None (base: `origin/dev`)                                                                                                        | None. A1–A4, A6 and A7 are confirmed; A5 was withdrawn (D31).                                                     |
| NI-02     | Weekly analysis plus saved weekly report                     | 2.2; part of 2.4 and 2.5      | NI-01 merged (met)                                                                                                               | None (A7 confirmed). **Status:** merged ([PR #47](https://github.com/WPatryk/healthAsistant/pull/47), 2026-10-22) |
| NI-03     | Training comparison                                          | 2.3; remainder of 2.4 and 2.5 | NI-02 merged                                                                                                                     | None: O1/O5/G1 confirmed 2026-10-22 (CONTRACTS §1.4)                                                              |
| NI-04     | Terminal menu (2.6–2.9), then the iteration-2 release (2.10) | 2.6–2.10                      | Menu: NI-02 merged. Release step (2.10): NI-03 also merged, because iteration 2 is not complete without the training comparison. | **O2:** 2.7 progress scope; **O3:** release tag and demo GIF                                                      |
| NI-05     | Local read-only API                                          | 3.1–3.3, 3.5 (3.4 deferred)   | NI-02 merged                                                                                                                     | None                                                                                                              |
| NI-06     | Read-only dashboard                                          | 3.6–3.10                      | NI-05 merged                                                                                                                     | **O4:** chart library choice (inside React+Vite, D19)                                                             |

### NI-01: Daily nutrition analysis

- **Scope:**
  - `src/analysis/` facade with `analyzeDay`, `render(…, 'text')`, `AnalysisError`, `exitCodeFor` and `httpStatusFor` (the last is used later)
  - pure `buildDay`
  - `TOLERANCE` record
  - plan schema and loader
  - validation on load in `FileSystemNutritionRepository.load`
  - strict ISO date parser
  - CLI `src/nutrition/analyze-cli.ts` with `--date` and `--help`
  - `package.json` script `nutrition:analyze`
  - no changes to the old analysis schemas, which NI-02 removes
  - `agents/roles/nutritionist.md` plan-file contract (CONTRACTS §1.2)
- **Out of scope:**
  - `--week` and reports (NI-02)
  - weekly and correlation schemas (removed in NI-02 and NI-03)
  - any change to the importer
- **Acceptance:** CONTRACTS §1.1–1.3, §2 (day parts), §3 (`--date` rows) and scenarios S1–S12 (including S11b; S13 was removed by D31) and the day-level parts of S24 in the README.
- **Real-run minimum:**
  - S1: complete day with target
  - S3: no target set
  - S4: not logged
  - S6: invalid date (exit 2)
  - S11: corrupt log (exit 1; synthetic data files byte-identical before and after)
- **Done when:** gates 1–7 pass and the PR is open with a merge request to the user.

### NI-02: Weekly analysis and report

- **Scope:**
  - `analyzeWeek`, `saveWeekReport` and `render(…, 'markdown')`
  - `buildWeek`
  - `writeFileAtomic` (`src/utils/atomic-write.ts`)
  - week-reference resolver
  - CLI `--week` and `--no-save`
  - removal of `DailyNutritionAnalysisSchema` and `WeeklyNutritionAnalysisSchema` together, plus `NutritionVarianceSchema` if it is unused
- **Acceptance:** CONTRACTS §2 (week), §3 and §4, plus scenarios S14–S20, S23 and S24.
- **Real-run minimum:**
  - S14: partial week saved
  - S16: previous week unavailable
  - S18: rerun replaces the report
  - S19: corrupt log leaves the existing report byte-identical with no temp leftovers
  - S23: write failure (real run: `reports/nutrition` is a regular file), exit 1, occupying file unchanged
  - S20: `--no-save`
  - S15: no logged days, nothing saved

### NI-03: Training comparison

- **Scope:** `compareTraining`, `buildTraining`, activities subset validation, plan `training` fields, and `render` support.
- **O1/O5/G1 confirmed 2026-10-22:** `--week <ref> --training [--no-save]`; comparison printed and saved in the weekly report by `saveTrainingWeekReport`. No-save writes nothing; no logged nutrition days saves nothing. Without the flag, activities are not read.
- Planned duration/sessions can be unknown; recorded sums carry supplying counts. Reject malformed/out-of-week activities, wrong envelope week and duplicate string-normalized ids. See CONTRACTS §1.4/§2.1 for the confirmed shape and G1 mismatch rule.
- **Acceptance:** D16/D17, CONTRACTS training parts and expanded S21. Existing dietary calorie lines remain; no energy estimates, scores or advice (ADR 0005).
- Remove unused `TrainingNutritionCorrelationSchema` after a reference search. Add root-aware split storage paths without changing existing callers. No new dependency.
- **Status:** approved implementation pending PR/merge; verification and independent review evidence accompany delivery; not merged. API MVP still has no comparison endpoint (D25).

### NI-04: Terminal menu and iteration-2 release

- **Scope:**
  - Add the Ink and React dependencies, `tsconfig` JSX for `.tsx` only, and `npm run assistant` with the D18 items
  - Extract `importFitatu()` from `import-cli.ts` with unchanged behaviour
  - Plain non-TTY fallback
  - `ink-testing-library` as a dev dependency
  - Release documentation
- **O2:** whether 2.7's scraper and sync progress bars are in scope. The default is to defer them, because the menu has no training sync.
- **O3:** whether to tag `v0.6.0-nutrition-analysis` and record the demo GIF. Tagging is a remote write and needs explicit permission.

### NI-05: Local read-only API

- **Scope:**
  - Express, bound to `127.0.0.1`
  - the routes in CONTRACTS §6
  - `listWeeks`
  - `createApp({ root })`
  - HTTP tests on port 0 using the built-in `fetch`
  - 3.5 static-serving route with a placeholder page. NI-06 replaces it with the real dashboard build and verifies it.
  - Reads training and wellness through the root-aware storage option (CONTRACTS §1.4). If NI-03 has not merged, NI-05 adds that option itself. Pending publications and hash mismatches return 500 `invalid_file`.
- 3.4 stays deferred (ADR 0004).
- **Real run:** start the server against a temporary synthetic root and `curl` 200, 400, 404 and 500 responses. Check that no path or contents appear in error bodies.

### NI-06: Read-only dashboard

- **Scope:**
  - React and Vite in `dashboard/`
  - type-only imports from the analysis contract
  - the week nutrition view as in [mockups.html](mockups.html)
  - training and wellness views from the stored-file endpoints
  - no write controls
  - days that are not logged shown as gaps
  - **completes 3.5:** the API serves the built dashboard in place of NI-05's placeholder
- **Real run:** open the browser against the local server with synthetic data and keep screenshots as evidence.

## Research track R1: Fitatu integration (parallel, read-only)

R1 is research, not an implementation group. It compares these routes for getting Fitatu meals into the weekly nutrition log:

- CSV export
- Health Connect or Apple Health export
- web-app or private API
- scraping
- unofficial or community Fitatu MCP servers
- our own MCP server

It assesses terms of service, authentication, available fields (including Fitatu goals, D33), reliability, privacy and effort. **Done (2026-10-21):** [R1-FITATU-INTEGRATION.md](R1-FITATU-INTEGRATION.md) holds the findings and the user's decision (D34–D36). It uses no credentials or live accounts and changes no source. It does not block NI-01.

## Deferred items (not in any group)

| Item                                                                                           | Revisit trigger                                                                                                                                                   |
| ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Daily or weekly 0–100 score (D3)                                                               | User asks for a single number. Requires a defined formula and a schema decision.                                                                                  |
| Per-nutrient tolerances that differ (D6)                                                       | User asks for different bands per nutrient.                                                                                                                       |
| Logged-zero and completeness input (D4)                                                        | An input path exists that can record them.                                                                                                                        |
| Automated meal import from Fitatu (D31, D32)                                                   | **Closed by R1 (D34–D36).** CSV export stays. Reopen only if Fitatu gives written permission or an official API, or if the user reopens the Health Connect route. |
| CSV workflow convenience (D35): one-week exports and a fixed pickup folder for `fitatu:import` | User asks for it. Needs its own approved group.                                                                                                                   |
| Energy expenditure (D17)                                                                       | The fetcher stores energy fields (joules or calories).                                                                                                            |
| Task 3.4 web actions (D5)                                                                      | The read-only dashboard is in use and the user wants to start imports from the browser.                                                                           |
| Training fetch and sync in the menu (D18)                                                      | After NI-04, on request.                                                                                                                                          |

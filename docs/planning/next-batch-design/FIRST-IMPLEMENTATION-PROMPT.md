# NI-01: Daily nutrition analysis (implementation prompt)

> **INACTIVE.** Do not execute until the user explicitly approves running NI-01 in a new implementation conversation. Preparing or reading this prompt grants no implementation, commit, push, PR or merge permission. Before starting, also confirm that:
>
> - the design package's independent review is CLEAR. This was met on 2026-10-21 in round 4; re-check it if the package changes (see the [README](README.md#review-status));
> - no assumption gate remains. A1–A4 and A6 are confirmed and A5 was withdrawn (see the [README](README.md#assumptions)). Re-check if the package has changed since.

## Goal

Ship daily nutrition analysis: `npm run nutrition:analyze -- --date YYYY-MM-DD`. It prints one day's imported intake, compared with the nutritionist plan's target for that date. It writes nothing. It covers task 2.1 plus the daily parts of 2.4 and 2.5. Weekly analysis, saved reports, training comparison, the menu and the API are later groups. Leave them out.

## Read first

1. Root `AGENTS.md`, all of it. In particular these sections:
   - **Required for every implementation task**
   - **Required real-run verification**
   - **Required delivery after implementation**
   - **Multi-Model Routing & Orchestration**: also read `.agents/skills/model-router/SKILL.md`. Inside T3, delegate through `delegate_task` per that skill. Record every contributing model family.
2. `GLOSSARY.md`, the canonical terms: *logged day*, *not logged*, *nutrition target*, *no target set*, *tolerance*, *nutrient status*, *meal sum*, *macro energy share*, *fiber not recorded*.
3. `docs/planning/next-batch-design/CONTRACTS.md`, sections 1.1–1.3, 2 (day parts only), 3 (the `--date` rows) and 8.
4. `docs/planning/next-batch-design/README.md`: the decision log, scenarios S1–S12 (including S11b), test seams, assumptions A1–A4 and A6, and decision D31 (manual logs are not read).
5. ADRs `docs/adr/0001`, `0002` and `0003`.
6. Existing code and tests:
   - `src/types/nutrition-types.ts`
   - `src/nutrition/nutrition-repository.ts`
   - `src/nutrition/import-cli.ts`
   - `src/utils/date-helpers.ts`
   - `src/utils/cli-helpers.ts`
   - `tests/unit/nutrition/*`
   - `tests/integration/nutrition/import-cli.test.ts` (the subprocess, temp cwd and pinned `TZ` pattern to copy)
7. Skills in `C:/Users/wiecz/.agents/skills/`. Read each `SKILL.md` and the references you use:
   - `tdd`
   - `codebase-design`
   - `domain-modeling` (only if a term must change)
   - `writing-for-agents` (for the nutritionist doc edit)

## Steps

1. **Baseline.** Record the current branch, `git status`, `HEAD` and `origin/dev`. Preserve any unrelated or uncommitted work. Fetch, then create the task branch from `origin/dev` with `git checkout -b feature/ni-01-daily-nutrition-analysis origin/dev`. Check this against the "feature branch → dev → master" pipeline in the current `AGENTS.md`, which PR #43 added to `origin/dev` on 2026-10-20. Do not switch a shared checkout that another active task is using; if that is the situation, report it as a blocker. **Done:** the base revision is recorded and the branch exists.
2. **Red tests at the confirmed seams.** Write failing tests first:
   - **Facade seam:** `analyzeDay(date, { root: tmp })` against synthetic files written into a temp root. Cover S1–S4 and S7–S12, including S11b. S13 was removed by D31. Also cover the day-level parts of S24: finding the right week file for a date in the year-boundary week (Mon 2025-12-29) and in the Europe/Warsaw clock-change week (Mon 2026-03-23), with `TZ` pinned. The week-selector cases belong to NI-02. S5 is deliberately left untested, because a logged-zero day is not supported.
   - **Builder seam:** pure `buildDay` tests only for numeric edges: the tolerance boundaries (the target ±10% exactly is on target; just beyond is under/over), zero macro targets (A2) and fiber.
   - **CLI seam:** subprocess tests in a temp cwd with a pinned `TZ`. Assert:
     - exit codes 0, 1 and 2
     - the key output lines
     - that a corrupt input leaves every synthetic file byte-identical

   Every expected number is a literal worked out by hand. Never call production helpers to compute expectations. **Done:** the new tests fail for the right reason.
3. **Implement.** Satisfy the tests with the CONTRACTS design:
   - `src/analysis/index.ts`, exporting only: `analyzeDay`, `render`, `AnalysisError`, `exitCodeFor`, `httpStatusFor`. The facade's only option is `root`.
   - Internals: `buildDay`, the `TOLERANCE` record (all 0.1), and the source loaders with their reason codes.
   - The plan schema and loader (CONTRACTS §1.2): unknown keys pass through; reject duplicate dates, dates outside the week, and entries missing their `nutrition` block.
   - Validation in `FileSystemNutritionRepository.load`.
   - A strict ISO date parser in `date-helpers`.
   - `src/nutrition/analyze-cli.ts` and the `nutrition:analyze` script.
   - Leave the old analysis schemas in `nutrition-types.ts` as they are. `WeeklyNutritionAnalysisSchema` embeds `DailyNutritionAnalysisSchema`, so NI-02 removes both together.

   Keep the importer's behaviour unchanged. **Done:** the new and existing tests pass, along with `npm run type-check`, `npm run lint` and `npm run format:check`.
4. **Docs.** Follow AGENTS.md "Required for every implementation task":
   - Update `agents/roles/nutritionist.md` so the plan-file fields code now validates are documented.
   - Update `TECHNICAL_SPECS.md` §3.1 to point at the delivered contract.
   - Update the README command docs.
   - Update `docs/planning/NEXT-BATCH-ROADMAP.md`, `HYBRID_IMPLEMENTATION_PLAN.md` and `TASK_TRACKER.md`. Mark 2.1 as delivered by NI-01 only once that is true. Mark 2.4 and 2.5 as **partial**.
   - Search the repo for every mention of `nutrition:analyze`, `DailyNutritionAnalysis` and nutrition targets.

   Write a documentation-impact record listing what was checked, what was updated, the validation done, and the reason each unchanged file needed nothing. **Done:** no stale statement remains.
5. **Real-run verification.** Follow AGENTS.md "Required real-run verification":
   - Copy synthetic fixtures into a fresh temp directory. Never use the real `data/`.
   - With that directory as the cwd, run the real CLI entry directly. Use the repository's own `tsx` CLI and the absolute path to the analysis entry: `node <repo>/node_modules/tsx/dist/cli.mjs <repo>/src/nutrition/analyze-cli.ts --date …`. This matches the subprocess pattern in `tests/integration/nutrition/import-cli.test.ts`. Do **not** use `npm --prefix <repo> run …`, because npm switches the cwd to the package directory, which would read the real `data/`. Before running, record the cwd and confirm it has no `data/` other than the fixtures.
   - Run this for scenarios S1, S3, S4, S6 and S11. Also run S11b(b), a log whose meal date contradicts its day.
   - Separately, run `npm run nutrition:analyze -- --help` from the repo, to show the npm script is wired up. Help output reads no data.
   - For each run, record: the command, cwd, prerequisites, fixture identity (file hashes), the exact revision, expected output, observed output, the exit code, and the resulting file state (hashes before and after for S11).
   - Save the logs under `.planning/ni-01/`.

   **Done:** every scenario's observed result matches CONTRACTS. A blocked run is reported as blocked, not passed.
6. **Independent review.** Get a fresh review from an eligible family, chosen by the router's contributor-family rule. The review covers the final code, tests, docs, the documentation-impact record and the real-run evidence. Ask for: correctness against CONTRACTS, missing failure cases, tautological tests, scope creep beyond NI-01 and stale docs. Fix the findings, repeat the affected checks and real runs, and get a re-review. **Done:** the review is CLEAR on the final snapshot.
7. **Delivery.** Follow AGENTS.md "Required delivery after implementation":
   1. Inspect the full base-to-head diff and exclude unrelated work.
   2. Commit with hooks enabled. If a hook edits files, inspect the edits and re-run the affected checks, real runs and review.
   3. Push the branch normally.
   4. Create one PR against `dev` (`gh pr create --base dev …`), with a Summary and a Test plan covering behaviour, docs, checks, review, real-run evidence and limitations.
   5. Register the full PR URL with T3 and verify it is linked.
   6. Return the PR link, final revision, check, review and CI state, and the documentation record, then **ask the user to merge into `dev`**.

   Do not force push, use `--no-verify`, enable auto-merge, approve the PR yourself, or mutate issues. The repair batch's merge permission does not carry over to this batch. **Done:** the PR is open, linked and handed to the user.

## Scope guardrails

- **Allowed:** `src/analysis/**`, `src/nutrition/analyze-cli.ts`, the plan schema and loader, `nutrition-repository.ts` (validation only), `date-helpers.ts` (additive), `nutrition-types.ts` (additive only, e.g. the plan schema; the old analysis schemas stay), the `package.json` script, tests, fixtures, and the docs named above.
- **Not in this group:**
  - weekly analysis, `--week`, reports and `atomic-write`
  - training comparison
  - the Ink menu
  - the API and dashboard
  - new dependencies
  - changes to personal data files
  - any scoring or advice text (ADR 0003)
- If a contract is ambiguous or contradicts the code, stop and ask the user. Record the question; do not invent a rule.
- After merge, offer the user an optional run against their own data, which they run themselves. The repository validation is new and might reject an older stored log; the error names the file and field.

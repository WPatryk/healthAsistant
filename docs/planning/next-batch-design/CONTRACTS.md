# Next-batch contracts: nutrition analysis, terminal and local API

**Status:** the user accepted this design contract between 2026-10-20 and 2026-10-21, including A1–A4, A6, A7 and D31–D33. A5 was withdrawn. O1, O5, persistence and G1 were confirmed on 2026-10-22. The independent review was CLEAR in round 4 (2026-10-21), which also covered D31–D33; see the [README](README.md#review-status). **Implementation (2026-10-22):** NI-01 implements §1.1, §1.2, the day parts of §2 and the `--date` rows of §3 in `src/analysis/` and `src/nutrition/analyze-cli.ts`; [PR #45](https://github.com/WPatryk/healthAsistant/pull/45) merged into `dev` on 2026-10-22 (merge commit `8d95bc5`). `macroEnergyShare` is expressed in percent (0–100), like `deltaPct`. **NI-02 (2026-10-22; [PR #47](https://github.com/WPatryk/healthAsistant/pull/47) merged into `dev` on 2026-10-22 (merge commit `10258ed`))** implements the week parts of §2, the `--week` and `--no-save` rows of §3 and §4 (report path, content, atomic write) in `src/analysis/`, `src/utils/atomic-write.ts`, `src/utils/cli-helpers.ts` and `src/nutrition/analyze-cli.ts`. Details the contract left open: `current` and `0` are this week, `last` and `1` last week; the observations are one `nutrient_under` / `nutrient_over` entry per nutrient and direction with at least one such day (counts, no thresholds), then `days_not_logged` and `stored_totals_mismatch`; `SavedReport.path` is data-root-relative. NI-03 adds the training contract below on its feature branch; PR/merge remains pending; verification and independent review evidence accompany delivery. Later slices remain unimplemented. The TypeScript in this document is a design specification. Do not copy it into `src/` until an implementation group is approved.

Decision IDs (D1–D30) refer to the [decision log](README.md#decision-log). Glossary terms are defined in [GLOSSARY.md](../../../GLOSSARY.md).

## 1. Inputs

### 1.1 Imported intake: weekly nutrition log (existing format, now validated on load)

- Path: `data/nutrition/logs/<monday>_nutrition.json`, as written by `npm run fitatu:import`.
- Validation on load (D10):
  - `NutritionDataFileSchema` must pass.
  - `weekStart` must equal the Monday in the filename.
  - Every `days[].date` must fall inside the week, and no date may repeat.
  - Dates are strict real calendar dates.
- **Internal contradictions (A6, confirmed 2026-10-21):**
  - **Rejected** with `invalid_file`:
    - `weekEnd` is not `weekStart` + 6 days.
    - A meal's `date` differs from the `date` of the day containing it.
  - **Recomputed with a warning** (`stored_count_mismatch`): the stored `mealCount` is replaced by `meals.length`. This follows the same rule as for stored totals, so the meals are authoritative.
  - A day entry whose `meals` array is empty is treated as **not logged** (`reason: 'no_rows'`).
- A missing file means every day of that week is **not logged** (`reason: 'no_week_file'`). A file that exists but has no rows for a date gives `reason: 'no_rows'` for that day.
- A file that is unreadable, is not valid JSON or fails validation raises `AnalysisError{code:'invalid_file', fileType:'nutrition_log', path}`, which means exit 1 and nothing written.
- **Meal sums are authoritative (D7).** Daily calories, protein, carbohydrate and fat are recomputed from `meals[]`. If a stored `totals` field differs from its meal sum by more than 1 kcal, or more than 0.5 g for a macro, the analysis emits a `stored_totals_mismatch` warning and uses the meal sum.
- Fiber (D8): if at least one meal has `fiber_g`, fiber is the sum of the meals that recorded it. Otherwise it is `not_recorded`. The importer and the stored files stay as they are.

### 1.2 Nutrition targets: nutrition plan (existing agent-written format, new schema; ADR 0001)

- Path: `data/nutrition/plans/week-<monday>.json`, written by the nutritionist agent.
- Fields the schema requires. Unknown keys are allowed through, because the same file also holds meals, notes and hydration.

```ts
// Design spec, not source.
NutritionPlanFile = {
  week_start_date: IsoDate,               // must equal <monday>
  daily_plans: Array<{
    date: IsoDate,                        // inside the week; unique (D10)
    day?: string,                         // informational only, never used to match
    nutrition: {                          // required: an entry without it is malformed (D24)
      target_kcal: number > 0,
      protein_g: number >= 0,
      carbs_g: number >= 0,
      fat_g: number >= 0,
      day_type?: string,
    },
    training?: {                          // slice 3 only
      sessions?: unknown[],               // only the count is used
      total_duration_min?: number >= 0,
    },
  }>,
}
```

- **No target set** (`reason: 'no_plan_file' | 'no_plan_entry'`) applies when the file is missing or the date has no entry.
- A file that is malformed, has a duplicate date, has a date outside the week or has an entry without `nutrition` raises `invalid_file` with `fileType:'nutrition_plan'` and a field path.
- On 2026-10-21 the existing plan file's field names were checked against this schema (names only, no values read): `week_start_date` is present, there are 7 unique ISO dates, every entry has the four numeric target fields, and `training.sessions` is an array.

### 1.3 Manual log (not read; D31)

Analysis does not read `data/nutrition/logs/YYYY-MM.json` at all. The user decided on 2026-10-21 (D31) that meal logging will move to a Fitatu integration, which research track R1 will choose. Imported Fitatu data is the only source of intake. This replaces the D9 notice and D26, and withdraws assumption A5.

### 1.4 Recorded training (slice 3)

- Path: `data/training/analysis/<monday>_activities.json`. It is read through `assertWeekPublication`, which is the existing publication-marker protection.
- Require envelope `week_start` equal to the requested Monday and an `activities` array. Accept producer ids as string or number; compare duplicates by `String(id)`. Require string `start_date_local` and `type`; moving time (seconds) and load accept numbers, null or absence. Do not require `count` or `fetched_at`.
- Group by the real YYYY-MM-DD prefix of `start_date_local`, with no timezone conversion. A malformed date, an out-of-week activity, wrong/missing envelope week or duplicate id rejects the file as `invalid_file` / `activities`; exit 1, nothing written.
- Missing file without a marker gives `kind: 'no_training_data'`. A valid empty array is known zero on every day. Legacy unmarked files are read normally. Pending publication, missing marked files or hash mismatch raise `invalid_file` / `activities`.
- Root-aware storage is additive: trailing `{ root?: string }` on `getWeekDataPaths` and `assertWeekPublication` preserves the split wellness/training paths. Existing default and `outputDir` callers are unchanged.
- **O5 confirmed 2026-10-22:** absent planned total duration is unknown (null), never zero or a partial sum. Recorded moving time and load each expose the sum of known values and the supplying activity count, displayed as "N of M activities". Missing/null values are unknown; zero activities gives sum 0 and known 0.
- **G1 confirmed 2026-10-22:** an existing plan entry without training or sessions gives null sessions and mismatch unknown. Explicit sessions [] is known zero. No plan entry/file retains D16 presence mismatch rules.

## 2. Analysis core (ADR 0002)

Public module: `src/analysis/index.ts`. Nothing outside `src/analysis/` imports deeper files.

```ts
// Design spec, not source.
interface CoreOptions { root?: string }            // default process.cwd(); the ONLY option (ADR 0002)

analyzeDay(date: string, o?: CoreOptions): Promise<DayAnalysis>;
analyzeWeek(weekRef: string, o?: CoreOptions): Promise<WeekAnalysis>;            // weekRef: see §3.1
compareTraining(weekRef: string, o?: CoreOptions): Promise<TrainingComparison>;  // slice 3
saveTrainingWeekReport(weekRef: string, o?: CoreOptions): Promise<SavedTrainingReport>; // slice 3, same report path
saveWeekReport(weekRef: string, o?: CoreOptions): Promise<SavedReport>;         // slice 2
listWeeks(o?: CoreOptions): Promise<WeekIndexEntry[]>;                          // iteration 3
render(r: DayAnalysis | WeekAnalysis | TrainingComparison, fmt?: 'text' | 'markdown'): string;

class AnalysisError extends Error {
  code: 'invalid_input' | 'invalid_file' | 'io';
  fileType?: 'nutrition_log' | 'nutrition_plan' | 'activities' | 'wellness' | 'training_analysis' | 'report';
  path?: string;          // the CLI may print it; HTTP must not send it
}
exitCodeFor(e: unknown): 1 | 2;          // invalid_input → 2; everything else → 1
httpStatusFor(e: unknown): 400 | 500;    // invalid_input → 400; everything else → 500
```

### 2.1 Result types

```ts
type Nutrient = 'calories' | 'protein_g' | 'carbs_g' | 'fat_g';
const TOLERANCE: Readonly<Record<Nutrient, number>> = {
  calories: 0.1,
  protein_g: 0.1,
  carbs_g: 0.1,
  fat_g: 0.1,
}; // D6, D21

interface NutrientComparison {
  nutrient: Nutrient;
  actual: number;
  target: number;
  delta: number; // actual − target
  deltaPct: number | null; // delta / target × 100; null when target is 0
  tolerancePct: number; // 10
  status: 'under' | 'on_target' | 'over';
}

type Fiber = { kind: 'recorded'; grams: number } | { kind: 'not_recorded' };
type Warning =
  | {
      code: 'stored_totals_mismatch';
      date: string;
      field: Nutrient | 'fiber_g';
      stored: number;
      recomputed: number;
    }
  | { code: 'stored_count_mismatch'; date: string; stored: number; recomputed: number }; // A6

type TargetState =
  | { kind: 'target_set'; dayType?: string; comparisons: Record<Nutrient, NutrientComparison> }
  | { kind: 'no_target'; reason: 'no_plan_file' | 'no_plan_entry' };

type DayAnalysis = { date: string; weekStart: string; warnings: Warning[] } & (
  | { kind: 'not_logged'; reason: 'no_week_file' | 'no_rows' }
  | {
      kind: 'logged';
      source: 'fitatu-csv';
      mealCount: number;
      intake: Record<Nutrient, number>;
      macroEnergyShare: { protein: number; carbs: number; fat: number };
      fiber: Fiber;
      target: TargetState;
    }
);

type PreviousWeek =
  | { kind: 'unavailable'; weekStart: string; reason: 'no_week_file' | 'no_logged_days' }
  | {
      kind: 'available';
      weekStart: string;
      loggedDays: number;
      averages: Record<Nutrient, number>;
      deltas: Record<Nutrient, number>;
    }; // this week − previous

type WeekAnalysis = {
  weekStart: string;
  weekEnd: string;
  days: DayAnalysis[] /* always 7, Mon→Sun */;
  warnings: Warning[];
} & (
  | { kind: 'no_logged_days'; reason: 'no_week_file' | 'no_rows' }
  | {
      kind: 'analysed';
      loggedDays: number; // "N of 7 days logged"
      averages: Record<Nutrient, number>;
      macroEnergyShare: { protein: number; carbs: number; fat: number }; // pooled, A7
      fiberRecordedDays: number; // A7: of loggedDays
      statusCounts: Record<
        Nutrient,
        { compared: number; under: number; on_target: number; over: number }
      >;
      calorieSpread: { min: number; max: number; sd: number };
      extremes: { kind: 'available'; best: string; worst: string } | { kind: 'no_targets' };
      previous: PreviousWeek;
      observations: Observation[];
    }
);

type Observation =
  | { code: 'nutrient_under'; nutrient: Nutrient; days: number; compared: number }
  | { code: 'nutrient_over'; nutrient: Nutrient; days: number; compared: number }
  | { code: 'days_not_logged'; dates: string[] }
  | { code: 'stored_totals_mismatch'; dates: string[] };

type Coverage = { sum: number; known: number };
type PlannedTraining =
  | { kind: 'no_plan_entry'; reason: 'no_plan_file' | 'no_plan_entry' }
  | { kind: 'planned'; sessions: number | null; durationMin: number | null; dayType?: string };
type RecordedTraining = { count: number; movingTimeMin: Coverage; trainingLoad: Coverage };
type TrainingComparison = { weekStart: string; nutrition: WeekAnalysis } & (
  | { kind: 'no_training_data' }
  | {
      kind: 'compared';
      days: Array<{
        date: string;
        intake: DayAnalysis;
        planned: PlannedTraining;
        recorded: RecordedTraining;
        mismatch: 'none' | 'recorded_not_planned' | 'planned_not_recorded' | 'unknown';
      }>;
    }
);
interface SavedTrainingReport {
  comparison: TrainingComparison;
  path: string;
  replaced: boolean;
  saved: boolean;
}

interface SavedReport {
  analysis: WeekAnalysis;
  path: string;
  replaced: boolean;
  saved: boolean;
} // saved=false for no_logged_days (D23)
interface WeekIndexEntry {
  weekStart: string;
  has: {
    nutritionLog: boolean;
    nutritionPlan: boolean;
    activities: boolean;
    wellness: boolean;
    trainingAnalysis: boolean;
  };
}
```

### 2.2 Calculation rules

| Rule                      | Contract                                                                                                                                                                                                                                                                                                  | Decision                       |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | -------------------------------------------------------------------------- | ------------------------------ |
| Status                    | `on_target` when `                                                                                                                                                                                                                                                                                        | actual − target                | ≤ 0.10 × target`, otherwise `under`or`over`. Computed on unrounded values. | D6                             |
| Zero macro target         | `on_target` only if actual is 0, otherwise `over`. `deltaPct` is null.                                                                                                                                                                                                                                    | A2 (confirmed 2026-10-21)      |
| Macro energy share        | Each of 4P, 4C and 9F as a share of (4P + 4C + 9F). All zero gives 0/0/0. Labelled "share of macro energy".                                                                                                                                                                                               | D7                             |
| Weekly macro energy share | **Pooled**: the macro energies (4P, 4C, 9F) are summed over all logged days and each share is taken from that total. Daily percentages are not averaged.                                                                                                                                                  | A7 (confirmed 2026-10-21)      |
| Weekly fiber              | Shown per day in the day table only, plus "fiber recorded on N of M logged days". There is no weekly fiber average or sum.                                                                                                                                                                                | A7 (confirmed 2026-10-21)      |
| Weekly averages           | Mean over **logged days only**.                                                                                                                                                                                                                                                                           | D11                            |
| Status counts             | Only over logged days that also have a target. `compared` is that number of days.                                                                                                                                                                                                                         | D11, D12                       |
| Calorie spread            | Min, max and **population** SD (divide by n) of daily calories over logged days.                                                                                                                                                                                                                          | D12, A3 (confirmed 2026-10-21) |
| Best/worst day            | Smallest and largest `                                                                                                                                                                                                                                                                                    | calories − target_kcal         | ` among logged days with a target. Ties go to the earliest date.           | D12, A4 (confirmed 2026-10-21) |
| Previous week             | Same averages for the Monday 7 days earlier. Each delta is this week minus the previous week. Both logged-day counts are always shown.                                                                                                                                                                    | D13                            |
| Observations              | Factual statements generated from the counts. No advice text.                                                                                                                                                                                                                                             | D14                            |
| Training mismatch         | `recorded_not_planned` when there are activities and the plan has 0 sessions or no entry. `planned_not_recorded` when the plan has 1 or more sessions and there are no activities. Existing entry with unknown sessions gives `unknown` (G1); otherwise `none`. Duration and load do not affect mismatch. | D16                            |
| Rounding                  | Results keep unrounded numbers. `render` shows kcal as integers, grams to 1 decimal place and percentages as integers; training minutes and load as integers, with unknown values and activity coverage stated.                                                                                           | A1 (confirmed 2026-10-21)      |

The user confirmed A1–A4 and A7 on 2026-10-21; see the [README](README.md#assumptions).

## 3. Command: `npm run nutrition:analyze`

### 3.1 Arguments

| Invocation                               | Behaviour                                                                          | Slice                       |
| ---------------------------------------- | ---------------------------------------------------------------------------------- | --------------------------- |
| `-- --date YYYY-MM-DD`                   | Prints the day analysis. Writes nothing.                                           | 1 (D1)                      |
| `-- --week <ref>`                        | Prints the week analysis and saves the report (§4).                                | 2 (D15, D22)                |
| `-- --week <ref> --training [--no-save]` | Adds training comparison, printed and saved in the same report unless `--no-save`. | 3 (O1 confirmed 2026-10-22) |
| `-- --week <ref> --no-save`              | Prints only.                                                                       | 2                           |
| `-- --help`                              | Prints usage, exit 0.                                                              | 1                           |

- `<ref>` can be a strict `YYYY-MM-DD` (any day of the week), `last`, `current` or a non-negative integer N (N weeks ago), matching `fitatu:import`.
- Dates use a new strict parser (D21). `parseDate`'s timestamp acceptance must not apply here.
- `--training` and `--no-save` require `--week`; with `--date` or alone they exit 2. Without `--training`, activities are never read and nutrition-only output is unchanged apart from generation time.
- The data root is the current working directory, the same as `fitatu:import`.

### 3.2 Outcomes

| Situation                                                                                                         | stdout/stderr                                                                     | Exit    |
| ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------- |
| Day analysed (target set or no target set)                                                                        | Report on stdout                                                                  | 0       |
| Day not logged (no week file or no rows)                                                                          | "not logged" line with its reason                                                 | 0       |
| Week analysed and saved                                                                                           | Report, then `Saved <path>` or `Replaced existing report <path>`                  | 0       |
| Week with no logged days                                                                                          | "no logged days". Nothing saved, even without `--no-save`.                        | 0 (D23) |
| Missing, invalid or contradictory arguments (`--date` and `--week` together, neither, unknown flag, invalid date) | Usage error on stderr                                                             | 2       |
| Broken nutrition log or plan file (slice 3: activities)                                                           | Error naming the file and the first failing field on stderr. Nothing written.     | 1       |
| Report write fails                                                                                                | Error on stderr. An existing report is unchanged and no temp file is left behind. | 1       |

Warnings go to stdout under the report and do not change the exit code.

## 4. Weekly nutrition report (slice 2)

- Path: `reports/nutrition/<monday>_nutrition-week-report.md`. This replaces the plan's earlier `<date>_nutrition-report.md` daily file (D15). `reports/**` is gitignored.
- Content is `render(week, 'markdown')`:
  1. Title with the week range and "N of 7 days logged".
  2. Per-day table: date, logged state, meals, calories and macros, status per nutrient, or "not logged" / "no target set".
  3. Averages, pooled macro energy share, and the number of logged days with fiber recorded (A7).
  4. Status counts, calorie spread and best/worst day.
  5. Previous-week comparison.
  6. Observations, then warnings.
  7. With `--training`, the training table follows the nutrition sections, before the footer, which also names the activities file. No logged nutrition days still means nothing saved (D23).
  8. Footer with source files, tolerance and the generation timestamp.
- Write order: the analysis must succeed and the markdown must be fully rendered first. Then check whether the file already exists (this sets `replaced`). Then `writeFileAtomic(path)`, which writes `<path>.<pid>.tmp` in the same directory, renames it over the target and removes the temp file on any error. The `weekly-storage` publication-marker protocol is not reused, because it is designed for multi-file publication.
- Windows EPERM or a locked target is reported as `io`, exit 1, and the existing report is kept.

## 5. Terminal menu: `npm run assistant` (D18, D19)

- Items: Analyse a day · Analyse a week (saves report) · Import Fitatu · View saved reports · Exit.
- Each item calls the same core or command function as the standalone command:
  - `analyzeDay`
  - `analyzeWeek`, then a confirmation prompt, then `saveWeekReport`
  - `importFitatu()` extracted from `import-cli.ts`, with a confirmation before writing
  - a listing of `reports/nutrition/`
- When stdout is not a TTY, the menu prints plain usage text and makes no Ink calls. Standalone commands are unchanged.
- Out of scope: Settings, training fetch/sync menu items, and progress bars beyond operations that already report progress. The 2.7 scraper/sync progress integration is deferred to its own decision.
- Components contain no arithmetic, file access or date maths.

## 6. Local API (iteration 3; D20, D25, ADR 0004)

- Express, bound to `127.0.0.1`, GET only, no authentication.
- Routes:

| Route                       | Body                                                          | 404 when                                                                                         |
| --------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `/api/nutrition/week/:date` | `WeekAnalysis`, computed per request, never stored            | The week's nutrition log file is missing. A file with no days returns 200 with `no_logged_days`. |
| `/api/training/week/:date`  | Stored activities (and events), validated                     | Activities file missing                                                                          |
| `/api/wellness/week/:date`  | Stored wellness, validated                                    | File missing                                                                                     |
| `/api/analysis/week/:date`  | Stored `<monday>_weekly-analysis.json` (intervals), validated | File missing                                                                                     |
| `/api/weeks`                | `WeekIndexEntry[]`                                            | Never (empty array instead)                                                                      |

- An invalid `:date` returns 400 `{error:'invalid_input'}`. A corrupt file returns 500 `{error:'invalid_file', fileType}`. The body never contains a path or file contents.
- There is no training-comparison endpoint in the API MVP (D25).
- Task 3.4 actions are deferred.

## 7. Dashboard (iteration 3)

The dashboard is React + Vite and talks only to the local API. It imports **types only** from the analysis contract and renders by `kind`. Days that are not logged appear as gaps, never as 0. It has no write controls.

The mock-up is at [mockups.html](mockups.html), using synthetic data.

## 8. Changes to existing code (deliberate)

| Change                                                                                                                                                                                                                           | Slice                                                        | Risk and mitigation                                                                                                                                                                                                                                                                      |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FileSystemNutritionRepository.load` validates schema, week and date uniqueness                                                                                                                                                  | 1                                                            | Existing logs might fail. On 2026-10-21 the one stored log passed the date/uniqueness/in-week checks (names and counts only; the zod check was not run because `node_modules` is not installed in this checkout). After merging, ask the user to run the command against their own data. |
| Remove the unused analysis schemas. `WeeklyNutritionAnalysisSchema` embeds `DailyNutritionAnalysisSchema`, so NI-01 leaves both untouched and NI-02 removes them together, along with `NutritionVarianceSchema` if it is unused. | 2 (daily + weekly), 3 (`TrainingNutritionCorrelationSchema`) | Low risk: nothing produces these schemas. Update `TECHNICAL_SPECS.md` §3.                                                                                                                                                                                                                |
| New strict ISO date parser in `date-helpers`                                                                                                                                                                                     | 1                                                            | Additive.                                                                                                                                                                                                                                                                                |
| Week-reference resolver (`YYYY-MM-DD` / `last` / `current` / N) in `cli-helpers`                                                                                                                                                 | 2                                                            | Additive. `calculateMondayFromOptions` is unchanged.                                                                                                                                                                                                                                     |
| Extract `importFitatu()` from `import-cli.ts`                                                                                                                                                                                    | 4 (menu)                                                     | Existing import tests guard behaviour and exit codes.                                                                                                                                                                                                                                    |
| `agents/roles/nutritionist.md` documents the plan-file contract (§1.2)                                                                                                                                                           | 1                                                            | The agent writes files that code now validates.                                                                                                                                                                                                                                          |
| `package.json` scripts: `nutrition:analyze` (slice 1), `assistant` (4), `server` / `dashboard` (iteration 3). Dependencies only in their own slice.                                                                              | per slice                                                    | No dependencies are installed during design.                                                                                                                                                                                                                                             |

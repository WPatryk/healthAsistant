# Technical Specifications

**Date**: January 26, 2026
**Version**: 1.0

---

## 1. Logging Infrastructure

### 1.1 Logger Configuration

**File**: `src/utils/logger.ts`

```typescript
import winston from 'winston';
import 'winston-daily-rotate-file';

interface LoggerOptions {
  module: string;
  level?: 'debug' | 'info' | 'warn' | 'error';
}

export function createLogger(options: LoggerOptions): winston.Logger {
  const { module, level = 'info' } = options;

  return winston.createLogger({
    level,
    format: winston.format.combine(
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      winston.format.printf(({ timestamp, level, message, ...meta }) => {
        const metaStr = Object.keys(meta).length ? JSON.stringify(meta) : '';
        return `${timestamp} [${module}] ${level.toUpperCase()}: ${message} ${metaStr}`;
      })
    ),
    transports: [
      new winston.transports.DailyRotateFile({
        filename: 'logs/app-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        maxFiles: '7d',
        maxSize: '10m',
      }),
      new winston.transports.Console({
        format: winston.format.combine(winston.format.colorize(), winston.format.simple()),
        silent: process.env.NODE_ENV === 'test',
      }),
    ],
  });
}
```

### 1.2 Usage Pattern

```typescript
// In each module
import { createLogger } from '../utils/logger';

const log = createLogger({ module: 'intervals-client' });

// Usage
log.info('Fetching wellness data', { date: '2026-01-26', athleteId: 'i12345' });
log.warn('Rate limit approaching', { remaining: 10 });
log.error('API request failed', { status: 500, endpoint: '/wellness' });
```

### 1.3 Log Levels

| Level   | Use Case                                               |
| ------- | ------------------------------------------------------ |
| `debug` | Detailed troubleshooting (API payloads, parsing steps) |
| `info`  | Normal operations (started, completed, counts)         |
| `warn`  | Recoverable issues (retry, fallback used)              |
| `error` | Failures requiring attention                           |

---

## 2. Fitatu Integration

### 2.1 CSV Format Specification

**Expected Fitatu Export Format** (Polish locale):

```csv
Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
26.01.2026;Śniadanie;Owsianka z bananem;450;15;65;12;8
26.01.2026;Obiad;Kurczak z ryżem;650;45;55;18;3
26.01.2026;Kolacja;Sałatka z łososiem;480;35;15;28;5
```

**Columns**:
| Polish | English | Type |
|--------|---------|------|
| Data | Date | DD.MM.YYYY |
| Posiłek | Meal Type | string |
| Nazwa | Name | string |
| Kalorie | Calories | number |
| Białko (g) | Protein | number |
| Węglowodany (g) | Carbs | number |
| Tłuszcz (g) | Fat | number |
| Błonnik (g) | Fiber | number (optional) |

### 2.2 Type Definitions

**File**: `src/types/nutrition-types.ts`

```typescript
import { z } from 'zod';

// Meal type enum
export const MealTypeSchema = z.enum([
  'breakfast', // Śniadanie
  'second_breakfast', // II Śniadanie
  'lunch', // Obiad
  'snack', // Przekąska
  'dinner', // Kolacja
]);
export type MealType = z.infer<typeof MealTypeSchema>;

// Single meal entry
export const MealEntrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mealType: MealTypeSchema,
  name: z.string().min(1),
  calories: z.number().min(0),
  protein_g: z.number().min(0),
  carbs_g: z.number().min(0),
  fat_g: z.number().min(0),
  fiber_g: z.number().min(0).optional(),
});
export type MealEntry = z.infer<typeof MealEntrySchema>;

// Nutrition totals
export const NutritionTotalsSchema = z.object({
  calories: z.number(),
  protein_g: z.number(),
  carbs_g: z.number(),
  fat_g: z.number(),
  fiber_g: z.number().optional(),
});
export type NutritionTotals = z.infer<typeof NutritionTotalsSchema>;

// Daily nutrition
export const DailyNutritionSchema = z.object({
  date: z.string(),
  meals: z.array(MealEntrySchema),
  totals: NutritionTotalsSchema,
  mealCount: z.number(),
});
export type DailyNutrition = z.infer<typeof DailyNutritionSchema>;

// Weekly nutrition
export const WeeklyNutritionSchema = z.object({
  weekStart: z.string(),
  weekEnd: z.string(),
  days: z.array(DailyNutritionSchema),
  averages: NutritionTotalsSchema,
  totalMeals: z.number(),
});
export type WeeklyNutrition = z.infer<typeof WeeklyNutritionSchema>;
```

### 2.3 Parser Implementation

**File**: `src/nutrition/fitatu-parser.ts`

The current parser returns `FitatuParseResult` (entries, parsed/skipped counts, row errors and valid date range), rather than a bare array. It validates required numeric headers before processing rows. Required calorie/protein/carbohydrate/fat cells accept complete finite nonnegative decimals, including zero and comma decimals, then round to one decimal place. Invalid rows are skipped by default; `skipInvalid: false` throws on the first invalid row. Missing required headers always fail parsing.

Fiber remains absent when its column or cell is empty. Supplied malformed fiber rejects the row. Numeric prefixes with units, exponent notation, negative values and multiple decimal separators are rejected. Supported header aliases remain in `src/nutrition/fitatu-parser.ts`.

With no explicit selector, the CLI groups valid entries into Monday–Sunday weeks and saves every represented week, without creating empty gap files. An explicit `--date` or `--week` selector limits import to that week and reports excluded valid entries. A selected week without valid entries rejects before saving and preserves existing intake. Valid rows in a mixed export still save and replace the represented or explicitly selected weeks' files. See [the import guide](../README.md#nutrition-tracking-fitatu-integration) for commands and storage.

```typescript
import { parseFitatuCsv, createWeeklyNutrition } from '../../src/nutrition/fitatu-parser.js';

const result = parseFitatuCsv(csvContent);
const weekly = createWeeklyNutrition(result.entries, '2026-01-19', '2026-01-25');
// The CLI checks weekly.totalMeals before saving.
```

### 2.4 Data Storage

**Location**: `data/nutrition/logs/YYYY-MM-DD_nutrition.json`

**Validated on load (NI-01, 2026-10-22):** `FileSystemNutritionRepository.load` and the analysis core share `validateNutritionDataFile` in `src/types/nutrition-types.ts`. A file is rejected, with an error naming the file and the first failing field, when the schema fails, `weekStart` differs from the date in the file name, `weekEnd` is not `weekStart` + 6 days, a day date is not a real date, falls outside the week or repeats, or a meal's `date` differs from its day's `date`. Any non-finite number in a day's meals, stored `totals` or `mealCount`, or a meal sum that overflows, is also rejected. Finite stored `totals` or `mealCount` values that disagree with the meals are not rejected: analysis recomputes them from the meals and warns. The importer's write path is unchanged.

```json
{
  "weekStart": "2026-01-20",
  "weekEnd": "2026-01-26",
  "importedAt": "2026-01-26T14:30:00Z",
  "source": "fitatu-csv",
  "days": [
    {
      "date": "2026-01-20",
      "meals": [
        {
          "date": "2026-01-20",
          "mealType": "breakfast",
          "name": "Owsianka z bananem",
          "calories": 450,
          "protein_g": 15,
          "carbs_g": 65,
          "fat_g": 12,
          "fiber_g": 8
        }
      ],
      "totals": {
        "calories": 2150,
        "protein_g": 145,
        "carbs_g": 220,
        "fat_g": 75,
        "fiber_g": 28
      },
      "mealCount": 4
    }
  ],
  "averages": {
    "calories": 2100,
    "protein_g": 140,
    "carbs_g": 215,
    "fat_g": 72,
    "fiber_g": 25
  },
  "totalMeals": 28
}
```

---

## 3. Nutrition Analysis

The output contracts below were inputs to the next-batch design. They do not show that the analyzers exist. **Since 2026-10-21, [next-batch-design/CONTRACTS.md](next-batch-design/CONTRACTS.md) replaces them** for the analysis results, targets, missing-data states, CLI, report and API. The user confirmed that contract and its independent review was CLEAR on 2026-10-21. In particular, the `score`, `flags`, `recommendations`, `fuelingScore` and `netCalories` fields below are not part of the accepted design (ADR 0003, ADR 0005). The original interfaces are kept for history. Update this section to point at the delivered types as each Nutrition Insights group merges.

### 3.1 Daily Analysis Output

**Implemented contract (NI-01; [PR #45](https://github.com/WPatryk/healthAsistant/pull/45) merged into `dev` on 2026-10-22 (merge commit `8d95bc5`)):** daily analysis is `analyzeDay(date, { root })` in `src/analysis/index.ts`, returning the `DayAnalysis` type in `src/analysis/types.ts` ([CONTRACTS §2.1](next-batch-design/CONTRACTS.md#21-result-types), day parts). A logged day carries the meal-sum `intake`, `mealCount`, `macroEnergyShare` (percent of 4P+4C+9F energy), `fiber` (`recorded` grams or `not_recorded`), stored-value `warnings` and a `target` that is either per-nutrient comparisons (`actual`, `target`, `delta`, `deltaPct`, `tolerancePct`, `status: under | on_target | over`) or `no_target` (`no_plan_file` / `no_plan_entry`). A day without meal rows is `not_logged` (`no_week_file` / `no_rows`). Targets come from `data/nutrition/plans/week-<monday>.json`, validated by `NutritionPlanFileSchema` in `src/types/nutrition-types.ts` ([CONTRACTS §1.2](next-batch-design/CONTRACTS.md#12-nutrition-targets-nutrition-plan-existing-agent-written-format-new-schema-adr-0001)). The command is `npm run nutrition:analyze -- --date YYYY-MM-DD` (prints only; exit 0/1/2 per [CONTRACTS §3](next-batch-design/CONTRACTS.md#3-command-npm-run-nutritionanalyze)). NI-02 removed the unused `DailyNutritionAnalysisSchema`, `WeeklyNutritionAnalysisSchema` and `NutritionVarianceSchema` from `nutrition-types.ts`.

Original interface (historical, not produced):

```typescript
interface DailyNutritionAnalysis {
  date: string;
  totals: NutritionTotals;
  macroRatios: {
    protein: number; // percentage
    carbs: number;
    fat: number;
  };
  targets: NutritionTotals; // from user profile
  variance: {
    calories: number; // actual - target (can be negative)
    protein_g: number;
    carbs_g: number;
    fat_g: number;
  };
  score: number; // 0-100
  flags: string[]; // e.g., ['low_protein', 'high_fat']
}
```

### 3.2 Weekly Analysis Output

**Implemented contract (NI-02; [PR #47](https://github.com/WPatryk/healthAsistant/pull/47) merged into `dev` on 2026-10-22 (merge commit `10258ed`)):** weekly analysis is `analyzeWeek(weekRef, { root })` and the saved report is `saveWeekReport(weekRef, { root })` in `src/analysis/index.ts`, returning `WeekAnalysis` and `SavedReport` from `src/analysis/types.ts` ([CONTRACTS §2.1](next-batch-design/CONTRACTS.md#21-result-types), week parts). `weekRef` is a strict `YYYY-MM-DD` date (any day of the week), `current`, `last` or a non-negative whole number of weeks ago, resolved by `resolveWeekReference` in `src/utils/cli-helpers.ts`; anything else is `invalid_input` (exit 2). A week always carries seven ordered `days` (`DayAnalysis`). With no logged day it is `no_logged_days` (`no_week_file` / `no_rows`); otherwise `analysed`, with `loggedDays`, `averages` over logged days only, the pooled `macroEnergyShare` (percent of 4P+4C+9F energy over all logged days), `fiberRecordedDays`, `statusCounts` (per nutrient `compared`, `under`, `on_target`, `over`, over logged days that also have a target), `calorieSpread` (min, max and population standard deviation; averages are max-normalized when their plain sum would overflow, pooled shares are computed from the logged macros scaled by the largest one, and the deviation is scaled by its largest deviation, so valid finite inputs near either end of the number range neither overflow to `Infinity`/`NaN` nor lose a tiny positive macro to a zero share), `extremes` (`best` / `worst` by absolute calorie difference from target, earliest date on ties, or `no_targets`), `previous` (`available` with the previous week's `averages`, `deltas` = this week − previous and its `loggedDays`, or `unavailable` with `no_week_file` / `no_logged_days`), factual `observations` and `warnings`. `render(week, 'text' | 'markdown')` formats it; markdown is the saved report ([CONTRACTS §4](next-batch-design/CONTRACTS.md#4-weekly-nutrition-report-slice-2)) with a footer naming the source files, the tolerance and the generation timestamp. `saveWeekReport` writes `reports/nutrition/<monday>_nutrition-week-report.md` only after the analysis and rendering succeed, through `writeFileAtomic` in `src/utils/atomic-write.ts` (`<path>.<pid>.tmp` in the same directory, renamed over the target, removed on any error); a failure is `AnalysisError` `io` and keeps an existing report. A week with no logged days is never saved (`saved: false`). The command is `npm run nutrition:analyze -- --week <ref> [--no-save]` (exit 0/1/2 per [CONTRACTS §3](next-batch-design/CONTRACTS.md#3-command-npm-run-nutritionanalyze); `--no-save` is valid only with `--week`). The original interface below is historical; its schema was removed in NI-02.

Original interface (historical, not produced):

```typescript
interface WeeklyNutritionAnalysis {
  weekStart: string;
  weekEnd: string;
  dailyAnalyses: DailyNutritionAnalysis[];
  weeklyAverages: NutritionTotals;
  weeklyScore: number;
  consistency: {
    score: number; // 0-100 (how consistent across days)
    bestDay: string;
    worstDay: string;
    variance: number; // standard deviation of daily calories
  };
  trends: {
    vsLastWeek: {
      calorieChange: number;
      proteinChange: number;
    };
  };
  recommendations: string[];
}
```

### 3.3 Planned versus recorded training (NI-03)

The unused `TrainingNutritionCorrelationSchema` and its inferred type are removed in NI-03. Their earlier energy-balance interface is superseded by ADR 0003 and ADR 0005. The current contract is [CONTRACTS §2.1](next-batch-design/CONTRACTS.md#21-result-types): `TrainingComparison` carries the week's nutrition and either `no_training_data` or seven compared days. Planned sessions/duration can be null (unknown); recorded moving minutes/load each carry `{ sum, known }` alongside activity count. Presence alone determines mismatch, with G1 unknown sessions producing unknown mismatch.

`compareTraining(weekRef, { root })` reads only. `saveTrainingWeekReport` saves the same weekly report path as `saveWeekReport`, using the same atomic-write order and io mapping. The command is `npm run nutrition:analyze -- --week <ref> --training [--no-save]`. Without the flag, activities are not read. See [recorded input validation](next-batch-design/CONTRACTS.md#14-recorded-training-slice-3). NI-03 is pending verification, review and publication, not merged.

---

## 4. Enhanced CLI (Ink)

### 4.1 Component Structure

```
src/cli/
├── index.tsx           # Entry point
├── app.tsx             # Main application
├── components/
│   ├── MainMenu.tsx    # Interactive menu
│   ├── Progress.tsx    # Progress bar
│   ├── Spinner.tsx     # Loading spinner
│   ├── StatusLine.tsx  # Status updates
│   ├── Output.tsx      # Styled output
│   ├── Table.tsx       # Data tables
│   └── Box.tsx         # Section containers
├── screens/
│   ├── SyncScreen.tsx  # TrainingPeaks sync
│   ├── ImportScreen.tsx # Fitatu import
│   ├── AnalyzeScreen.tsx # Analysis view
│   └── SettingsScreen.tsx # Settings
└── hooks/
    ├── useAsync.ts     # Async operation hook
    └── useProgress.ts  # Progress tracking
```

### 4.2 Main Menu Options

```typescript
const MENU_OPTIONS = [
  { label: 'Sync TrainingPeaks', value: 'sync-tp' },
  { label: 'Import Fitatu CSV', value: 'import-fitatu' },
  { label: 'Analyze Week', value: 'analyze' },
  { label: 'View Reports', value: 'reports' },
  { label: 'Settings', value: 'settings' },
  { label: 'Exit', value: 'exit' },
];
```

### 4.3 Progress Component API

```typescript
interface ProgressProps {
  label: string;
  current: number;
  total: number;
  showPercentage?: boolean;
  showETA?: boolean;
}

// Usage
<Progress
  label="Scraping workouts"
  current={3}
  total={7}
  showPercentage
/>
// Output: Scraping workouts [=====>    ] 43% (3/7)
```

---

## 5. Web Dashboard API

### 5.1 API Endpoints

| Method | Endpoint                    | Description             |
| ------ | --------------------------- | ----------------------- |
| GET    | `/api/health`               | Server health check     |
| GET    | `/api/weeks`                | List available weeks    |
| GET    | `/api/training/week/:date`  | Training data for week  |
| GET    | `/api/nutrition/week/:date` | Nutrition data for week |
| GET    | `/api/wellness/week/:date`  | Wellness data for week  |
| GET    | `/api/analysis/week/:date`  | Combined analysis       |
| POST   | `/api/sync/trainingpeaks`   | Trigger TP sync         |
| POST   | `/api/import/fitatu`        | Upload Fitatu CSV       |
| GET    | `/api/jobs/:id`             | Check job status        |

### 5.2 Response Formats

**GET /api/training/week/:date**

```json
{
  "weekStart": "2026-01-20",
  "weekEnd": "2026-01-26",
  "workouts": [...],
  "summary": {
    "totalDuration": 480,
    "totalTSS": 320,
    "byDiscipline": {
      "Run": { "count": 3, "duration": 180 },
      "Bike": { "count": 2, "duration": 240 },
      "Swim": { "count": 1, "duration": 60 }
    }
  }
}
```

**POST /api/sync/trainingpeaks**

```json
// Request
{ "date": "2026-01-20" }

// Response
{
  "jobId": "job_abc123",
  "status": "running",
  "startedAt": "2026-01-26T14:30:00Z"
}
```

**GET /api/jobs/:id**

```json
{
  "jobId": "job_abc123",
  "status": "completed", // running | completed | failed
  "startedAt": "2026-01-26T14:30:00Z",
  "completedAt": "2026-01-26T14:32:00Z",
  "result": {
    "synced": 7,
    "updated": 2,
    "created": 5
  }
}
```

### 5.3 Error Responses

```json
{
  "error": {
    "code": "WEEK_NOT_FOUND",
    "message": "No data found for week starting 2026-01-20",
    "details": {}
  }
}
```

**Error Codes**:
| Code | HTTP Status | Description |
|------|-------------|-------------|
| `WEEK_NOT_FOUND` | 404 | No data for requested week |
| `INVALID_DATE` | 400 | Date format invalid |
| `JOB_NOT_FOUND` | 404 | Job ID not found |
| `SYNC_IN_PROGRESS` | 409 | Another sync already running |
| `INTERNAL_ERROR` | 500 | Server error |

---

## 6. Dashboard Frontend

### 6.1 Tech Stack

| Layer     | Technology              |
| --------- | ----------------------- |
| Framework | React 18 + TypeScript   |
| Build     | Vite                    |
| Styling   | Tailwind CSS            |
| Routing   | React Router v6         |
| Charts    | Recharts                |
| HTTP      | fetch / SWR for caching |

### 6.2 Page Structure

```
dashboard/src/
├── pages/
│   ├── Home.tsx           # Week overview
│   ├── Training.tsx       # Training details
│   ├── Nutrition.tsx      # Nutrition details
│   ├── Wellness.tsx       # Wellness details
│   └── Settings.tsx       # App settings
├── components/
│   ├── layout/
│   │   ├── Header.tsx
│   │   ├── Sidebar.tsx
│   │   └── MainLayout.tsx
│   ├── charts/
│   │   ├── TrainingLoadChart.tsx
│   │   ├── MacroChart.tsx
│   │   ├── WellnessChart.tsx
│   │   └── ComparisonChart.tsx
│   ├── cards/
│   │   ├── SummaryCard.tsx
│   │   ├── WorkoutCard.tsx
│   │   └── MealCard.tsx
│   └── common/
│       ├── WeekSelector.tsx
│       ├── LoadingState.tsx
│       └── ErrorState.tsx
├── hooks/
│   ├── useWeekData.ts
│   ├── useTraining.ts
│   └── useNutrition.ts
└── api/
    └── client.ts
```

### 6.3 Color Scheme

| Element    | Color  | Hex     |
| ---------- | ------ | ------- |
| Primary    | Blue   | #3B82F6 |
| Success    | Green  | #10B981 |
| Warning    | Yellow | #F59E0B |
| Error      | Red    | #EF4444 |
| Background | Gray   | #F3F4F6 |
| Card       | White  | #FFFFFF |

### 6.4 Responsive Breakpoints

| Breakpoint | Width      | Layout                    |
| ---------- | ---------- | ------------------------- |
| Mobile     | < 640px    | Single column, bottom nav |
| Tablet     | 640-1024px | Collapsible sidebar       |
| Desktop    | > 1024px   | Full sidebar              |

---

## 7. File Structure After Implementation

```
healthAssistant/
├── src/
│   ├── cli/                    # NEW: Ink CLI
│   │   ├── index.tsx
│   │   ├── app.tsx
│   │   └── components/
│   ├── nutrition/              # NEW: Nutrition module
│   │   ├── fitatu-parser.ts
│   │   ├── analyze-daily.ts
│   │   ├── analyze-week.ts
│   │   ├── training-correlation.ts
│   │   ├── import-fitatu.ts
│   │   ├── cli.ts
│   │   └── index.ts
│   ├── server/                 # NEW: Express server
│   │   ├── index.ts
│   │   ├── app.ts
│   │   ├── routes/
│   │   ├── middleware/
│   │   └── services/
│   ├── utils/
│   │   ├── logger.ts           # NEW: Winston logger
│   │   └── ...
│   └── types/
│       ├── nutrition-types.ts  # NEW: Nutrition types
│       └── ...
├── dashboard/                  # NEW: React dashboard
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
├── logs/                       # NEW: Log files
│   └── app-YYYY-MM-DD.log
├── tests/
│   ├── unit/
│   │   ├── nutrition/          # NEW
│   │   └── scrapers/           # ENHANCED
│   └── integration/
│       └── api/                # NEW
└── docs/planning/
    ├── HYBRID_IMPLEMENTATION_PLAN.md
    ├── TASK_TRACKER.md
    └── TECHNICAL_SPECS.md      # This file
```

---

_Document version: 1.0_
_Last updated: January 26, 2026_

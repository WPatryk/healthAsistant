# Weekly training storage

Fetch and weekly analysis share [weekly-storage.ts](../src/repositories/weekly-storage.ts) for raw wellness, activity and event paths, writes and reads. This includes single-week fetches, historical ranges, skip/forced fetches, current-week analysis and activity history. The client continues to own remote response validation, retries and deadlines. Analysis calculations and derived report formats are unchanged.

## Commands and paths

The existing commands still work:

```sh
npm run intervals:fetch -- --date 2026-01-12
npm run intervals:analyze -- --date 2026-01-12
```

Dates select the containing Monday–Sunday week. Existing `--week` selectors and fetch `--from` / `--to` ranges are unchanged. Fetch `--force` overwrites existing weekly data. Without it, fetch skips a week when all three raw filenames exist; this remains an existence check, rather than a content or complete-publication check.

| Content | Default path |
| --- | --- |
| Wellness | `data/health/wellness/YYYY-MM-DD_wellness.json` |
| Activities | `data/training/analysis/YYYY-MM-DD_activities.json` |
| Events / planned workouts | `data/training/analysis/YYYY-MM-DD_events.json` |
| Derived analysis | `data/training/analysis/YYYY-MM-DD_weekly-analysis.json` |
| Recovery report | `reports/training/YYYY-MM-DD_recovery-summary.md` |
| Plan comparison report | `reports/training/YYYY-MM-DD_plan-comparison-summary.md` |

Use the same `--output` directory for both commands to co-locate raw inputs and analysis. Reports then go under that directory's `reports/` subdirectory. Both paths are relative to the working directory unless absolute paths are supplied.

```sh
npm run intervals:fetch -- --date 2026-01-12 --output .planning/weekly-example
npm run intervals:analyze -- --date 2026-01-12 --output .planning/weekly-example
```

These commands fetch remote data using the configured athlete. Automated verification uses a disposable loopback server and dummy credentials through the existing `INTERVALS_API_KEY`, `INTERVALS_ATHLETE_ID` and `INTERVALS_BASE_URL` environment variables.

## Saved format and read outcomes

Each raw file keeps its existing envelope. The collection key is `wellness`, `activities` or `events`:

```json
{
  "fetched_at": "2026-01-19T08:00:00.000Z",
  "week_start": "2026-01-12",
  "count": 0,
  "activities": []
}
```

The writer retains these four fields, pretty JSON formatting and existing filenames. Readers accept existing valid envelopes, including extra metadata and record fields; they do not rewrite inputs or require a new marker. The named collection must be an array, including an empty array for a confirmed empty week. Missing collections and non-array collections are invalid, rather than evidence of an empty week. This is envelope validation; it does not introduce stricter record schemas for saved legacy data or enforce metadata counts/dates.

| Input condition | Analysis outcome |
| --- | --- |
| Missing required current wellness or activities | Exit 1; `Weekly data not found: <path>` |
| Malformed JSON in a present raw file | Exit 1; `Invalid weekly data: <path> (malformed JSON)` |
| Missing/non-array named collection | Exit 1; `Invalid weekly data: <path> (expected "<collection>" array)` |
| Missing optional current events file | Continue; skip plan comparison |
| Valid empty events array | Continue; no plan comparison |
| Missing/corrupt historical activities | Continue without that history; corrupt history logs a warning |

The same required-read errors come from the shared storage module for every collection. Analysis deliberately treats missing plan and historical inputs differently from required current inputs. It reads all current raw inputs before writing analysis or reports, so missing/invalid current input does not replace previously saved reports. An absent prior week gives `previous_week_load: null`; a valid empty prior week gives `0`. Up to six prior weeks still feed fitness calculations, while weekly totals use only the target week.

Fetch still writes the three raw files sequentially. An interrupted write can leave a partial or mixed week, and filename-only reuse can skip corrupt content. Complete refresh publication is separate local ticket 10 / Group11; this structural change does not implement it. No personal-data migration is required.

## Tests and retired implementations

The unused activity and wellness repository classes, their barrel and 39 mock-only repository tests were retired after repository-wide caller searches. The six old loader mock tests were replaced with actual disk storage tests. Fetch's existing envelope/path tests now import the storage module used by production. The nutrition repository remains independent.

Run the storage contract and fetch-to-analysis seam tests with installed tools:

```sh
npx --no-install vitest run tests/unit/repositories/weekly-storage.test.ts tests/integration/intervals/weekly-storage.test.ts
npx --no-install tsc --noEmit
```

The seam test uses real argument parsing, the API client, files, analysis and reports with only remote transport replaced. Separate real-run evidence exercises the actual CLI in child processes against loopback HTTP with production retry/deadline constants. Pinned fixtures live in [tests/fixtures/intervals](../tests/fixtures/intervals); legacy envelopes were captured from the pre-change CLI. Their expected analysis was captured before migration: 180 TSS, 3 hours, 60 km, 2 activities, HRV 62 ms, resting heart rate 46 bpm and sleep 7.5 hours.

Implementation verification, independent review and merged delivery are separate states. The Group10 handoff records the exact checked snapshot; independent review and publication remain with the coordinator.

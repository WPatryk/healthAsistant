# Weekly training storage

Fetch and weekly analysis share [weekly-storage.ts](../src/repositories/weekly-storage.ts) for raw wellness, activity and event paths, writes and reads. This includes single-week fetches, historical ranges, skip/forced fetches, current-week analysis and activity history. The client continues to own remote response validation, retries and deadlines. Raw file contracts and derived report formats are unchanged. Current sport matching and load-bucket behavior is described in [plan comparison guidance](README.md#plan-vs-actual-comparison).

## Commands and paths

The existing commands still work:

```sh
npm run intervals:fetch -- --date 2026-01-12
npm run intervals:analyze -- --date 2026-01-12
```

Dates select the containing Monday–Sunday week. Fetch `--force` refreshes existing weekly data. Without it, fetch skips only a complete published week or an unmarked legacy week with all three valid collection envelopes. Corrupt or incomplete weeks are fetched again. Single-week and range modes use the same rule.

### Calendar dates and week selectors

Fetch, analysis, nutrition import, calendar sync and combined import/sync share one date parser and week selector. `--date YYYY-MM-DD` means a real date in the process's local calendar, at local midnight; Monday stays in its own week in both Europe/Budapest and America/New_York. Fetch `--from` and `--to` use that same convention and include every containing week. Daylight-saving changes do not change the selected Monday, Sunday or remote query dates. Impossible dates such as `2026-02-30` fail before saving. Timestamp input must be strict ISO 8601 (`YYYY-MM-DDTHH:mm[:ss[.fff]]` with optional `Z` or offset) with a real calendar day, so `2026-02-30T00:00:00` and free text such as `Tue Feb 30 2026` fail. Valid ISO timestamps still represent their original instant; their local day depends on the timezone. `npm run nutrition:analyze -- --date` is stricter: it accepts only a real `YYYY-MM-DD` date (`parseIsoDate` / `isIsoDate` in `src/utils/date-helpers.ts`) and rejects timestamps with exit code 2.

`--week current` and `--week 0` select this week's Monday, `--week last` and `--week 1` select the previous Monday, and `--week N` accepts a nonnegative whole decimal count of weeks ago. Values such as `2garbage`, `1.9`, `2.0`, negative counts, empty values and counts beyond the supported date range fail. Analysis `--compare N` requires a whole decimal count of at least 2. If both `--date` and `--week` are supplied, the date retains precedence. Without either selector, fetch/analysis/sync select the current week; nutrition imports every represented CSV week.

Relative selectors use the actual current local date. The process timezone defaults to the operating system; set `TZ` in the child process environment when running with another timezone. Use the same timezone for related commands. Numeric selectors count calendar weeks rather than fixed 168-hour intervals. This selection behavior does not change saved generation timestamps. Weekly CTL/ATL/TSB is the exception for activities: the 42-day window now compares each activity's local calendar day with local-midnight window edges, so activities on the Sunday of the target week (east of UTC, e.g. Europe/Budapest) and on the first day of the window (west of UTC, e.g. America/New_York) that were previously dropped are now included. Weeks re-analysed after this change can therefore differ from older saved reports. Analysis validates only the date portion of an activity's `start_date_local` (the text before `T`): a value such as `not-a-date` now stops the whole analysis with a clear error instead of being skipped, while an invalid time portion such as `2026-10-18T25:00:00` is still accepted. Fetch only checks that the field is a string and saves such activities unchanged.

```sh
npm run intervals:fetch -- --date 2026-10-12
npm run intervals:fetch -- --from 2026-03-29 --to 2026-03-30
npm run intervals:analyze -- --week 2
npm run intervals:analyze -- --compare 2 --date 2026-10-19
npm run fitatu:import -- --file export.csv --week 0
```

The first command queries 2026-10-12 through 2026-10-18. The range includes the weeks beginning 2026-03-23 and 2026-03-30. Offline child-process tests cover Mondays, leap day and both zones' spring/autumn clock changes. Group 13's retained real-run evidence exercises the actual nutrition, analysis and loopback fetch commands with isolated synthetic files; live calendar writes are not part of that verification.

| Content | Default path |
| --- | --- |
| Wellness | `data/health/wellness/YYYY-MM-DD_wellness.json` |
| Activities | `data/training/analysis/YYYY-MM-DD_activities.json` |
| Events / planned workouts | `data/training/analysis/YYYY-MM-DD_events.json` |
| Publication record | `data/training/analysis/YYYY-MM-DD_publication.json` |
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

The writer retains these four fields, pretty JSON formatting and existing filenames. Readers accept existing valid envelopes, including extra metadata and record fields; reading does not rewrite inputs. Unmarked legacy files do not require a publication record. The named collection must be an array, including an empty array for a confirmed empty week. Missing collections and non-array collections are invalid, rather than evidence of an empty week. This is envelope validation; it does not introduce stricter record schemas for saved legacy data or enforce metadata counts/dates.

| Input condition | Analysis outcome |
| --- | --- |
| Pending, invalid or mismatched publication record | Exit 1; `Incomplete weekly publication: <path>. Run intervals:fetch again.` |
| Missing required current wellness or activities | Exit 1; `Weekly data not found: <path>` |
| Malformed JSON in a present raw file | Exit 1; `Invalid weekly data: <path> (malformed JSON)` |
| Missing/non-array named collection | Exit 1; `Invalid weekly data: <path> (expected "<collection>" array)` |
| Missing optional current events file in an unmarked legacy week | Continue; skip plan comparison |
| Valid empty events array | Continue; no plan comparison |
| Missing/corrupt or incompletely published historical activities | Continue without that history; present rejected history logs a warning |

The same required-read errors come from the shared storage module for every collection. Analysis deliberately treats missing plan and historical inputs differently from required current inputs. It reads all current raw inputs before writing analysis or reports, so missing/invalid current input does not replace previously saved reports. An absent prior week gives `previous_week_load: null`; a valid empty prior week gives `0`. Up to six prior weeks still feed fitness calculations, while weekly totals use only the target week.

## Complete refresh publication and recovery

Fetch stages each envelope beside its destination as `<raw-path>.staged`. After all three are ready, it writes a `pending` publication record, replaces the three raw files, then replaces the record with `complete` and the SHA-256 hash of each file. Completion becomes visible only after the last replacement. The record lives beside activities, including with custom `--output`; it covers wellness in its separate default directory too. Existing envelope fields and extra legacy metadata are unchanged.

Fetch reuse and every raw analysis path check this record through `assertWeekPublication`. A marked week requires `complete` and all three matching file hashes, including events. Analysis checks the current week before reading wellness, activities or optional plans; each historical week is checked before its activity input is used. `hasWeekData` additionally validates all three collection arrays before skipping. Unmarked legacy analysis retains optional events and activity-only history, while legacy fetch skips require three valid arrays. No migration or personal-file rewrite occurs on read.

A failed staging write leaves the previous complete inputs usable. Once replacement starts, a failed write or rename leaves the record pending or invalid, so analysis rejects the week and fetch cannot skip it. Rerun the same fetch command (without needing `--force`), then run analysis. Retrying overwrites leftover staging files. Keep the publication record; deleting it could incorrectly turn mixed files into apparent legacy input. Existing derived analyses/reports are preserved on rejected analysis and are regenerated only by a successful analysis run. `--compare` reads those saved derived analyses as historical reports; it does not reread raw files or prove they reflect a later refresh.

This protocol is verified for sequential local runs and filesystem failures at staging, invalidation, raw replacement and final completion boundaries. Run fetch and analysis serially for a given week/output. It does not provide a cross-process lock or a consistent concurrent-reader snapshot, nor demonstrate durability under power loss. Staging filenames are shared by retries; simultaneous publishers are unsupported. No database, backfill, date-selection or remote retry policy changes are included.

## Tests and retired implementations

The unused activity and wellness repository classes, their barrel and 39 mock-only repository tests were retired after repository-wide caller searches. The six old loader mock tests were replaced with actual disk storage tests. Fetch's existing envelope/path tests now import the storage module used by production. The nutrition repository remains independent.

Run the storage contract and fetch-to-analysis seam tests with installed tools:

```sh
npx --no-install vitest run tests/unit/repositories/weekly-storage.test.ts tests/integration/intervals/weekly-storage.test.ts tests/integration/intervals/weekly-publication.test.ts
npx --no-install tsc --noEmit
```

The seam test uses real argument parsing, the API client, files, analysis and reports with only remote transport replaced. Separate real-run evidence exercises the actual CLI in child processes against loopback HTTP with production retry/deadline constants. Pinned fixtures live in [tests/fixtures/intervals](../tests/fixtures/intervals); legacy envelopes were captured from the pre-change CLI. Their expected analysis was captured before migration: 180 TSS, 3 hours, 60 km, 2 activities, HRV 62 ms, resting heart rate 46 bpm and sleep 7.5 hours.

Implementation verification, independent review and merged delivery are separate states. Group10 was independently cleared and merged in [PR #31](https://github.com/WPatryk/healthAsistant/pull/31), available in this base at `d258e82`. [Group11 evidence](../.planning/feature-hybrid-iteration-1/group-11/SUMMARY.md) covers publication tests and actual CLI interruptions/recovery. Fresh independent review and delivery of Group11 remain with the coordinator.

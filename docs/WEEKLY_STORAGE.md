# Weekly training storage

Fetch and weekly analysis share [weekly-storage.ts](../src/repositories/weekly-storage.ts) for raw wellness, activity and event paths, writes and reads. This includes single-week fetches, historical ranges, skip/forced fetches, current-week analysis and activity history. The client continues to own remote response validation, retries and deadlines. Raw file contracts and derived report formats are unchanged. Current sport matching and load-bucket behavior is described in [plan comparison guidance](README.md#plan-vs-actual-comparison).

## Commands and paths

The existing commands still work:

```sh
npm run intervals:fetch -- --date 2026-01-12
npm run intervals:analyze -- --date 2026-01-12
```

Dates select the containing Monday–Sunday week. Existing `--week` selectors and fetch `--from` / `--to` ranges are unchanged. Fetch `--force` refreshes existing weekly data. Without it, fetch skips only a complete published week or an unmarked legacy week with all three valid collection envelopes. Corrupt or incomplete weeks are fetched again. Single-week and range modes use the same rule.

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

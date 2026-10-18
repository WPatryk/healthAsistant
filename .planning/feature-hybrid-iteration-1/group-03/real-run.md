# Real-run proof — Group 03

The actual scraper CLI and combined import-and-sync CLI ran in child processes with installed Chromium against five local HTTP fixture pages. Page reading, calendar navigation, parsing, workout conversion and plan persistence are the production implementation. No page/transport/extraction methods were mocked in these runs. No live account was accessed.

## Outcomes

- Baseline: valid week saved seven entries, including six invented date-only entries; an empty week saved seven invented entries. Missing, unreadable and wrong-week pages overwrote the seeded plan before the combined workflow later failed. Inspect `baseline-cli.json`, including output and hashes.
- Ticket 03: valid week saves one session, empty week saves zero, and all three rejected reads exit 1 before sync and preserve the seed bytes. Inspect `ticket-03-cli.json`.
- Final: valid week saves one Bike session with 90 minutes (`1 hour × 60 + 30 minutes`), description and coach notes intact. Confirmed empty week saves zero workouts. Missing day, missing activities container and wrong week each exit 1; old plan hashes match exactly and the sync step never starts. Inspect `final-cli.json` and `final-cli.txt`.
- Calendar writes: failure runs invoke the real combined workflow; its output never reaches Step 2 and the scraper subprocess exits 1. The local fixture server sees GET only. Successful calendar payload behavior is covered separately by the sync regression, with mocked calendar transport (90 minutes becomes pinned 5400 seconds). No live sync success is claimed.

## Technical reference

Run from this worktree root: `node .planning/feature-hybrid-iteration-1/group-03/run-cli.mjs final` (exit 0).

Prerequisites: installed Node, tsx, Playwright and Chromium; node_modules junction points to the pre-existing coordinator installation. No installs. The runner copies only source and package.json into an isolated OS temporary root, links installed dependencies, supplies synthetic localhost credentials through supported environment settings and seeds synthetic plans. Source config derives persistence paths from this copied root, so personal data cannot be overwritten. Local fixtures have visible day containers and attached activities containers to represent confirmed rest days.

The JSON record includes exact executable/arguments/cwd, base revision, SHA-256 identities for the changed production files and combined entry point, fixture hashes, expected outcomes, process statuses, stdout/stderr, before/after file contents and hashes, and HTTP request records. Each fixture HTML is retained alongside the logs. Successful CLI screenshots remain in the recorded temporary root under data/screenshots; the generated pages are retained here for repeatability. The final source hashes, rather than the pre-implementation HEAD alone, bind proof to the delivered implementation. Review snapshot records add the full diff identity. Local fixture behavior is verified; current live TrainingPeaks selectors/authentication remain unverified.

Earlier fixture development found empty HTML containers had zero height, so the baseline fixture was corrected to make calendar/day containers visible before retained baseline evidence was captured. Those earlier exploratory results are not acceptance evidence.

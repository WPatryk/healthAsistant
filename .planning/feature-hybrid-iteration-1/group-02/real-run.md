# Group 02 real CLI verification

Verified on 2026-10-18. All six final scenarios passed with the real argument parser, CSV parser, week construction and filesystem repository. No mocks, network calls, credentials or personal intake were used. Each subprocess ran in a newly created operating-system temporary directory. The absolute command paths, working directories, fixture text and SHA-256 identities, exit statuses, complete console output, before/after JSON and hashes are retained in [final-cli.json](final-cli.json). Those directories are retained locally for inspection.

## Technical reference

Working directory: D:/workspace/health-assistant/healthAsistant-group-02.

Prerequisites: Node v24.21.0, npm 11.19.0, existing installed project dependencies. The worktree's ignored node_modules junction points to the coordinator's installed dependencies; no installation or package mutation occurred. NODE_ENV=development and VITEST=false enable normal CLI diagnostics in the child processes.

Command: `node .planning/feature-hybrid-iteration-1/group-02/run-cli.mjs final`; exit 0. [Console summary](real-run-output.txt). Runner launches `node <absolute node_modules/tsx/dist/cli.mjs> <absolute src/nutrition/import-cli.ts> --file <temporary input.csv> --date 2026-01-20` in each isolated directory. This is the actual entry point behind `npm run fitatu:import`.

Base revision: 40708f62adb164b22a27592c8259c2cabcd2ccc8. Exact source SHA-256 values are in final-cli.json under implementation; the reviewed patch and snapshot manifest bind the complete changes and documentation to the final commit. Source contents did not change after this run unless a later review/run explicitly supersedes it.

## Acceptance outcomes

- Valid selected week: exit 0, two meals on 2026-01-20, stored week 2026-01-19 through 2026-01-25. Decimal meal totals 450.5 kcal, 15.2 protein, 65.8 carbs, 12.3 fat, 8.1 fiber; legitimate zero meal retained with absent fiber. Existing integer averages remain 451/15/66/12/8. Captured at baseline, independently checked against the fixture arithmetic, then pinned in expected-valid.json. Only the import timestamp is excluded from exact stored-content comparison.
- Absent selected week: exit 1, actionable selected-week diagnostic with --date/--week/export advice; prior bytes and hash unchanged.
- Missing required calorie header: exit 1, missing-header error naming all accepted aliases; prior bytes and hash unchanged.
- Malformed required numeric string 450kcal: exit 1, one skipped row and numeric diagnostic; prior bytes and hash unchanged.
- Fully rejected selection: a valid earlier-week row plus BAD calories in selected week; exit 1, one skipped row, selected-week diagnostic; prior bytes and hash unchanged. This exercises the interaction of tickets 02 and 15.
- Mixed selected rows: exit 0, one skipped row with Row 4 diagnostic; exact saved data matches the independently pinned two-meal fixture, excluding timestamp.

The runner asserts final exit statuses, rejected-import byte preservation and successful stored content. The initial [baseline capture](baseline-cli.json) demonstrates all rejected cases incorrectly exiting 0 and overwriting intake. [Ticket 02 capture](ticket-02-cli.json) records the sequential guard fix before numeric validation; its remaining numeric failures are historical, not final outcomes. Automated subprocess tests additionally exercise each required header and each required numeric field.

No live-write capability is needed for this offline workflow. There is no real-run blocker.

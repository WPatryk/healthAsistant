# Checks — Group 03

- Baseline source check and both ticket source checks: `npx --no-install tsc --noEmit`, exit 0 (empty output files).
- Ticket 03 expected failures: three page rejection assertions failed against baseline; orchestration regression showed rest-day placeholders and silently skipped extraction. Retained in ticket-03-red.txt and ticket-03-sync-red.txt.
- Ticket 03 green: 88 tests in four explicit files, exit 0, ticket-03-green.txt.
- Ticket 16 capture: parser and conversion returned 30 for `1h 30min`; expected by independent arithmetic is 90. Captured before fix in ticket-16-capture.txt. Two expected regression failures retained in ticket-16-red.txt. Clock, minutes-only, hours-only and short compound formats remain covered.
- Combined focused gate: 228 tests in six files, exit 0, final-tests.txt. Source check exit 0, final-types.txt. Changed-file ESLint exit 0, eslint.txt. Formatting output in prettier.txt and test-format.txt; final check recorded separately.
- Actual browser/CLI proof: five final cases pass, runner exit 0; see real-run.md. Three failures preserve the exact synthetic plan bytes and abort before sync. No live calendar writes.
- Fresh independent Codex review is CLEAR (review-round-1.md). Normal implementation commit hook passes 907 tests in 30 files plus source type checking and staged lint/format (hook-implementation.txt). Hooks changed no reviewed source bytes (post-hook-source-check.json). PR #23 is open and linked; merge remains pending. Final handoff metadata review is recorded separately.

## Technical reference

Working directory: isolated Group 03 worktree. Base: d375d443af1aeb3466430880aec57f1fb04b4810. Focused test files: tests/unit/utils/date-helpers.test.ts, tests/unit/scrapers/pages/calendar-page.test.ts, tests/unit/scrapers/trainingpeaks-scraper.test.ts, tests/unit/scrapers/scraper-sync.test.ts, tests/unit/intervals/sync/sync-week.test.ts, tests/unit/intervals/sync/mapper.test.ts. Full suite runs only through the normal commit hook. Test-inclusive type checking is not a gate on this base (ticket 19 remains separate).

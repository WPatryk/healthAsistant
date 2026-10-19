## Summary

Keep confirmed rest days out of imported workouts, abort unreadable calendar imports before saving or syncing, and preserve hours in compound durations. Update the roadmap, tracker, guides and Group 03 evidence/report.

## Test plan

- Fresh independent Codex review: CLEAR for tickets 03/16 and documentation/evidence.
- 228 focused tests; source type check and changed-file lint/format pass.
- Five actual Chromium/CLI runs against local fixtures: valid 90-minute session, empty week, missing day, unreadable day and wrong week. Rejected imports preserve saved bytes and stop before sync.
- Normal commit hooks: 907 tests in 30 files pass. No live TrainingPeaks/calendar writes; existing repository-wide report lint failures remain separate.

Evidence: `.planning/feature-hybrid-iteration-1/group-03/SUMMARY.md` and `real-run.md`. Merge remains pending.

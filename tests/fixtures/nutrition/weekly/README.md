# Synthetic weekly-analysis fixtures (NI-02)

All values are invented. Tests copy `data/` into a temporary root or working directory; never point analysis at the real `data/`. Regenerate nothing by hand: the logs are plain JSON written once and pinned by hand-computed expectations.

| File                                                               | Scenarios                                                                                                                                                                                    |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `logs/2026-02-09_nutrition.json` + `plans/week-2026-02-09.json`    | S14 partial week: Mon, Tue, Wed, Fri, Sun logged (Thu has `meals: []`, Sat has no entry); targets for Mon, Tue, Wed, Fri (none for Sun); Fri stored calories 2110 vs meal sum 2100 (warning) |
| `logs/2026-02-02_nutrition.json`                                   | S17 previous week with one logged day (2026-02-03: 450 kcal / 25 P / 50 C / 15 F); S16 `no_week_file` for its own previous week (2026-01-26 has no log)                                      |
| `logs/2026-02-16_nutrition.json`                                   | S15 `no_rows` (one day with `meals: []`); previous week of 2026-02-23 for S16 `no_logged_days`                                                                                               |
| `logs/2026-02-23_nutrition.json`                                   | S16 week whose previous week has no logged days                                                                                                                                              |
| `logs/2025-12-22_nutrition.json`, `logs/2025-12-29_nutrition.json` | S24 year boundary: week of Monday 2025-12-29 and its previous week                                                                                                                           |
| `logs/2026-03-16_nutrition.json`, `logs/2026-03-23_nutrition.json` | S24 Europe/Warsaw clock-change week (Monday 2026-03-23, clock change Sunday 2026-03-29) and its previous week                                                                                |

No log exists for 2026-01-26 or 2026-03-09 (S15 `no_week_file`). Weeks without a plan file have no targets.

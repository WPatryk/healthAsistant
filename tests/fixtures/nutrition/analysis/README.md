# Synthetic nutrition-analysis fixtures (NI-01)

All values are invented. Tests copy `data/` into a temporary root or working directory; never point analysis at the real `data/`.

| File | Scenarios |
| --- | --- |
| `logs/2026-01-19_nutrition.json` | S1 (2026-01-20), S9 + S7 + S11b(c) (2026-01-21), S10 + S8 (2026-01-22), S11b(d) (2026-01-23 `meals: []`), S4 `no_rows` (2026-01-24) |
| `plans/week-2026-01-19.json` | targets for 2026-01-20, 2026-01-22, 2026-01-24; no entry for 2026-01-21 (S3 `no_plan_entry`); unknown keys pass through |
| `logs/2026-02-02_nutrition.json` | S3 `no_plan_file` (2026-02-03) |
| `logs/2025-12-29_nutrition.json` | S24 year-boundary week (2026-01-01) |
| `logs/2026-03-23_nutrition.json` | S24 Europe/Warsaw clock-change week (2026-03-29) |

No log exists for the week of 2026-01-26 (S4 `no_week_file`).

---
status: accepted
---

# One analysis core with plain per-task functions, shared by every consumer

The CLI, Ink menu, local API and dashboard call one core at `src/analysis/`. Its public functions are `analyzeDay`, `analyzeWeek`, `compareTraining`, `saveWeekReport`, `listWeeks` and `render`. They take a date, and their only option is the data `root`. Expected outcomes such as not logged, no target set, no logged days and previous week unavailable come back as typed values. Only invalid input, broken files and I/O failures throw an `AnalysisError`. Each consumer maps that error to its own exit code or HTTP status.

We compared three independently produced designs. Design A had a single query dispatcher and was rejected because its union type would grow into a catch-all. Design C had swappable source ports and returned Result-style values instead of throwing; it was rejected because those ports each had one implementation and its error plumbing burdened every caller. We chose Design B's facade, taking four inexpensive parts from C:

- a tolerance record per nutrient
- reason codes on missing states
- an extracted `importFitatu()` command
- a strict date parser

Tests target the facade using a temporary `root`. The user confirmed this on 2026-10-21 after reviewing mock-ups (D21, D27–D30).

## Consequences

- New options on the core functions need a product decision. Adding options for convenience would make the facade shallow.
- The previous `DailyNutritionAnalysis`, `WeeklyNutritionAnalysis` and `TrainingNutritionCorrelation` schemas were never produced, and are replaced by the core's result types.

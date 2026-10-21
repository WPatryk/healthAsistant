---
status: accepted
---

# Nutrition targets come from the nutritionist's weekly plan files

Daily nutrition analysis compares intake with the per-date `target_kcal`, `protein_g`, `carbs_g` and `fat_g` in `data/nutrition/plans/week-<monday>.json`, validated by a typed schema. If a week has no plan file, or the plan has no entry for a date, that date shows "no target set". The code never invents a target, never extracts one from prose such as `agents/context/current-phase.md` or the profile, and never falls back to a default. The original plan said targets would come "from user profile". The profile and phase files are prose, though, while the agent-written plan already holds numeric targets adjusted for training for each date. Making the analysis read these files means the plan-file shape is now a contract between code and agents, so the nutritionist role instructions must follow the schema. Decided by the user on 2026-10-20 (design decisions D2, D24).

## Considered options

- Dedicated targets file maintained by hand: rejected because it would duplicate what the nutritionist already writes.
- Command-line target flags: rejected because they make repeat runs error-prone.
- Parsing `current-phase.md`: rejected because it means guessing personal values from prose.

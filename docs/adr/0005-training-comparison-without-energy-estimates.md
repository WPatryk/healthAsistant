---
status: accepted
---

# The training comparison shows planned against recorded training and does not estimate energy expenditure

For each date, the training comparison shows the nutrition plan's training assumption next to the recorded intervals.icu activities (count, moving time, training load). It also shows intake against the target, and flags only days where training presence differs from the plan.

It does not compute calories burned, net calories or a fueling score, for four reasons:

- The stored activity files carry no calories or kilojoules.
- Training load (TSS) is a unitless stress score, not energy.
- The plan's targets are already adjusted for training, so the original "intake − burned − BMR" formula would count training twice.
- The intervals.icu `calories` field appears to come from the recording device, and its calculation method is unknown.

Energy estimates can come back once the fetcher stores energy fields. Rides with a power meter would then use roughly 1 kJ ≈ 1 kcal, which follows from a gross efficiency of about 20–25%. Values taken from devices would be labelled "device estimate, method unknown". The research behind this is recorded in `docs/planning/next-batch-design/README.md` (D16, D17).

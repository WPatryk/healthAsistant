# Health Assistant

A personal, local-first assistant that compares what an athlete ate and trained against the human coach's plan and the nutritionist's targets. This glossary covers the nutrition-analysis language agreed for product iterations 2 and 3.

## Weeks and days

**Week**:
The seven local-calendar days from Monday to Sunday, identified by the date of its Monday.
_Avoid_: Training week, ISO week, rolling 7 days

**Logged day**:
A day with at least one imported meal row. It says nothing about whether every meal was recorded.
_Avoid_: Complete day, tracked day

**Not logged**:
A day with no imported meal rows. It means intake is unknown, never zero.
_Avoid_: Zero day, empty day, missed day

**Logged zero**:
A day deliberately recorded as having no intake. It is distinct from a day that was not logged.
_Avoid_: Fasting day (for this data state)

## Intake

**Imported intake**:
Meals read from a Fitatu CSV export into a weekly log. The only intake that analysis counts.
_Avoid_: Diary, Fitatu data

**Manual log**:
Meals recorded by hand outside Fitatu. Analysis ignores them and never adds them to imported intake.
_Avoid_: Food journal, secondary intake

**Meal sum**:
The total of the per-meal values for a day. It is authoritative over any total stored alongside it.
_Avoid_: Stored total, daily total (when the two disagree)

**Macro energy share**:
Each macronutrient's share of energy from protein, carbohydrate and fat alone (4/4/9 kcal per gram). It is not a share of total calories.
_Avoid_: Macro ratio, calorie split, macro percentage

**Fiber not recorded**:
No meal on the day carried a fiber value. Distinct from zero grams of fiber.
_Avoid_: Zero fiber

## Targets

**Nutrition target**:
The nutritionist's planned calories, protein, carbohydrate and fat for one date, taken from that week's nutrition plan.
_Avoid_: Goal, budget, profile target, phase target

**Nutrition plan**:
The nutritionist's structured weekly plan, one per week, holding a daily plan for each date.
_Avoid_: Meal plan (when meaning targets), diet

**No target set**:
The nutrition plan for the week is absent or has no entry for the date. Analysis still reports intake.
_Avoid_: Default target, zero target

**Tolerance**:
The band around a nutrition target, ±10% inclusive, inside which intake counts as on target.
_Avoid_: Margin, threshold, acceptable range

**Nutrient status**:
Whether one nutrient's intake on a logged day with a target is under, on target or over.
_Avoid_: Score, grade, compliance, adherence score

## Weekly analysis

**Weekly averages**:
Averages over the week's logged days only, always shown with the logged-day count.
_Avoid_: Daily average over 7 days

**Best day / worst day**:
The logged days with a target whose calories were closest to and furthest from that target.
_Avoid_: Good day, bad day

**Observation**:
A factual statement derived from the analysis, such as how many days a nutrient was under target. Never advice.
_Avoid_: Recommendation, tip, suggestion

**Weekly nutrition report**:
The saved, human-readable record of one week's analysis. There is one per week, and it can be regenerated at any time.
_Avoid_: Daily report, summary file

## Training comparison

**Planned training**:
The sessions and duration the nutrition plan assumed for a date.
_Avoid_: Scheduled workouts (when meaning the coach's plan)

**Recorded training**:
Activities stored from intervals.icu for a date: count, moving time and training load.
_Avoid_: Actual burn, completed plan

**Training load**:
The intervals.icu load score (TSS-like) for an activity. A unitless stress measure, not energy.
_Avoid_: Calories burned, energy, work

**Presence mismatch**:
A day where training was recorded but none was planned, or planned but none was recorded.
_Avoid_: Fueling error, deviation score

**Energy expenditure**:
Energy spent in training. It is distinct from training load and from the targets, which already allow for planned training.
_Avoid_: Burn, net calories

# Log Meal - Quick Nutrition Entry

Quickly log meals to track nutrition adherence.

## Usage

`log-meal [description]` or just `log-meal` for guided entry

## What This Does

- Records meal details
- Estimates macros (or you provide exact)
- Tracks adherence to nutrition plan
- Identifies patterns
- Available for Nutritionist to review

## Guided Questions

1. **Date & Time**: [When? Default: now]
2. **Meal type**: [Breakfast/Lunch/Dinner/Snack/Pre-workout/Post-workout]
3. **What did you eat?**: [Description or recipe name]
4. **Portion size**: [Small/Medium/Large or specific amounts]
5. **Macros** (optional): [If you tracked: Protein/Carbs/Fat in grams]
6. **From meal plan?**: [Yes - which recipe / No - improvised]
7. **How satisfied?**: [Very satisfied / Satisfied / Still hungry / Too full]
8. **Notes**: [Anything else?]

## Output Format

Saves to `data/nutrition/logs/YYYY-MM.json`:

```json
{
  "date": "2025-11-16",
  "time": "07:30",
  "meal_type": "Breakfast",
  "foods": ["Oatmeal with berries", "2 eggs scrambled", "Coffee with oat milk"],
  "from_meal_plan": true,
  "recipe": "High-Protein Breakfast Bowl",
  "estimated_macros": {
    "calories": 520,
    "protein": 28,
    "carbs": 62,
    "fat": 16
  },
  "satisfaction": "Very satisfied",
  "notes": "Great pre-workout meal, felt energized",
  "logged_at": "2025-11-16T07:45:00Z"
}
```

## Quick Format

For fast logging:

```
log-meal Breakfast - oats, eggs, coffee. From meal plan, felt great
```

## Tracking Features

### Meal Plan Adherence

Tracks which meals followed the Nutritionist's plan vs. improvised.

### Satisfaction Levels

Monitors if you're feeling well-fed or constantly hungry (energy availability concern).

### Meal Timing

Checks if pre/post-workout nutrition is happening at right times.

### Common Patterns

Identifies:

- Meals you repeatedly choose (favorites)
- Meals you skip or replace (don't like or impractical)
- Times you tend to go off-plan

### Provenance & Relationship to Fitatu Imports

- **Manual Meal Logs (`data/nutrition/logs/YYYY-MM.json`)**: Grouped by month, these entries capture interactive meal logging, meal timing, and qualitative context (hunger, energy, satisfaction).
- **Imported Weekly Intake (`data/nutrition/logs/<week_start>_nutrition.json`)**: Bulk food intake imported from Fitatu via `npm run fitatu:import -- -f <path>` provides objective daily and weekly macro totals (`WeeklyNutrition` schema).
- **No Merged Storage / No Double-Counting**: Manual entries and imported Fitatu logs are stored in separate files with distinct schemas. Do NOT sum or merge them together. The Nutritionist reads imported logs for macro volume compliance and manual logs for meal timing and subjective adherence.

## Integration

This data is used by:

- **Nutritionist**: Reviews adherence, adjusts plans
- **Cook**: Sees which recipes work, which don't
- **Triathlon/Strength Coaches**: Confirms adequate fueling
- **Exam Manager**: Pre-test fasting tracking

## Examples

**Example 1: Detailed logging**

```
User: log-meal

Date & time: [Default: 2025-11-16 12:30]
> [Enter for default]

Meal type:
> Lunch

What did you eat?
> Quinoa bowl with chickpeas, roasted vegetables, tahini dressing

From your meal plan?
> Yes - Mediterranean Power Bowl recipe

How satisfied (1-5, 5=very):
> 5

Any notes?
> Meal prepped this on Sunday, reheated perfectly. Delicious!

✅ Meal logged! Glad the meal prep worked well! 🥗
```

**Example 2: Quick entry**

```
User: log-meal Snack - banana and protein shake, post-workout
Bot: ✅ Logged post-workout snack:
- Banana + protein shake
- ~350 calories, 25g protein
Good recovery nutrition! 💪
```

**Example 3: Off-plan meal**

```
User: log-meal Dinner - pizza and salad, went out with friends
Bot: ✅ Logged:
- Dinner: Pizza and salad
- Off meal plan (social occasion)
- Estimated: 900 calories

No problem! Social meals are part of life. Enjoy! 🍕
One off-plan meal won't derail your progress.
```

## Weekly Summary

```
User: log-meal summary

📊 This Week's Nutrition:

Meals logged: 18/21 (86%)
Meal plan adherence: 14/18 (78%)

By meal type:
- Breakfast: 7/7 ✅
- Lunch: 6/7 (1 skipped)
- Dinner: 5/7 (2 off-plan)
- Snacks/Pre-Post workout: logged

Average satisfaction: 4.2/5

Notes:
- Sunday meal prep working well
- Dinners hardest to stick to plan
- Pre-workout fueling consistent ✅

Great week overall! Room to prep more dinners next week.
```

## Helpful Prompts

The command can:

**Remind about meals**:

```
User: log-meal remind
Bot: Based on typical schedule:
- Last logged meal: Lunch at 12:30
- Suggested next: Pre-workout snack (your bike session is at 5pm)
- Then: Post-workout recovery + dinner
```

**Suggest from meal plan**:

```
User: log-meal what should I eat
Bot: [Checks Nutritionist's plan for today]

For dinner tonight, your meal plan suggests:
"Baked Salmon with Sweet Potato and Broccoli"
- 650 calories | 45g P | 55g C | 22g F
- Prep time: 30min
- Recipe: data/nutrition/recipes/dinner/baked-salmon.md

Want me to pull up the recipe?
```

## Privacy & Flexibility

- You don't have to log every meal
- Estimates are fine (don't need perfect macros)
- Going off-plan sometimes is normal
- The goal is awareness, not perfection
- 80% adherence is excellent

## Red Flags

If logging reveals concerning patterns:

- Frequently skipping meals
- Always hungry/low energy
- Very low calories despite high training
- Obsessive tracking behavior

The command may gently suggest:

- Talking to Nutritionist about plan adjustment
- Checking in with energy levels
- Remembering food is fuel, not just numbers

---

Use this tool as much or as little as helpful. Some people log everything, others just track when testing a new meal plan. Find what works for you!

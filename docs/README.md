# Health Management System for Claude Code

A comprehensive health management system with specialized AI agents for triathlon training, nutrition, injury recovery, and overall wellness.

## Overview

This system provides you with **7 specialized health agents** that work together to help you manage:

- **Health & Medical**: ACL injury recovery, medical exams, health tracking
- **Triathlon Training**: Swim, bike, run programming and periodization
- **Strength & Conditioning**: Injury prevention, functional strength, ACL rehab
- **Nutrition**: Sports nutrition, meal planning, fueling strategies
- **Meal Preparation**: Practical recipes, meal prep, cooking support
- **Training Analysis**: intervals.icu data interpretation, fitness/form insights, overtraining detection
- **Coordination**: Multi-agent workflows for integrated planning

## Getting Started

### Prerequisites

Before using the system, ensure you have:

- **Node.js** v18+ installed (for TrainingPeaks scraper)
- **npm** (comes with Node.js)

### Initial Setup (First Time Only)

**Step 1: Initialize Project Structure**

Run the initialization script to create required directories:

```bash
./scripts/init-directories.sh
```

This creates:

- `data/training/plans/` - For imported training plans
- `data/nutrition/` - For meal plans
- `data/screenshots/` - For scraper debug output

**Step 2: Install Dependencies (Optional - for TrainingPeaks scraper)**

If you want to automatically import training plans from TrainingPeaks:

```bash
npm install
npx playwright install chromium
```

**Step 3: Configure TrainingPeaks (Optional)**

If using automatic import:

```bash
cp config/trainingpeaks.json.template config/trainingpeaks.json
# Edit config/trainingpeaks.json with your credentials
```

See `scripts/scrapers/README.md` for detailed setup instructions.

---

## Quick Start

### 1. Set Up Your Profile (5 minutes)

Edit these files with your information:

```bash
.claude/context/user/profile.md              # Your stats, goals, preferences
.claude/context/user/acl-injury-history.md   # Injury details and status
.claude/context/user/current-phase.md        # Current training phase
```

### 2. Try Your First Agent

Talk to an agent:

```bash
/nutritionist - "Can you explain my nutritional needs for triathlon training?"
/medical-trainer - "What's my current ACL status?"
/triathlon-coach - "Create a training plan for this week"
```

### 3. Use a Workflow

For integrated planning:

```bash
/plan-week - Creates comprehensive weekly plan (training + nutrition + health)
/health-review - Monthly progress check across all areas
/injury-check - Assess pain or injury concerns
```

### 4. Log Your Data

Quick logging commands:

```bash
/log-workout - Log completed training sessions
/log-meal - Track nutrition
/log-exam - Record medical tests and appointments
```

## Commands at a Glance

### Agents (Individual Specialists)

- `/medical-trainer` - ACL injury specialist, activity clearance, recovery protocols
- `/triathlon-coach` - Swim/bike/run training plans (comparison mode with real coach)
- `/strength-coach` - Strength training, injury prevention, ACL rehab exercises
- `/nutritionist` - Sports nutrition, meal planning, macro calculations
- `/cook` - Recipes, meal prep, practical cooking guidance
- `/exam-manager` - Health tracking, appointment scheduling, biomarker monitoring
- `/training-analyst` - intervals.icu data analysis, fitness/form insights, overtraining detection

### Workflows (Multi-Agent Coordination)

- `/plan-week` - Comprehensive weekly planning (training + nutrition + health)
- `/injury-check` - Medical assessment with automatic training modifications
- `/health-review` - Complete monthly progress review across all areas
- `/intervals-weekly-review` - Complete intervals.icu weekly analysis (fetch → analyze → AI insights)

### Tools (Quick Actions)

- `/import-trainer-plan` - Import weekly plan from TrainingPeaks (automatic or manual)
- `/log-workout` - Log completed training sessions
- `/log-meal` - Track nutrition and meals
- `/log-exam` - Record medical tests and appointments

---

## TrainingPeaks Integration

The system includes automated scraping to import your real coach's training plans from TrainingPeaks.

The import verifies the requested week and readable content for every day. Confirmed rest days produce no workout entries; missing days or unreadable content abort before saving, preserving the existing plan and preventing the combined workflow from reaching calendar sync. Compound durations such as `1h 30min` are stored as 90 minutes. A completely empty week stores an empty workout list, which sync rejects without calendar writes.

### Why This Matters

If you work with a human coach who provides plans via TrainingPeaks, their plan becomes the **PRIMARY** training source. The AI triathlon coach shifts to analysis/comparison mode, and all other agents (nutritionist, strength coach, cook) coordinate around your coach's actual plan.

### How It Works

1. Run `/import-trainer-plan` and choose "Automatic" mode
2. Provide any date from the week you want to import
3. Scraper logs into TrainingPeaks and extracts the full week (Monday-Sunday)
4. Saves as `data/training/plans/trainer-plan-YYYY-MM-DD.json`
5. All agents read this plan and coordinate around it

### Features

- **Automated scraping** using Playwright (TypeScript, Page Object Model)
- **Fast & reliable**: 4x-5x faster than typical scrapers, race-condition safe
- **Cookie consent handling**: Automatically accepts TrainingPeaks cookies
- **Any date input**: Provide any day of the week, auto-finds Monday
- **Screenshots**: Debug output saved to `data/screenshots/`
- **Fallback mode**: Manual copy-paste if automatic fails

### Quick Setup

```bash
# 1. Initialize directories
./scripts/init-directories.sh

# 2. Install dependencies
npm install
npx playwright install chromium

# 3. Configure credentials
cp config/trainingpeaks.json.template config/trainingpeaks.json
# Edit config/trainingpeaks.json with your credentials

# 4. Test it
npm run scrape 2025-11-18
```

See `scripts/scrapers/README.md` for detailed documentation.

---

## intervals.icu Integration

The system includes comprehensive integration with intervals.icu for automated wellness and training data analysis.

### Why intervals.icu?

intervals.icu is a powerful training platform that tracks:

- **Wellness metrics**: HRV, resting HR, sleep, readiness, subjective scores
- **Training data**: Activities, power, heart rate, pace, training load (TSS)
- **Fitness metrics**: CTL (fitness), ATL (fatigue), TSB (form)

### What You Get

**Automated Data Fetching**

- Fetch wellness and activity data for any week or date range
- The API client owns one retry budget per request: three total attempts by default; fetch callers do not restart it.
- Rate limits (429) wait 60 seconds between attempts. Server and network failures wait 2 then 4 seconds by default. Authentication and other client errors stop immediately.
- Exhausted requests retain the final remote status and error details. A single-week fetch reports failure without saving that failed refresh.
- Retry settings: `RETRY_MAX_ATTEMPTS` controls total attempts and `RETRY_DELAY_MS` controls the server/network base delay. The 60-second rate-limit wait is fixed.
- Every GET, create, update and delete attempt has a fixed 30-second deadline (`REQUEST.DEADLINE_MS`), including response-body reads and error-body reads. A timeout cancels that attempt and uses the same retry budget; three stalled attempts take about 96 seconds with default delays. Empty HTTP204 deletes still succeed.
- Timeout troubleshooting: `Request timed out after 30000ms` retains a `TimeoutError` cause. Check connectivity or service responsiveness; this fixed deadline is not an environment setting. Completed HTTP failures still retain status and response details. Timers are released after success or rejection.
- Rate limiting to respect API constraints
- Smart caching to avoid redundant fetches

**Comprehensive Analysis**

- **Wellness Summaries**: HRV trends, sleep patterns, readiness insights
- **Training Summaries**: Load distribution, intensity analysis, discipline breakdowns
- **Fitness Calculations**: CTL/ATL/TSB using exponentially weighted moving averages
- **Recovery Analysis**: HRV vs load correlation, red flag detection, recovery recommendations
- **Plan vs Actual Comparison**: Training plan adherence, missed/unplanned workouts, load matching

**AI-Powered Insights**

- **Training Analyst Agent**: Expert interpretation of your data
- **Context-Aware**: Considers ACL recovery, triathlon goals, training phase
- **Actionable Recommendations**: Specific guidance for next week
- **Risk Detection**: Flags overtraining, underrecovery, injury risks
- **Agent Coordination**: Works with Medical Trainer and Triathlon Coach

### How It Works (Hybrid Approach)

The integration uses a two-layer approach:

**Layer 1: Automated Data Processing (Free, Fast)**

- Scripts fetch data from intervals.icu API
- Calculate metrics, averages, trends
- Generate structured JSON files
- No AI costs, runs in seconds

**Layer 2: AI-Powered Analysis (On-Demand)**

- Training Analyst agent reads the JSON data
- Provides deep, contextual insights
- Makes actionable recommendations
- Coordinates with other health agents
- Only runs when you request it

**This gives you:**

- ✅ Quick metrics anytime (no cost)
- ✅ Deep analysis when needed (AI-powered)
- ✅ Best of both worlds

### Quick Start

**1. Configure intervals.icu**

```bash
cp config/intervals.json.template config/intervals.json
# Edit config/intervals.json with your API key and athlete ID
```

**2. Fetch Week Data**

```bash
# Current week
npm run intervals:fetch

# Specific week (any day in that week)
npm run intervals:fetch -- --date 2025-11-18

# Last week
npm run intervals:fetch -- --week last

# Date range (week by week)
npm run intervals:fetch -- --from 2023-01-01 --to 2025-11-22
```

Historical ranges report fetched, skipped and failed weeks separately, including the Monday dates of failed weeks. A successfully fetched week with no records still counts as fetched. If any week fails, the command finishes processing the range, prints an incomplete summary and exits with status 1. Successfully saved weeks stay on disk. After correcting the reported problem, rerun the same range and output directory without `--force`: existing weeks are skipped and missing weeks are fetched. A range with no failures exits with status 0.

**3. Analyze Week Data**

```bash
# Current week
npm run intervals:analyze

# Specific week
npm run intervals:analyze -- --date 2025-11-18

# Last week
npm run intervals:analyze -- --week last
```

**4. Get AI-Powered Insights**

```bash
# Use the Training Analyst agent
/training-analyst

# Or use the complete workflow (fetch → analyze → AI insights)
/intervals-weekly-review
```

### What You Get

**Data Layer (Automated Scripts):**
Generates structured metrics and calculations saved to JSON files.

**Wellness Summary**

- Average HRV (rMSSD, SDNN) with trend detection
- Resting and sleeping heart rate patterns
- Sleep quantity and quality metrics
- Subjective metrics (soreness, fatigue, stress, mood, motivation)
- Missing data identification

**Training Summary**

- Total training load (TSS), hours, and distance
- Breakdown by discipline (Ride, Run, Swim, WeightTraining)
- Intensity distribution (low/moderate/high)
- Power metrics (avg watts, normalized power, intensity factor)
- Heart rate and pace analysis
- Rest, easy, and hard day counts

**Fitness Metrics**

- **CTL (Chronic Training Load)**: 42-day fitness trend
- **ATL (Acute Training Load)**: 7-day fatigue level
- **TSB (Training Stress Balance)**: Form/freshness indicator

**AI Analysis Layer (Training Analyst Agent):**
Provides expert interpretation and actionable insights.

**Wellness Interpretation**

- HRV context: What does your HRV mean given your training load?
- Sleep assessment: Is your sleep sufficient for recovery?
- Readiness insights: Are you ready for hard training?
- Red flag detection: Overtraining or underrecovery warnings

**Training Load Analysis**

- Load context: Is this week's TSS appropriate?
- Intensity distribution: Are you training smart (polarized approach)?
- Discipline balance: Proper swim/bike/run distribution?
- Recovery adequacy: Enough rest days?

**Fitness & Form Insights**

- CTL trajectory: Is your fitness building appropriately?
- ATL assessment: Is fatigue manageable or concerning?
- TSB interpretation: Are you fresh, fatigued, or overreaching?
- Predictions: Form forecast for upcoming events

**ACL-Specific Assessment**

- Training load safety for current recovery phase
- Risk flagging: Does load increase risk re-injury?
- Coordination: When to consult Medical Trainer

**Actionable Recommendations**

- Immediate actions (next 1-3 days)
- Next week guidance (load targets, intensity, focus)
- Specific workout modifications
- Agent coordination (Medical Trainer, Triathlon Coach)

### Data Files

Fetch and analysis use the [shared weekly storage contract](WEEKLY_STORAGE.md). It documents unchanged raw envelopes and paths, the completion record, interrupted-refresh recovery, compatible legacy reads, custom output directories, required-file errors, optional plan behavior and actual disk tests.

**Automated Data (Scripts):**

```
data/health/wellness/YYYY-MM-DD_wellness.json           # Raw wellness data
data/training/analysis/YYYY-MM-DD_activities.json       # Raw activity data
data/training/analysis/YYYY-MM-DD_events.json           # Planned workouts (calendar)
data/training/analysis/YYYY-MM-DD_weekly-analysis.json  # Calculated metrics + plan comparison
```

**Auto-Generated Summaries (Created by `npm run intervals:analyze`):**

```
reports/training/YYYY-MM-DD_recovery-summary.md         # Quick recovery summary
reports/training/YYYY-MM-DD_plan-comparison-summary.md  # Plan adherence summary
```

**AI Insights (Training Analyst - Saved Automatically):**

```
data/training/analysis/YYYY-MM-DD_ai-insights.json   # Structured analysis (machine-readable)
reports/weekly/YYYY-MM-DD_weekly-report.md            # Human-readable full report
```

### Recovery Summary (Auto-Generated)

Every weekly analysis automatically generates a quick recovery summary markdown file (`YYYY-MM-DD_recovery-summary.md`) providing at-a-glance recovery status:

**Includes:**

- Overall recovery status with emoji indicator (🟢🟡🟠🔴)
- Quick stats (HRV, sleep, readiness)
- Red flags list
- Top 3-4 key recommendations
- Correlations (HRV vs load, sleep vs performance)
- Fitness metrics (CTL, ATL, TSB)

**Perfect for:**

- Quick morning check before deciding on today's workout
- Weekly review without full AI analysis
- Sharing with coaches or training partners
- Historical tracking of recovery patterns

### Plan Comparison Summary (Auto-Generated)

Every weekly analysis automatically generates a plan vs actual comparison summary (`YYYY-MM-DD_plan-comparison-summary.md`) when planned workouts exist:

**Includes:**

- Adherence scorecard with color-coded status (🟢🟡🟠🔴)
- Workout completion percentage and load adherence percentage
- Daily breakdown table (matched/missed/over/under for each day)
- Discipline-specific adherence (per sport type)
- Matched workouts with quality indicators (🎯 exact, 🎪 close, ⚪ loose)
- Missed workouts with impact assessment (🔴 high, 🟡 medium, 🟢 low)
- Unplanned workouts with category (♻️ recovery, 📝 make-up, ⚡ spontaneous)
- Key insights and recommendations
- Plan adjustment guidance when adherence <80% or load deviation >20%

**Perfect for:**

- Weekly plan adherence review
- Identifying patterns in missed workouts
- Detecting load drift (consistently over/under planned load)
- Assessing if training plan is realistic and sustainable
- Making data-driven plan adjustments

### Context-Aware Recovery Analysis

The system now supports **lifestyle context tracking** to distinguish training-induced fatigue from lifestyle factors:

**Lifestyle Context Flags:**
Track factors that impact recovery outside of training:

- Alcohol consumption
- Late nights / social events / parties
- Elevated work or personal stress
- Illness symptoms (cold, flu, etc.)
- Travel, jet lag, time zone changes
- Late caffeine consumption (after 2 PM)
- Poor nutrition (off nutrition plan)
- Environmental stress (heat, cold, altitude, pollution)
- New medications or changes
- Non-training related pain or injury

**How It Works:**

1. **Wellness Data with Context**: Each daily wellness record can include `context_flags` and `context_notes`
2. **Automated Detection**: Recovery analysis detects and reports lifestyle factors
3. **AI Interpretation**: Training Analyst distinguishes:
   - **Training-induced fatigue**: Poor metrics + high load + no context = overtraining risk
   - **Lifestyle-induced**: Poor metrics + context flags (alcohol, social event) = expected, faster recovery
   - **Mixed**: Poor metrics + moderate load + context flags = compounded stress, extra recovery needed
   - **Illness**: Poor metrics + illness symptoms = immediate rest recommended

**Contextual Questioning:**
When poor metrics are detected (low HRV, poor sleep) and context is missing, the Training Analyst asks clarifying questions:

- "Your HRV dropped to 42ms on Thursday. Were there any lifestyle factors that might explain this?"
- Prompts for specific context to provide accurate recovery recommendations

**Benefits:**

- More accurate recovery recommendations
- Avoids unnecessary training cutbacks for lifestyle-induced fatigue
- Identifies patterns (e.g., poor sleep always after social events)
- Personalized insights based on your complete life context

### Plan vs Actual Comparison

Automatically compares your planned workouts (from intervals.icu calendar) against actual completed activities to track training plan adherence:

**What Gets Compared:**

- **Matched Workouts**: Compatible sports on the same day, with each activity used once (exact/close/loose match quality)
- **Missed Workouts**: Planned sessions that weren't completed (impact assessment: high/medium/low)
- **Unplanned Workouts**: Activities done outside the plan (categorized: recovery/make-up/spontaneous)
- **Load Adherence**: How closely actual training load matches planned load
- **Daily Adherence**: Day-by-day comparison of planned vs actual

Sport compatibility is checked before duration or load can earn a match. Existing aliases (for example Cycling/Bike→Ride, Swimming→Swim and Running→Run) are retained, along with the explicit Ride plan→VirtualRide activity and Run plan→VirtualRun activity cases. Equal duration and load cannot turn an incompatible sport into a completed plan.

Per-sport load uses the planned event's `type` and the actual activity's `type` through the same existing normalization. A planned `category: WORKOUT` describes the event, not its sport. Older plans without a type retain category fallback. Virtual sports keep their existing separate load buckets; matching compatibility does not merge those buckets. Unmatched activities still count toward actual sport and overall load. Daily load status remains a load-only comparison, separate from session completion.

For the synthetic [two-sport fixture](../tests/fixtures/intervals/plan-sports.json), the saved comparison and summary contain:

| Sport | Planned load (TSS) | Actual load (TSS) |
| ----- | ------------------ | ----------------- |
| Ride  | 100                | 90                |
| Swim  | 60                 | 100               |
| Total | 160                | 190               |

The compatible ride completes the ride plan. A ride cannot complete the swim plan, even with its exact duration and load; that swim stays missed and the incompatible activities stay unplanned.

**Adherence Metrics:**

- **Adherence Rate**: Percentage of planned workouts completed (target: >80%)
- **Load Adherence**: Actual load vs planned load percentage (target: ±10%)
- **Match Quality**: How well completed workouts match the plan
- **Workout Deviations**: Duration, load, intensity differences from plan

**Insights Generated:**

- Identifies patterns in missed workouts (e.g., always skips Tuesday intervals)
- Detects load drift (consistently over or under planned load)
- Flags unplanned workouts that disrupt recovery
- Assesses if training plan is realistic and sustainable
- Recommends plan adjustments when adherence <80% or load deviation >20%

**Example Insights:**

```
Adherence: 71% (5/7 workouts completed)
Load Adherence: 115% (460 vs 400 planned TSS)

Key Issues:
- Missed 2 high-impact interval sessions
- Added 3 unplanned runs (disrupted recovery days)
- Consistently exceeding planned load by 15%

Recommendation: Plan is too aggressive for current life constraints.
Consider reducing weekly volume by 20% and consolidating key sessions.
```

**How It Works:**

1. Fetch planned workouts: `npm run intervals:fetch` now includes events data
2. Analyze with comparison: `npm run intervals:analyze` automatically compares plan vs actual
3. AI interpretation: Training Analyst provides context-aware adherence guidance

### Historical Comparison & Insights

The Training Analyst **automatically saves** every analysis in two formats:

**1. Structured JSON (`ai-insights.json`)**

- Machine-readable format for programmatic comparison
- Enables trend analysis across weeks
- Tracks recommendation adherence
- Identifies recurring patterns

**2. Markdown Report (`weekly-report.md`)**

- Human-readable weekly report
- Complete narrative of your training week
- Easy to review and share
- Archived for your records

**What This Enables:**

📊 **Week-over-Week Comparison**

```
vs Previous Week:
- TSS: 595 (+50%, +200 TSS)
- HRV: 69.9ms (-12%, -9ms)
- TSB: -64.8 (-25 from last week)
Trend: Unsustainable load spike
```

📈 **Fitness Trajectory (4-Week Average)**

```
CTL Progression: 18 → 20 → 22 → 24.2
Trend: Building steadily (+2 TSS/week)
But: ATL spiking in weeks 2 & 4 (pattern detected)
```

🎯 **Recommendation Tracking**

```
Last Week Recommended: 350 TSS, 2 rest days
This Week Actual: 595 TSS, 1 rest day
Status: Not followed → worsening fatigue
```

🔍 **Pattern Recognition**

```
Historical Analysis (8 weeks):
- You crash every 3rd week of builds
- HRV drops 5 days before performance decline
- Best adaptations at TSB -10 to -20
- Sleep <7.5h increases injury risk by 20%
```

**Usage:**

```bash
# Automatic comparison (last 4 weeks)
/training-analyst

# Extended comparison (8 weeks)
/training-analyst --compare 8

# Specific week
/training-analyst --date 2025-11-17
```

All insights are saved locally in `data/training/analysis/` (gitignored for privacy).

### Implementation Phases

✅ **Phase 1**: API Client & Authentication
✅ **Phase 2**: Core Data Models & Interfaces
✅ **Phase 3**: Data Fetching with Date Range Support
✅ **Phase 4**: Data Analysis & Aggregation (wellness, training, fitness)
✅ **Phase 5**: Recovery Analysis (HRV correlation, red flags, recommendations)
✅ **Phase 6**: Plan vs Actual Comparison (adherence tracking, missed/unplanned workouts)
✅ **Phase 7**: Report Generation (auto-generated summaries, AI-powered insights)

---

## Nutrition Tracking (Fitatu Integration)

The system supports importing nutrition data from Fitatu CSV exports for comprehensive meal tracking.

### Quick Start

```bash
# Export your data from Fitatu app as CSV
# Then import it:
npm run fitatu:import -- --file /path/to/fitatu-export.csv
```

### Import validation and week selection

With no explicit week selector, the importer groups all valid entries into Monday–Sunday weeks and saves every represented week automatically (without creating empty gap weeks). When `--date YYYY-MM-DD` or `--week current|last|N` is provided, import is limited to the selected week and valid entries outside that week are clearly reported as excluded. Dates must be real local calendar dates; numeric week selectors must be nonnegative whole decimal counts (0 means current). See [calendar dates and week selectors](WEEKLY_STORAGE.md#calendar-dates-and-week-selectors) for timezone behavior, fetch ranges, comparison counts and rejected input.

Calories, protein, carbohydrate and fat columns are required. Polish headers and the existing English aliases are supported. Each required cell must contain a complete nonnegative decimal; surrounding whitespace, zero, dot decimals and comma decimals are accepted. Scientific notation, units, negative values and non-finite numbers are rejected. A comma is always interpreted as a decimal separator, never as thousands grouping. Values retain the existing rounding to one decimal place.

Fiber is optional: a missing column or blank cell stays absent; a supplied value must pass the same numeric checks. Missing required numeric headers fail the whole import. Invalid rows are skipped with a row-numbered warning; valid rows still import. If no valid entries remain in the selected week, the command exits unsuccessfully before saving and preserves existing intake. A successful import still replaces that week's file.

### What Gets Imported

- **Meal entries** with full macro breakdown (calories, protein, carbs, fat, fiber)
- **Daily summaries** aggregated by date
- **Weekly nutrition** organized by week (Monday-Sunday)
- **Zod-validated data** ensuring data integrity

### Data Storage

Imported data is saved to `data/nutrition/logs/YYYY-MM-DD_nutrition.json` where the date is the Monday of each week.

Each stored week is validated when it is read (by the analysis below and by `FileSystemNutritionRepository.load`): the schema, `weekStart` matching the file name, `weekEnd` = `weekStart` + 6 days, real and unique day dates inside the week, and meal dates matching their day. A file that breaks a rule is rejected with an error naming the file and the first failing field.

### Daily nutrition analysis

```bash
npm run nutrition:analyze -- --date 2026-01-20
```

Prints one day's imported intake compared with that date's targets in the nutritionist plan. It reads only, relative to the current directory, and writes nothing:

- intake: `data/nutrition/logs/<monday>_nutrition.json` (the week containing the date)
- targets: `data/nutrition/plans/week-<monday>.json` (fields in the [nutritionist plan file contract](../agents/roles/nutritionist.md#nutrition-plan-file-week-mondayjson))

For a **logged** day it shows the meal count, calories and macros summed from the meals, fiber (or "not recorded"), and the share of macro energy (4P+4C+9F, not of total kcal). With a target, each nutrient gets a status of under, on target or over, using a ±10% tolerance where the boundary counts as on target; a 0 g macro target is on target only at 0 g. Without a plan file or a plan entry for the date it says **no target set**. Stored daily totals that differ from the meal sum by more than 1 kcal or 0.5 g, and a stored meal count that differs from the meals, are reported as warnings and the meals are used. A day with no imported meal rows is **not logged**: intake is unknown, never zero. Manual monthly logs (`YYYY-MM.json`) are not read. There is no score and no advice ([ADR 0003](adr/0003-status-and-observations-instead-of-score-and-advice.md)).

`--date` must be a real `YYYY-MM-DD` date; timestamps are rejected. Exit codes: `0` analysed or not logged · `1` broken nutrition log or plan (the error names the file and field; nothing is written) · `2` missing, invalid or unknown arguments. Weekly analysis and the saved weekly report are described below.

### Weekly nutrition analysis and saved report

```bash
npm run nutrition:analyze -- --week last
npm run nutrition:analyze -- --week 2026-01-20 --no-save
```

Analyses one Monday–Sunday week from the same two files as the daily analysis. `--week <ref>` takes a real `YYYY-MM-DD` date (any day of the week), `current`, `last`, or a whole number of weeks ago (`0` is this week); anything else, including timestamps, exits `2`. Use either `--date` or `--week`; `--no-save` is valid only with `--week`.

The output shows all seven dates (a day without meal rows is _not logged_, never zero), then, over the **logged days only**: averages, the pooled share of macro energy, on how many logged days fiber was recorded, status counts over the logged days that also have a target, the calorie minimum, maximum and population standard deviation, and the best and worst day (smallest and largest calorie difference from target; ties go to the earliest date). It compares with the previous week (both logged-day counts and the changes in the averages, or _unavailable_ with the reason) and lists factual observations and warnings. There is no score and no advice.

Without `--no-save`, the same analysis is saved as markdown to `reports/nutrition/<monday>_nutrition-week-report.md` (gitignored) and the command prints `Saved <path>` or `Replaced existing report <path>`. The report is rendered completely before anything is written, then written atomically (a temporary `<path>.<pid>.tmp` in the same directory, renamed over the report). `--no-save` writes nothing, not even directories. A week with no logged days prints "no logged days", saves nothing and exits `0`. A broken nutrition log or plan (including the previous week's log) exits `1` and leaves the existing report untouched; so does a report that cannot be written (an existing report is kept and no temporary file remains).

Exit codes: `0` analysed or no logged days · `1` broken log or plan, or the report cannot be written · `2` missing, invalid, contradictory or unknown arguments. The optional training comparison is described below.

### Integration with Agents

- **Nutritionist** reads imported data to assess actual vs. planned intake
- **Training Analyst** can correlate nutrition with training load (Iteration 2)
- **Cook** can suggest recipes based on macro gaps

---

## System Architecture

```
.claude/
├── commands/
│   ├── agents/           # 7 specialized agents
│   ├── workflows/        # Multi-agent coordinators
│   └── tools/            # Quick logging commands
└── context/
    ├── agents/           # Shared agent context
    └── user/             # Your profile and status

data/
├── health/               # Medical exams, injury tracking
├── nutrition/
│   ├── plans/            # Meal plans from Nutritionist
│   └── logs/             # Imported Fitatu data
├── training/             # Workout plans and logs
└── shared/               # Cross-agent memory

src/
├── clients/              # API clients (intervals.icu)
├── intervals/            # Data fetching & analysis
├── nutrition/            # Fitatu parser & repository
├── scrapers/             # TrainingPeaks scraper
└── utils/                # Shared utilities

templates/                # JSON templates for data entry
scripts/                  # Utility scripts (backup, etc.)
```

## How Agents Work Together

Agents share context through `.claude/context/agents/shared-context.md`:

**Example scenario**: Medical Trainer clears you for running

1. Medical Trainer updates shared context with clearance
2. Triathlon Coach sees it and adds running to plan
3. Strength Coach adjusts exercises accordingly
4. Nutritionist increases calories for added training volume
5. All coordinated automatically!

See [AGENT-COMMUNICATION.md](AGENT-COMMUNICATION.md) for detailed communication protocols.

## Key Features

### ACL Injury Management

- Medical Trainer has veto power for safety
- All coaches respect activity restrictions
- Progressive return-to-activity protocols
- Continuous monitoring and adjustment

### Training Periodization

- Triathlon and Strength coaches coordinate volume/intensity
- Training phases align with nutrition
- Recovery integrated into all plans
- Flexible adaptation to your schedule

### Nutrition Integration

- Calories/macros match training load
- Meal timing around workouts
- Practical recipes from Cook
- Dietary restrictions respected (vegetarian, lactose-free, etc.)

### Data Tracking

- Training logs build performance history
- Biomarker trends tracked over time
- Meal adherence monitored
- All data informs agent recommendations

### Privacy & Local Storage

- All data stored locally in this repository
- No external services required
- You control all your health information
- Backup script included (`scripts/backup-data.sh`)

## Daily Usage Patterns

### Sunday Evening - Plan the Week

```bash
/plan-week
```

Get integrated plan for training, nutrition, and health.

### After Each Workout

```bash
/log-workout
```

Track completion, how you felt, knee status.

### Throughout Day (Optional)

```bash
/log-meal
```

Track nutrition adherence if testing new meal plan.

### When Issues Arise

```bash
/injury-check
```

Immediate assessment and plan modification.

### Monthly

```bash
/health-review
```

Comprehensive progress review and next-phase planning.

## Tips for Success

1. **Start Simple**: Fill out your profile, try 1-2 agents first
2. **Update Shared Context**: Agents work best with current information
3. **Log Consistently**: Even brief logs build valuable history
4. **Trust the Medical Trainer**: Safety first with ACL recovery
5. **Communicate**: Tell agents when something isn't working
6. **Be Flexible**: Agents provide guidance, you make final decisions

## Customization

### Adding New Agents

Create new `.md` files in `.claude/commands/agents/`

### Modifying Agent Behavior

Edit agent prompt files to adjust expertise or communication style

### Data Structure

Modify `templates/` files to track additional metrics

### Workflows

Create custom workflows in `.claude/commands/workflows/`

## Data Backup

Regular backups recommended:

```bash
./scripts/backup-data.sh
```

Creates timestamped archive in `backups/` directory.

**Backup locations**:

- Cloud storage (encrypted)
- External drive
- Version control (Git) - be mindful of sensitive health data

## Troubleshooting

**Agent doesn't remember past conversations?**

- Check if `.claude/context/agents/shared-context.md` is up to date
- Agents read context files at each interaction

**Plans conflict (e.g., too much training)?**

- Use `/health-review` to identify conflicts
- Agents should coordinate through shared context

**ACL restrictions unclear?**

- Check `.claude/context/user/acl-injury-history.md`
- Use `/medical-trainer` to get current status

**Nutrition not matching training?**

- Nutritionist reads training plans - ensure they're up to date
- Use `/plan-week` for integrated planning

## Philosophy

This system is designed around three principles:

1. **Integrated Care**: Health, training, and nutrition are interconnected
2. **Safety First**: Especially with injury recovery
3. **Sustainable Progress**: Consistency over intensity, long-term thinking

## Next Steps

1. ✅ Fill out your profile files (15 minutes)
2. ✅ Talk to Medical Trainer about ACL status
3. ✅ Use `/plan-week` for your first integrated plan
4. ✅ Start logging workouts and meals
5. ✅ Schedule your first `/health-review` in 4 weeks

## Questions or Issues?

- Check [GETTING-STARTED.md](GETTING-STARTED.md) for step-by-step setup
- Review [AGENT-COMMUNICATION.md](AGENT-COMMUNICATION.md) for how agents coordinate
- Modify agents to better fit your needs (they're just text files!)

---

**Remember**: This is YOUR health management system. Customize it, use what works, skip what doesn't. The agents are here to support you, not control you.

Good luck with your training and recovery! 🏊‍♂️🚴‍♂️🏃‍♂️

### Training comparison

Run `npm run nutrition:analyze -- --week last --training` to print and save planned sessions/minutes beside recorded activities, moving minutes and training load in the weekly nutrition report. Add `--no-save` to prevent all writes. Without `--training`, activities are not read. The flag requires `--week` (usage errors exit 2).

Missing planned duration is unknown; recorded sums say how many activities supplied a value. Missing activities means "no training data"; an empty valid file means known zero. A plan entry without sessions is unknown and gets no presence mismatch. Malformed activities, wrong week, duplicate ids or incomplete publication exit 1 and preserve an existing report. No logged nutrition days means nothing saved. Existing dietary calorie lines remain; the comparison adds no energy estimates, scores or advice. See [the contract](planning/next-batch-design/CONTRACTS.md).

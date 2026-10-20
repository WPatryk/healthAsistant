# intervals.icu Weekly Review Workflow

This workflow provides a complete weekly training and wellness analysis from intervals.icu data.

## Quick Start

**First-time setup:**
1. Create `config/intervals.json` with your API credentials:
   ```json
   {
     "api_key": "your_intervals_icu_api_key",
     "athlete_id": "your_athlete_id",
     "base_url": "https://intervals.icu/api/v1"
   }
   ```

**Weekly review (3 commands):**
```bash
npm run intervals:fetch          # Fetch data from intervals.icu
npm run intervals:analyze        # Generate weekly analysis
```
Then run `training-analyst` for AI-powered insights.

**Compare multiple weeks:**
```bash
npm run intervals:analyze -- --compare 4   # Compare last 4 weeks
```

**Output locations:**
- Analysis data: `data/training/analysis/YYYY-MM-DD_weekly-analysis.json`
- Recovery report: `reports/training/YYYY-MM-DD_recovery-summary.md`
- Comparison report: `reports/training/YYYY-MM-DD_comparison-Nw.md`

---

## Workflow Steps

**Step 1: Determine Analysis Week**
Ask the user which week to analyze:
- Current week (default)
- Last week
- Specific date

**Step 2: Check for Existing Data**
For raw-week completeness and interrupted refresh recovery, follow [weekly storage](../../docs/WEEKLY_STORAGE.md#complete-refresh-publication-and-recovery). Run fetch and analysis serially for the selected week/output; a raw filename or an older report alone does not establish that a refresh completed. If analysis reports incomplete publication, rerun fetch for that week and then analysis before interpreting it. Keep the publication record and use the same custom `--output` for both commands when supplied.

Check if analysis files exist for the target week:
- `data/training/analysis/YYYY-MM-DD_weekly-analysis.json`
- `data/health/wellness/YYYY-MM-DD_wellness.json`

**Step 3: Fetch Data (If Needed)**
If files don't exist or user requests fresh data, run:
```bash
npm run intervals:fetch -- --date [date]
```

This fetches:
- Wellness data (HRV, sleep, readiness, etc.)
- Activity data (workouts with power, HR, pace, TSS)

**Step 4: Generate Analysis**
Run the analysis script to calculate metrics:
```bash
npm run intervals:analyze -- --date [date]
```

This generates:
- Wellness summary (averages, trends)
- Training summary (load, intensity, discipline breakdown)
- Fitness metrics (CTL, ATL, TSB)
- Weekly analysis JSON file

**Step 5: AI-Powered Insights**
Invoke the Training Analyst agent to interpret the data:
```
Read the weekly analysis file and provide comprehensive insights covering:
- Wellness status and red flags
- Training load assessment
- Fitness & form trajectory
- Recovery analysis
- ACL-specific considerations
- Actionable recommendations
```

**Step 6: Coordination (Optional)**
Based on findings, offer to:
- Consult with Medical Trainer if ACL concerns or injury risk
- Work with Triathlon Coach to adjust upcoming training
- Update shared context with key insights

## User Experience

When user runs `intervals-weekly-review`:

```
🔄 intervals.icu Weekly Review

Which week would you like to analyze?
1. Current week (e.g., 2025-11-18 to 2025-11-24)
2. Last week (e.g., 2025-11-11 to 2025-11-17)
3. Specific date (I'll ask you)

[User selects option]

📥 Checking for existing data...
✓ Found weekly analysis for [selected week]

📊 Loading analysis data...
✓ Loaded wellness data (7 days)
✓ Loaded activities (8 workouts)
✓ Loaded fitness metrics (CTL: 24.2, ATL: 89, TSB: -64.8)

🧠 Analyzing with Training Analyst...

[Full structured analysis appears here]

---

What would you like to do next?
- Compare to previous weeks
- Consult with Medical Trainer
- Adjust training plan with Triathlon Coach
- Deep dive into specific metric
```

## When to Use This Workflow

**Weekly Review (Recommended: Sunday Evening or Monday Morning):**
- Review past week's training and recovery
- Identify any issues before they become problems
- Plan adjustments for upcoming week
- Ensure training aligns with ACL recovery status

**After High-Load Weeks:**
- Check recovery status
- Assess if overreaching occurred
- Determine appropriate recovery needs

**Before Important Workouts/Races:**
- Check form (TSB) and readiness
- Confirm you're ready for hard efforts
- Identify any red flags

**When Feeling Off:**
- Investigate wellness decline
- Correlate feelings with objective data
- Get data-driven recovery recommendations

## Example Scenarios

### Scenario 1: Normal Weekly Review
```
User: intervals-weekly-review
System: [Runs fetch → analyze → AI insights]
Result: "Week looks good. TSB recovering nicely. Ready for upcoming build week."
```

### Scenario 2: Overtraining Concern
```
User: intervals-weekly-review
System: [Analysis shows TSB -65, HRV down 20%, poor sleep]
Agent: "🚨 CRITICAL: Multiple overtraining markers. Recommend immediate rest."
Offers: Coordinate with Medical Trainer and Triathlon Coach
```

### Scenario 3: ACL Safety Check
```
User: intervals-weekly-review
System: [Analysis shows load spike + running volume increase]
Agent: "⚠️ Training load increased 40% with more running. Given ACL recovery phase..."
Offers: Consult Medical Trainer before continuing
```

### Scenario 4: Historical Comparison
```
User: npm run intervals:analyze -- --compare 4
System: [Loads last 4 weekly analysis files]
Output: Generates reports/training/YYYY-MM-DD_comparison-4w.md with:
  - Trends overview (CTL, TSB, Load, HRV)
  - Weekly breakdown table
  - Period averages
  - Fitness trajectory assessment
```

## Quick Access Commands

After running the workflow, user can also:
- `training-analyst` - Just get AI insights (skip fetch/analyze)
- `medical-trainer` - Discuss ACL concerns
- `triathlon-coach` - Adjust training plan

**CLI Commands:**
```bash
npm run intervals:fetch                      # Fetch current week
npm run intervals:fetch -- --date 2025-11-18 # Fetch specific week
npm run intervals:fetch -- --week last       # Fetch last week

npm run intervals:analyze                    # Analyze current week
npm run intervals:analyze -- --date 2025-11-18  # Analyze specific week
npm run intervals:analyze -- --compare 4     # Compare last 4 weeks
npm run intervals:analyze -- --compare 8 --date 2025-11-18  # Compare 8 weeks ending at date
```

## Integration with Existing Agents

**Medical Trainer:**
- Gets alerted if overtraining markers present
- Consulted for ACL safety assessment
- Can review and clear training load increases

**Triathlon Coach:**
- Receives fitness/form data for plan adjustments
- Gets insights on recovery status
- Can adapt intensity/volume based on analysis

**Shared Context:**
- Updated with weekly summary
- Key concerns flagged
- Trends tracked over time

## Data Requirements

**intervals.icu Configuration Required:**
- `config/intervals.json` must exist with:
  - api_key: Your intervals.icu API key
  - athlete_id: Your athlete ID
  - base_url: https://intervals.icu/api/v1

**User Profile Recommended:**
- `agents/context/profile.md` - Training goals, FTP, zones
- `agents/context/acl-injury-history.md` - Injury status
- `agents/context/current-phase.md` - Current training phase

## Troubleshooting

**"Wellness data not found":**
- Run: `npm run intervals:fetch -- --date YYYY-MM-DD`
- Ensure intervals.icu has data for that week

**"No activities found":**
- Check if activities exist in intervals.icu for that week
- Verify date range is correct

**"API authentication failed":**
- Check `config/intervals.json` has correct API key
- Verify athlete_id is correct

**"Analysis file missing fields":**
- Re-run: `npm run intervals:analyze -- --date YYYY-MM-DD`
- Check for script errors in output

## Privacy Note

All data stays local:
- Wellness data (JSON): `data/health/wellness/`
- Activities (JSON): `data/training/analysis/`
- Analysis (JSON): `data/training/analysis/`
- Reports (Markdown - human-readable): `reports/`
  - Weekly reports: `reports/weekly/`
  - Training reports: `reports/training/`
- Never pushed to git (in .gitignore)

---

**This workflow combines automated data processing with AI-powered insights for comprehensive training intelligence.**

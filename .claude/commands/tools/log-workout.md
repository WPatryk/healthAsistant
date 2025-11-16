# Log Workout - Quick Training Entry

Quickly log a completed workout to your training history.

## Usage
`/log-workout [description]` or just `/log-workout` for guided entry

## What This Does
- Records workout details
- Saves to training log file
- Updates weekly volume tracking
- Notes any issues or achievements
- Available for coaches to review

## Guided Questions

1. **Date**: [When was the workout? Default: today]
2. **Type**: [Swim/Bike/Run/Strength/Other]
3. **Duration**: [How long? In minutes]
4. **Intensity**: [Easy/Moderate/Hard or Zone 1-5]
5. **Description**: [Brief description of workout]
6. **Completion**: [As planned / Modified / Cut short / Skipped]
7. **How did it feel?**: [Great / Good / Okay / Tough / Struggled]
8. **Knee status (ACL tracking)**: [No issues / Minor discomfort / Pain / Swelling]
9. **Notes**: [Anything else worth recording?]

## Output Format

Saves to `data/training/logs/YYYY-MM.json`:

```json
{
  "date": "2025-11-16",
  "type": "Run",
  "duration": 30,
  "intensity": "Easy",
  "description": "Easy 30min jog on flat path",
  "planned": true,
  "completion": "As planned",
  "subjective_feel": "Good",
  "knee_status": "No issues",
  "notes": "Felt strong, no discomfort. Weather was nice.",
  "logged_at": "2025-11-16T18:30:00Z"
}
```

## Quick Format

For fast logging, you can provide all info in one line:
```
/log-workout Run 30min easy - felt good, no knee issues
```

Will be parsed as:
- Type: Run
- Duration: 30min
- Intensity: Easy
- Feel: Good
- Knee: No issues

## Special Tracking

### ACL Monitoring
Always asks about knee status to track recovery progress.

### Red Flags
If you report:
- Pain during workout
- Knee swelling
- Feeling of instability

The command will:
1. Log the concern
2. Suggest using `/injury-check` workflow
3. Recommend contacting Medical Trainer

### Performance Highlights
If you note a PR, achievement, or breakthrough:
- Celebration message
- Flagged for coaches to see
- Saved in achievements log

## Integration

This data is used by:
- **Triathlon Coach**: Reviews adherence and adjusts future plans
- **Strength Coach**: Tracks strength session completion
- **Medical Trainer**: Monitors knee status over time
- **Nutritionist**: Sees actual training volume (vs. planned)
- **Health Review**: Monthly progress assessment

## Examples

**Example 1: Swim workout**
```
User: /log-workout
Bot: Let's log your workout!

Date: [Default today: 2025-11-16]
> [User presses enter]

Type (Swim/Bike/Run/Strength/Other):
> Swim

Duration (minutes):
> 45

Intensity (Easy/Moderate/Hard):
> Moderate

Description:
> 2000m mixed drills and steady swimming

Completed as planned? (yes/no/modified):
> yes

How did it feel? (Great/Good/Okay/Tough/Struggled):
> Great

Knee status:
> No issues - swimming is comfortable

Any additional notes?
> Worked on catch technique, feeling improvements

✅ Workout logged! Great session! 🏊
```

**Example 2: Quick one-liner**
```
User: /log-workout Strength 45min moderate - good session, knee stable
Bot: ✅ Logged:
- Strength training: 45 minutes
- Intensity: Moderate
- Felt: Good
- Knee: Stable
Great work! 💪
```

**Example 3: Issue reported**
```
User: /log-workout Run 20min easy - had to stop, knee pain
Bot: ⚠️ Logged workout with knee pain noted.

I'm concerned about the knee pain you reported. I recommend:
1. Rest and ice the knee
2. Use /injury-check to get Medical Trainer assessment
3. Avoid running until assessed

Would you like me to run an injury check now?
```

## Summary Stats

Monthly, the command can show:
```
User: /log-workout summary

📊 November 2025 Training Summary:
Total workouts: 24
Total hours: 38.5

By type:
- Swim: 8 sessions, 10 hours
- Bike: 7 sessions, 15 hours
- Run: 6 sessions, 8 hours
- Strength: 3 sessions, 5.5 hours

Adherence: 92% (24/26 planned workouts)
Average feel: Good
Knee status: 100% issue-free sessions ✅

Great month! 🎉
```

---

Use this command after every workout to build a comprehensive training history. It takes < 1 minute and provides valuable data for your coaches.

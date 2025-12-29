# IMPL-001: Garmin Sleep Analysis Update

## Goal Description

Update the recovery analysis algorithm to align with Garmin's sleep grading system. Currently, the system uses a generic "hours + quality" check. The new logic will prioritize the **Sleep Score (0-100)** to determine sleep status, reflecting Garmin's official tiers:

| Tier | Label      | Score Range | Status Mapping |
|------|------------|-------------|----------------|
| Q1   | Excellent  | 90-100      | `good`         |
| Q2   | Good       | 80-89       | `good`         |
| Q3   | Fair       | 70-79       | `moderate`     |
| Q4   | Fair       | 60-69       | `moderate`     |
| Q5   | Poor       | 50-59       | `poor`         |
| Q6   | Very Poor  | < 50        | `poor`         |

This change ensures that strict "8 hours" rules don't penalize users who sleep efficiently (high score) but for shorter durations, which is the philosophy behind Garmin's scoring.

## User Review Required

> [!NOTE]
> This change shifts the primary metric from **Sleep Duration** to **Sleep Score**.
> If your `intervals.icu` data does not populate `sleepScore`, the analysis will fall back to the old duration-based logic.

## Proposed Changes

### Logic Updates in `src/intervals/analyze-recovery.ts`

#### 1. `assessSleepStatus` Function (lines 222-237)

- **Primary Check**: Use `avgSleepScore` (`wellnessSummary.avg_sleep_score`).
  - **Good**: Score >= 80 (Q1/Q2)
  - **Moderate**: Score 60-79 (Q3/Q4)
  - **Poor**: Score < 60 (Q5/Q6)
- **Fallback**: If score is missing or invalid (< 1), retain existing duration/quality logic.

```typescript
function assessSleepStatus(wellnessSummary: WellnessSummary): 'good' | 'moderate' | 'poor' {
  const avgSleepScore = wellnessSummary.avg_sleep_score ?? 0;

  // Primary: Garmin Sleep Score (0-100)
  if (avgSleepScore >= 1) {
    if (avgSleepScore >= 80) return 'good';      // Q1/Q2
    if (avgSleepScore >= 60) return 'moderate';  // Q3/Q4
    return 'poor';                                // Q5/Q6
  }

  // Fallback: Duration + Quality (when score unavailable)
  const avgSleepHours = wellnessSummary.avg_sleep_hours ?? 0;
  const avgSleepQuality = wellnessSummary.avg_sleep_quality ?? 0;

  if (avgSleepHours >= 8 && avgSleepQuality > 7) return 'good';
  if (avgSleepHours < 7 || avgSleepQuality < 5) return 'poor';
  return 'moderate';
}
```

#### 2. `detectRedFlags` Function (lines 253-322)

Add sleep score-based red flag detection after line 281:

```typescript
// Sleep score red flag
const avgSleepScore = wellnessSummary.avg_sleep_score ?? 0;
if (avgSleepScore >= 1 && avgSleepScore < 60) {
  flags.push('Poor sleep quality: Average Garmin sleep score below 60 (Q5/Q6 tier)');
}
```

#### 3. `checkConsecutivePoorSleep` Function (lines 327-349)

Update to use sleep score as primary indicator:

```typescript
function checkConsecutivePoorSleep(wellnessData: WellnessData[]): number {
  let maxConsecutive = 0;
  let currentConsecutive = 0;

  const sorted = wellnessData
    .filter((day) => day.date != null)
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const day of sorted) {
    const sleepScore = day.sleepScore ?? 0;
    const sleepHours = day.sleepSecs ? day.sleepSecs / 3600 : 0;
    const sleepQuality = day.sleepQuality ?? 0;

    // Primary: Score-based (Q5/Q6 = poor)
    // Fallback: Duration/quality-based when score unavailable
    const isPoorByScore = sleepScore >= 1 && sleepScore < 60;
    const isPoorByDuration = sleepHours < 7 || sleepQuality < 5;
    const isPoorSleep = isPoorByScore || (sleepScore < 1 && isPoorByDuration);

    if (isPoorSleep) {
      currentConsecutive++;
      maxConsecutive = Math.max(maxConsecutive, currentConsecutive);
    } else {
      currentConsecutive = 0;
    }
  }

  return maxConsecutive;
}
```

#### 4. `generateRecoveryInsights` Function (lines 467-564)

Update sleep insight to include Garmin Q-tier label:

```typescript
// Helper function to get Q-tier label
function getGarminSleepTier(score: number): string {
  if (score >= 90) return 'Excellent (Q1)';
  if (score >= 80) return 'Good (Q2)';
  if (score >= 70) return 'Fair (Q3)';
  if (score >= 60) return 'Fair (Q4)';
  if (score >= 50) return 'Poor (Q5)';
  return 'Very Poor (Q6)';
}

// In generateRecoveryInsights, update sleep insight:
const avgSleepScore = wellnessSummary.avg_sleep_score ?? 0;
const sleepTierText = avgSleepScore >= 1
  ? `Garmin Sleep Score: ${avgSleepScore.toFixed(0)} - ${getGarminSleepTier(avgSleepScore)}. `
  : '';

const sleepInsight = `${sleepTierText}Sleep averaged ${avgSleep.toFixed(1)} hours/night...`;
```

#### 5. `generateRecoveryRecommendations` Function (lines 389-461)

Update sleep-specific recommendations to reference score tiers:

```typescript
// Sleep-specific recommendations (updated)
if (sleepStatus === 'poor') {
  const avgSleepScore = wellnessSummary?.avg_sleep_score ?? 0;
  if (avgSleepScore >= 1 && avgSleepScore < 50) {
    recommendations.push('Very poor sleep (Q6): Consider sleep study if pattern persists');
  } else if (avgSleepScore >= 1 && avgSleepScore < 60) {
    recommendations.push('Poor sleep (Q5): Focus on sleep hygiene and consistent schedule');
  }
  recommendations.push('Prioritize sleep: aim for 8.5-9 hours per night');
  recommendations.push('Reduce evening screen time and caffeine after 2 PM');
} else if (sleepStatus === 'moderate') {
  recommendations.push('Sleep score in Fair range (Q3/Q4): Focus on consistency for improvement');
}
```

### New Files

#### [NEW] `tests/unit/intervals/analyze-recovery.test.ts`

Create a unit test suite to verify:

1. **`assessSleepStatus` tests**:
   - Score >= 80 returns `'good'`
   - Score 60-79 returns `'moderate'`
   - Score < 60 returns `'poor'`
   - Score = 0 (missing) falls back to duration/quality logic

2. **`checkConsecutivePoorSleep` tests**:
   - Correctly counts consecutive poor nights by score
   - Falls back to duration when score missing
   - Mixed score/no-score data handled correctly

3. **`detectRedFlags` tests**:
   - Adds red flag when avg score < 60

4. **`generateRecoveryInsights` tests**:
   - Includes Q-tier label in sleep insight when score available
   - Omits Q-tier when score missing

5. **`getGarminSleepTier` tests**:
   - Returns correct tier for each score boundary (90, 80, 70, 60, 50, <50)

## Verification Plan

### Automated Tests

Run the new unit test suite:

```bash
npx vitest tests/unit/intervals/analyze-recovery.test.ts
```

### Manual Verification

1. Run the weekly analysis for the last week (which has real data):
   ```bash
   npm run intervals:analyze -- --week last
   ```
2. Check the "Recovery Analysis" section in the terminal output or the generated JSON file.
3. Verify that:
   - "Sleep Status" reflects the Sleep Score (not just hours)
   - Insights include Garmin Q-tier labels (e.g., "Good (Q2)")
   - Red flags trigger for avg score < 60
   - Recommendations mention Q-tier context

## Summary of Changes

| Function | Change Type | Description |
|----------|-------------|-------------|
| `assessSleepStatus` | Modified | Primary: score-based, Fallback: duration-based |
| `detectRedFlags` | Modified | Add score < 60 red flag |
| `checkConsecutivePoorSleep` | Modified | Score-based poor detection with fallback |
| `generateRecoveryInsights` | Modified | Add Q-tier label to sleep insight |
| `generateRecoveryRecommendations` | Modified | Score-tier-specific advice |
| `getGarminSleepTier` | **New** | Helper to map score → Q-tier label |

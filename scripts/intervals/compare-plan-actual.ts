/**
 * Plan vs Actual Comparison Module
 *
 * Compares planned workouts (events) from intervals.icu
 * against actual completed activities to track training plan adherence.
 */

import type { EventData, ActivityData } from '../interfaces/intervals-types.js';
import type {
  PlanComparison,
  AdherenceSummary,
  MatchedWorkout,
  MissedWorkout,
  UnplannedWorkout,
  WorkoutDeviation,
  LoadComparison,
  DisciplineLoadComparison,
  DailyLoadComparison,
} from '../interfaces/plan-comparison-types.js';
import { formatDate, getWeekRange, getDayName, isSameDay } from '../utils/date-helpers.js';

/**
 * Compare planned workouts against actual activities for a week
 */
export function comparePlanVsActual(
  plannedEvents: EventData[],
  actualActivities: ActivityData[],
  weekStartDate: Date
): PlanComparison {
  const { monday: weekStart, sunday: weekEnd } = getWeekRange(weekStartDate);

  // Filter events to only include workouts (exclude races, notes, etc.)
  const plannedWorkouts = plannedEvents.filter(isWorkoutEvent);

  // Match planned workouts with actual activities
  const { matched, missed, unplanned } = matchWorkouts(plannedWorkouts, actualActivities);

  // Calculate adherence metrics
  const adherenceSummary = calculateAdherence(plannedWorkouts, actualActivities, matched, missed, unplanned);

  // Compare load between planned and actual
  const loadComparison = compareLoad(plannedWorkouts, actualActivities, weekStartDate);

  // Generate insights
  const insights = generateInsights(adherenceSummary, loadComparison, matched, missed, unplanned);

  return {
    week_start: weekStart,
    week_end: weekEnd,
    adherence_summary: adherenceSummary,
    matched_workouts: matched,
    missed_workouts: missed,
    unplanned_workouts: unplanned,
    load_comparison: loadComparison,
    insights,
  };
}

/**
 * Determine if an event is a workout (vs race, note, etc.)
 */
function isWorkoutEvent(event: EventData): boolean {
  // Workout events typically have:
  // - category: 'WORKOUT' or similar
  // - load or duration specified
  // - workout_doc with steps
  const category = event.category?.toUpperCase() || '';

  // Include: WORKOUT, RIDE, RUN, SWIM, etc.
  // Exclude: RACE, NOTE, DAY_OFF, etc.
  const workoutCategories = ['WORKOUT', 'RIDE', 'RUN', 'SWIM', 'BIKE', 'STRENGTH', 'WEIGHTTRAINING'];
  const excludeCategories = ['RACE', 'NOTE', 'DAY_OFF', 'REST'];

  if (excludeCategories.some((cat) => category.includes(cat))) {
    return false;
  }

  return (
    workoutCategories.some((cat) => category.includes(cat)) ||
    event.load != null ||
    event.duration != null ||
    event.workout_doc != null
  );
}

/**
 * Match planned workouts with actual activities
 */
function matchWorkouts(
  plannedWorkouts: EventData[],
  actualActivities: ActivityData[]
): {
  matched: MatchedWorkout[];
  missed: MissedWorkout[];
  unplanned: UnplannedWorkout[];
} {
  const matched: MatchedWorkout[] = [];
  const missed: MissedWorkout[] = [];
  const unplanned: UnplannedWorkout[] = [];

  const usedActivities = new Set<string>();

  // Try to match each planned workout with an actual activity
  for (const planned of plannedWorkouts) {
    const plannedDate = new Date(planned.start_date_local);

    // Find activities on the same day
    const candidateActivities = actualActivities.filter(
      (activity) =>
        !usedActivities.has(activity.id) &&
        isSameDay(new Date(activity.start_date_local), plannedDate)
    );

    if (candidateActivities.length === 0) {
      // No activity on planned day - workout was missed
      missed.push({
        planned,
        date: formatDate(plannedDate),
        reason: 'skipped',
        impact: assessMissedWorkoutImpact(planned),
      });
      continue;
    }

    // Find best matching activity
    const bestMatch = findBestMatch(planned, candidateActivities);

    if (bestMatch) {
      usedActivities.add(bestMatch.activity.id);
      matched.push({
        planned,
        actual: bestMatch.activity,
        date: formatDate(plannedDate),
        match_quality: bestMatch.quality,
        deviations: bestMatch.deviations,
      });
    } else {
      // No good match found
      missed.push({
        planned,
        date: formatDate(plannedDate),
        reason: 'unknown',
        impact: assessMissedWorkoutImpact(planned),
      });
    }
  }

  // Identify unplanned activities
  for (const activity of actualActivities) {
    if (!usedActivities.has(activity.id)) {
      unplanned.push({
        actual: activity,
        date: formatDate(new Date(activity.start_date_local)),
        category: categorizeUnplannedWorkout(activity),
        impact: assessUnplannedWorkoutImpact(activity),
      });
    }
  }

  return { matched, missed, unplanned };
}

/**
 * Find the best matching activity for a planned workout
 */
function findBestMatch(
  planned: EventData,
  candidates: ActivityData[]
): { activity: ActivityData; quality: 'exact' | 'close' | 'loose'; deviations: WorkoutDeviation[] } | null {
  let bestScore = 0;
  let bestActivity: ActivityData | null = null;
  let bestDeviations: WorkoutDeviation[] = [];
  let bestQuality: 'exact' | 'close' | 'loose' = 'loose';

  for (const activity of candidates) {
    const { score, deviations } = scoreMatch(planned, activity);

    if (score > bestScore) {
      bestScore = score;
      bestActivity = activity;
      bestDeviations = deviations;

      // Determine match quality based on score
      if (score >= 90) bestQuality = 'exact';
      else if (score >= 70) bestQuality = 'close';
      else bestQuality = 'loose';
    }
  }

  // Require minimum score of 50 to consider a match
  if (bestScore < 50 || !bestActivity) {
    return null;
  }

  return {
    activity: bestActivity,
    quality: bestQuality,
    deviations: bestDeviations,
  };
}

/**
 * Score how well an activity matches a planned workout
 * Returns score (0-100) and list of deviations
 */
function scoreMatch(
  planned: EventData,
  actual: ActivityData
): { score: number; deviations: WorkoutDeviation[] } {
  let score = 0;
  const deviations: WorkoutDeviation[] = [];

  // Check type/category match (40 points)
  const typeMatch = checkTypeMatch(planned, actual);
  score += typeMatch.score;
  if (typeMatch.deviation) deviations.push(typeMatch.deviation);

  // Check duration match (30 points)
  if (planned.duration && actual.moving_time) {
    const plannedDuration = planned.duration;
    const actualDuration = actual.moving_time;
    const durationDiff = Math.abs(actualDuration - plannedDuration);
    const durationDiffPercent = (durationDiff / plannedDuration) * 100;

    if (durationDiffPercent <= 5) {
      score += 30;
    } else if (durationDiffPercent <= 15) {
      score += 20;
      deviations.push({
        aspect: 'duration',
        planned_value: plannedDuration,
        actual_value: actualDuration,
        difference_percent: durationDiffPercent,
        severity: 'minor',
      });
    } else if (durationDiffPercent <= 30) {
      score += 10;
      deviations.push({
        aspect: 'duration',
        planned_value: plannedDuration,
        actual_value: actualDuration,
        difference_percent: durationDiffPercent,
        severity: 'moderate',
      });
    } else {
      deviations.push({
        aspect: 'duration',
        planned_value: plannedDuration,
        actual_value: actualDuration,
        difference_percent: durationDiffPercent,
        severity: 'significant',
      });
    }
  }

  // Check load match (30 points)
  if (planned.load && actual.icu_training_load) {
    const plannedLoad = planned.load;
    const actualLoad = actual.icu_training_load;
    const loadDiff = Math.abs(actualLoad - plannedLoad);
    const loadDiffPercent = (loadDiff / plannedLoad) * 100;

    if (loadDiffPercent <= 10) {
      score += 30;
    } else if (loadDiffPercent <= 20) {
      score += 20;
      deviations.push({
        aspect: 'load',
        planned_value: plannedLoad,
        actual_value: actualLoad,
        difference_percent: loadDiffPercent,
        severity: 'minor',
      });
    } else if (loadDiffPercent <= 40) {
      score += 10;
      deviations.push({
        aspect: 'load',
        planned_value: plannedLoad,
        actual_value: actualLoad,
        difference_percent: loadDiffPercent,
        severity: 'moderate',
      });
    } else {
      deviations.push({
        aspect: 'load',
        planned_value: plannedLoad,
        actual_value: actualLoad,
        difference_percent: loadDiffPercent,
        severity: 'significant',
      });
    }
  }

  return { score, deviations };
}

/**
 * Check if activity type matches planned workout type
 */
function checkTypeMatch(
  planned: EventData,
  actual: ActivityData
): { score: number; deviation?: WorkoutDeviation } {
  const plannedType = normalizeType(planned.category || '');
  const actualType = normalizeType(actual.type || '');

  if (plannedType === actualType) {
    return { score: 40 };
  }

  // Partial matches (e.g., indoor vs outdoor bike)
  if (
    (plannedType === 'ride' && actualType === 'virtualride') ||
    (plannedType === 'run' && actualType === 'virtualrun')
  ) {
    return { score: 30 };
  }

  return {
    score: 0,
    deviation: {
      aspect: 'type',
      planned_value: plannedType,
      actual_value: actualType,
      severity: 'significant',
    },
  };
}

/**
 * Normalize workout/activity type for comparison
 */
function normalizeType(type: string): string {
  const normalized = type.toLowerCase().replace(/[^a-z]/g, '');

  const typeMap: Record<string, string> = {
    'ride': 'ride',
    'bike': 'ride',
    'cycling': 'ride',
    'virtualride': 'virtualride',
    'run': 'run',
    'running': 'run',
    'virtualrun': 'virtualrun',
    'swim': 'swim',
    'swimming': 'swim',
    'strength': 'strength',
    'weighttraining': 'strength',
    'workout': 'workout',
  };

  return typeMap[normalized] || normalized;
}

/**
 * Assess the impact of a missed workout
 */
function assessMissedWorkoutImpact(planned: EventData): 'low' | 'medium' | 'high' {
  const load = planned.load || 0;
  const duration = planned.duration || 0;

  // High impact: key workouts with high load
  if (load > 100 || duration > 7200) {
    return 'high';
  }

  // Medium impact: moderate workouts
  if (load > 50 || duration > 3600) {
    return 'medium';
  }

  // Low impact: easy/short workouts
  return 'low';
}

/**
 * Categorize an unplanned workout
 */
function categorizeUnplannedWorkout(
  activity: ActivityData
): 'spontaneous' | 'recovery' | 'make_up' | 'unknown' {
  const load = activity.icu_training_load || 0;
  const intensity = activity.intensity || 0;

  // Recovery workout: low load and low intensity
  if (load < 30 && intensity < 0.6) {
    return 'recovery';
  }

  // Could be a make-up workout if moderate to high load
  if (load > 50) {
    return 'make_up';
  }

  return 'spontaneous';
}

/**
 * Assess the impact of an unplanned workout
 */
function assessUnplannedWorkoutImpact(activity: ActivityData): 'positive' | 'neutral' | 'negative' {
  const load = activity.icu_training_load || 0;
  const intensity = activity.intensity || 0;

  // Positive: recovery or easy aerobic
  if (load < 40 && intensity < 0.7) {
    return 'positive';
  }

  // Negative: high load unplanned workout could disrupt plan
  if (load > 80 || intensity > 0.9) {
    return 'negative';
  }

  return 'neutral';
}

/**
 * Calculate adherence metrics
 */
function calculateAdherence(
  plannedWorkouts: EventData[],
  actualActivities: ActivityData[],
  matched: MatchedWorkout[],
  missed: MissedWorkout[],
  unplanned: UnplannedWorkout[]
): AdherenceSummary {
  const totalPlanned = plannedWorkouts.length;
  const totalCompleted = actualActivities.length;
  const matchedCount = matched.length;
  const missedCount = missed.length;
  const unplannedCount = unplanned.length;

  const adherenceRate = totalPlanned > 0 ? (matchedCount / totalPlanned) * 100 : 100;

  // Calculate load adherence
  const plannedLoad = plannedWorkouts.reduce((sum, w) => sum + (w.load || 0), 0);
  const actualLoad = actualActivities.reduce((sum, a) => sum + (a.icu_training_load || 0), 0);
  const loadAdherenceRate =
    plannedLoad > 0 ? Math.min(100, (actualLoad / plannedLoad) * 100) : 100;

  return {
    total_planned: totalPlanned,
    total_completed: totalCompleted,
    matched: matchedCount,
    missed: missedCount,
    unplanned: unplannedCount,
    adherence_rate: Math.round(adherenceRate * 10) / 10,
    load_adherence_rate: Math.round(loadAdherenceRate * 10) / 10,
  };
}

/**
 * Compare load between planned and actual
 */
function compareLoad(
  plannedWorkouts: EventData[],
  actualActivities: ActivityData[],
  weekStartDate: Date
): LoadComparison {
  const plannedTotalLoad = plannedWorkouts.reduce((sum, w) => sum + (w.load || 0), 0);
  const actualTotalLoad = actualActivities.reduce((sum, a) => sum + (a.icu_training_load || 0), 0);
  const loadDifference = actualTotalLoad - plannedTotalLoad;
  const loadDifferencePercent =
    plannedTotalLoad > 0 ? (loadDifference / plannedTotalLoad) * 100 : 0;

  // Group by discipline
  const byDiscipline = compareLoadByDiscipline(plannedWorkouts, actualActivities);

  // Group by day
  const byDay = compareLoadByDay(plannedWorkouts, actualActivities, weekStartDate);

  return {
    planned_total_load: Math.round(plannedTotalLoad * 10) / 10,
    actual_total_load: Math.round(actualTotalLoad * 10) / 10,
    load_difference: Math.round(loadDifference * 10) / 10,
    load_difference_percent: Math.round(loadDifferencePercent * 10) / 10,
    by_discipline: byDiscipline,
    by_day: byDay,
  };
}

/**
 * Compare load by discipline
 */
function compareLoadByDiscipline(
  plannedWorkouts: EventData[],
  actualActivities: ActivityData[]
): DisciplineLoadComparison[] {
  const disciplines = new Set<string>();

  plannedWorkouts.forEach((w) => disciplines.add(normalizeType(w.category || 'workout')));
  actualActivities.forEach((a) => disciplines.add(normalizeType(a.type || 'workout')));

  return Array.from(disciplines).map((discipline) => {
    const plannedLoad = plannedWorkouts
      .filter((w) => normalizeType(w.category || '') === discipline)
      .reduce((sum, w) => sum + (w.load || 0), 0);

    const actualLoad = actualActivities
      .filter((a) => normalizeType(a.type || '') === discipline)
      .reduce((sum, a) => sum + (a.icu_training_load || 0), 0);

    const difference = actualLoad - plannedLoad;
    const differencePercent = plannedLoad > 0 ? (difference / plannedLoad) * 100 : 0;

    return {
      discipline: discipline.charAt(0).toUpperCase() + discipline.slice(1),
      planned_load: Math.round(plannedLoad * 10) / 10,
      actual_load: Math.round(actualLoad * 10) / 10,
      difference: Math.round(difference * 10) / 10,
      difference_percent: Math.round(differencePercent * 10) / 10,
    };
  });
}

/**
 * Compare load by day
 */
function compareLoadByDay(
  plannedWorkouts: EventData[],
  actualActivities: ActivityData[],
  weekStartDate: Date
): DailyLoadComparison[] {
  const dailyComparisons: DailyLoadComparison[] = [];

  for (let i = 0; i < 7; i++) {
    const date = new Date(weekStartDate);
    date.setDate(date.getDate() + i);
    const dateStr = formatDate(date);

    const plannedForDay = plannedWorkouts.filter((w) =>
      isSameDay(new Date(w.start_date_local), date)
    );
    const actualForDay = actualActivities.filter((a) =>
      isSameDay(new Date(a.start_date_local), date)
    );

    const plannedLoad = plannedForDay.reduce((sum, w) => sum + (w.load || 0), 0);
    const actualLoad = actualForDay.reduce((sum, a) => sum + (a.icu_training_load || 0), 0);
    const difference = actualLoad - plannedLoad;

    let adherenceStatus: 'matched' | 'under' | 'over' | 'rest_day' = 'rest_day';
    if (plannedLoad === 0 && actualLoad === 0) {
      adherenceStatus = 'rest_day';
    } else if (Math.abs(difference) <= plannedLoad * 0.15) {
      adherenceStatus = 'matched';
    } else if (actualLoad < plannedLoad) {
      adherenceStatus = 'under';
    } else {
      adherenceStatus = 'over';
    }

    dailyComparisons.push({
      date: dateStr,
      day_name: getDayName(date),
      planned_load: Math.round(plannedLoad * 10) / 10,
      actual_load: Math.round(actualLoad * 10) / 10,
      difference: Math.round(difference * 10) / 10,
      adherence_status: adherenceStatus,
    });
  }

  return dailyComparisons;
}

/**
 * Generate insights from the comparison
 */
function generateInsights(
  adherence: AdherenceSummary,
  load: LoadComparison,
  matched: MatchedWorkout[],
  missed: MissedWorkout[],
  unplanned: UnplannedWorkout[]
): string[] {
  const insights: string[] = [];

  // Overall adherence insight
  if (adherence.adherence_rate >= 90) {
    insights.push('Excellent plan adherence! You completed nearly all planned workouts.');
  } else if (adherence.adherence_rate >= 70) {
    insights.push(
      `Good plan adherence at ${adherence.adherence_rate}%. Consider addressing missed workouts.`
    );
  } else if (adherence.adherence_rate >= 50) {
    insights.push(
      `Moderate plan adherence at ${adherence.adherence_rate}%. Plan may need adjustment for feasibility.`
    );
  } else {
    insights.push(
      `Low plan adherence at ${adherence.adherence_rate}%. Consider reviewing plan difficulty and life constraints.`
    );
  }

  // Load adherence insight
  if (Math.abs(load.load_difference_percent) <= 10) {
    insights.push('Training load closely matched the plan.');
  } else if (load.load_difference > 0) {
    insights.push(
      `Exceeded planned load by ${load.load_difference.toFixed(0)} TSS (${Math.abs(load.load_difference_percent).toFixed(0)}%). Monitor for overtraining signs.`
    );
  } else {
    insights.push(
      `Undershot planned load by ${Math.abs(load.load_difference).toFixed(0)} TSS (${Math.abs(load.load_difference_percent).toFixed(0)}%). Fitness gains may be limited.`
    );
  }

  // Missed workouts insight
  const highImpactMissed = missed.filter((m) => m.impact === 'high').length;
  if (highImpactMissed > 0) {
    insights.push(
      `${highImpactMissed} high-impact workout(s) missed. These were key sessions for your training progression.`
    );
  }

  // Unplanned workouts insight
  const negativeImpactUnplanned = unplanned.filter((u) => u.impact === 'negative').length;
  if (negativeImpactUnplanned > 0) {
    insights.push(
      `${negativeImpactUnplanned} unplanned high-intensity workout(s) may have disrupted planned recovery.`
    );
  }

  // Workout deviations insight
  const significantDeviations = matched
    .flatMap((m) => m.deviations)
    .filter((d) => d.severity === 'significant').length;
  if (significantDeviations > 0) {
    insights.push(
      `${significantDeviations} workout(s) had significant deviations from plan. Review if workouts are appropriately prescribed.`
    );
  }

  return insights;
}

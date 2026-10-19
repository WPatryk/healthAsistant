/**
 * Workout Matching Module
 *
 * Handles matching planned workouts against actual activities
 * using a sophisticated scoring algorithm.
 */

import type { EventData, ActivityData } from '../../types/intervals-types.js';
import type {
  MatchedWorkout,
  MissedWorkout,
  UnplannedWorkout,
  WorkoutDeviation,
} from '../../types/plan-comparison-types.js';
import { formatDate, isSameDay } from '../../utils/date-helpers.js';

/**
 * WorkoutMatcher - Matches planned workouts with actual activities
 */
export class WorkoutMatcher {
  /**
   * Match planned workouts with actual activities
   */
  match(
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
          impact: this.assessMissedWorkoutImpact(planned),
        });
        continue;
      }

      // Find best matching activity
      const bestMatch = this.findBestMatch(planned, candidateActivities);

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
          impact: this.assessMissedWorkoutImpact(planned),
        });
      }
    }

    // Identify unplanned activities
    for (const activity of actualActivities) {
      if (!usedActivities.has(activity.id)) {
        unplanned.push({
          actual: activity,
          date: formatDate(new Date(activity.start_date_local)),
          category: this.categorizeUnplannedWorkout(activity),
          impact: this.assessUnplannedWorkoutImpact(activity),
        });
      }
    }

    return { matched, missed, unplanned };
  }

  /**
   * Find the best matching activity for a planned workout
   */
  private findBestMatch(
    planned: EventData,
    candidates: ActivityData[]
  ): {
    activity: ActivityData;
    quality: 'exact' | 'close' | 'loose';
    deviations: WorkoutDeviation[];
  } | null {
    let bestScore = 0;
    let bestActivity: ActivityData | null = null;
    let bestDeviations: WorkoutDeviation[] = [];
    let bestQuality: 'exact' | 'close' | 'loose' = 'loose';

    for (const activity of candidates) {
      const { score, deviations } = this.scoreMatch(planned, activity);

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
  private scoreMatch(
    planned: EventData,
    actual: ActivityData
  ): { score: number; deviations: WorkoutDeviation[] } {
    let score = 0;
    const deviations: WorkoutDeviation[] = [];

    // Check type/category match (40 points)
    const typeMatch = this.checkTypeMatch(planned, actual);
    score += typeMatch.score;
    if (typeMatch.deviation) deviations.push(typeMatch.deviation);
    if (typeMatch.score === 0) return { score, deviations };

    // Check duration match (30 points)
    // Note: planned events from TrainingPeaks use moving_time, not duration
    const plannedDuration = planned.moving_time || planned.duration;
    if (plannedDuration && actual.moving_time) {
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
    // Note: planned events may have load or load_target
    const plannedLoad = planned.load || planned.load_target;
    if (plannedLoad && actual.icu_training_load) {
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
  private checkTypeMatch(
    planned: EventData,
    actual: ActivityData
  ): { score: number; deviation?: WorkoutDeviation } {
    // Use type field (e.g., "Ride", "Run") if available, fallback to category (e.g., "WORKOUT")
    const plannedType = this.normalizeType(planned.type || planned.category || '');
    const actualType = this.normalizeType(actual.type || '');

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
  private normalizeType(type: string): string {
    const normalized = type.toLowerCase().replace(/[^a-z]/g, '');

    const typeMap: Record<string, string> = {
      ride: 'ride',
      bike: 'ride',
      cycling: 'ride',
      virtualride: 'virtualride',
      run: 'run',
      running: 'run',
      virtualrun: 'virtualrun',
      swim: 'swim',
      swimming: 'swim',
      strength: 'strength',
      weighttraining: 'strength',
      workout: 'workout',
    };

    return typeMap[normalized] || normalized;
  }

  /**
   * Assess the impact of a missed workout
   */
  private assessMissedWorkoutImpact(planned: EventData): 'low' | 'medium' | 'high' {
    const load = planned.load || planned.load_target || 0;
    const duration = planned.moving_time || planned.duration || 0;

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
  private categorizeUnplannedWorkout(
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
  private assessUnplannedWorkoutImpact(
    activity: ActivityData
  ): 'positive' | 'neutral' | 'negative' {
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
}

/**
 * Determine if an event is a workout (vs race, note, etc.)
 */
export function isWorkoutEvent(event: EventData): boolean {
  // Workout events typically have:
  // - category: 'WORKOUT' or similar
  // - load or duration specified
  // - workout_doc with steps
  const category = event.category?.toUpperCase() || '';

  // Include: WORKOUT, RIDE, RUN, SWIM, etc.
  // Exclude: RACE, NOTE, DAY_OFF, etc.
  const workoutCategories = [
    'WORKOUT',
    'RIDE',
    'RUN',
    'SWIM',
    'BIKE',
    'STRENGTH',
    'WEIGHTTRAINING',
  ];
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

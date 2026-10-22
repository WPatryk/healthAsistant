/**
 * Pure builder for the planned-versus-recorded training comparison (CONTRACTS §2.1, §2.2;
 * D16, D17). Counts and sums only: no energy estimates, scores or advice (ADR 0005).
 */

import type { NutritionPlanDay, NutritionPlanFile } from '../types/nutrition-types.js';
import { activityDate, type Activity } from './activities.js';
import type {
  Coverage,
  PlannedTraining,
  RecordedTraining,
  TrainingComparison,
  TrainingDay,
  TrainingMismatch,
  WeekAnalysis,
} from './types.js';

const SECONDS_PER_MINUTE = 60;

/**
 * Build the comparison. `activities` is null when the week has no activities file
 * (`no_training_data`); an empty array is a valid file and every day has a known zero.
 */
export function buildTraining(
  nutrition: WeekAnalysis,
  plan: NutritionPlanFile | null,
  activities: Activity[] | null
): TrainingComparison {
  const { weekStart } = nutrition;
  if (activities === null) {
    return { kind: 'no_training_data', weekStart, nutrition };
  }

  const days = nutrition.days.map((intake): TrainingDay => {
    const planned = plannedTraining(plan, intake.date);
    const recorded = recordedTraining(
      activities.filter((activity) => activityDate(activity) === intake.date)
    );
    return { date: intake.date, intake, planned, recorded, mismatch: mismatch(planned, recorded) };
  });
  return { kind: 'compared', weekStart, nutrition, days };
}

function plannedTraining(plan: NutritionPlanFile | null, date: string): PlannedTraining {
  if (plan === null) {
    return { kind: 'no_plan_entry', reason: 'no_plan_file' };
  }
  const entry: NutritionPlanDay | undefined = plan.daily_plans.find(
    (candidate) => candidate.date === date
  );
  if (entry === undefined) {
    return { kind: 'no_plan_entry', reason: 'no_plan_entry' };
  }

  // An entry without a training block or without sessions says nothing: unknown, not 0 (G1).
  const planned: PlannedTraining = {
    kind: 'planned',
    sessions: entry.training?.sessions?.length ?? null,
    durationMin: entry.training?.total_duration_min ?? null,
  };
  if (entry.nutrition.day_type !== undefined) {
    planned.dayType = entry.nutrition.day_type;
  }
  return planned;
}

function recordedTraining(activities: Activity[]): RecordedTraining {
  const movingSeconds = coverage(activities.map((activity) => activity.moving_time));
  return {
    count: activities.length,
    movingTimeMin: { sum: movingSeconds.sum / SECONDS_PER_MINUTE, known: movingSeconds.known },
    trainingLoad: coverage(activities.map((activity) => activity.icu_training_load)),
  };
}

/** Sum of the numbers supplied, and how many were; null and absent values are unknown (O5). */
function coverage(values: Array<number | null | undefined>): Coverage {
  let sum = 0;
  let known = 0;
  for (const value of values) {
    if (typeof value === 'number') {
      sum += value;
      known += 1;
    }
  }
  return { sum, known };
}

/** D16 and G1; durations and loads never affect it. */
function mismatch(planned: PlannedTraining, recorded: RecordedTraining): TrainingMismatch {
  const sessions = planned.kind === 'planned' ? planned.sessions : 0;
  if (sessions === null) {
    return 'unknown';
  }
  if (recorded.count > 0 && sessions === 0) {
    return 'recorded_not_planned';
  }
  if (sessions >= 1 && recorded.count === 0) {
    return 'planned_not_recorded';
  }
  return 'none';
}

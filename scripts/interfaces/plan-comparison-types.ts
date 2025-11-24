/**
 * Plan vs Actual Comparison Types
 *
 * Types for comparing planned workouts against actual completed activities
 * to track training plan adherence and deviations.
 */

import type { EventData, ActivityData } from './intervals-types.js';

/**
 * Overall plan vs actual comparison for a week
 */
export interface PlanComparison {
  week_start: string;
  week_end: string;
  adherence_summary: AdherenceSummary;
  matched_workouts: MatchedWorkout[];
  missed_workouts: MissedWorkout[];
  unplanned_workouts: UnplannedWorkout[];
  load_comparison: LoadComparison;
  insights: string[];
}

/**
 * Summary metrics for plan adherence
 */
export interface AdherenceSummary {
  total_planned: number;
  total_completed: number;
  matched: number;
  missed: number;
  unplanned: number;
  adherence_rate: number; // 0-100 percentage
  load_adherence_rate: number; // 0-100 percentage (how close actual load is to planned)
}

/**
 * A workout that was both planned and completed
 */
export interface MatchedWorkout {
  planned: EventData;
  actual: ActivityData;
  date: string;
  match_quality: 'exact' | 'close' | 'loose';
  deviations: WorkoutDeviation[];
}

/**
 * A planned workout that was not completed
 */
export interface MissedWorkout {
  planned: EventData;
  date: string;
  reason?: 'skipped' | 'rescheduled' | 'unknown';
  impact: 'low' | 'medium' | 'high';
}

/**
 * An actual workout that was not in the plan
 */
export interface UnplannedWorkout {
  actual: ActivityData;
  date: string;
  category: 'spontaneous' | 'recovery' | 'make_up' | 'unknown';
  impact: 'positive' | 'neutral' | 'negative';
}

/**
 * Deviation between planned and actual workout
 */
export interface WorkoutDeviation {
  aspect: 'duration' | 'load' | 'distance' | 'type' | 'intensity';
  planned_value: number | string;
  actual_value: number | string;
  difference_percent?: number;
  severity: 'minor' | 'moderate' | 'significant';
}

/**
 * Load comparison between planned and actual
 */
export interface LoadComparison {
  planned_total_load: number;
  actual_total_load: number;
  load_difference: number;
  load_difference_percent: number;
  by_discipline: DisciplineLoadComparison[];
  by_day: DailyLoadComparison[];
}

/**
 * Load comparison for a specific discipline
 */
export interface DisciplineLoadComparison {
  discipline: string;
  planned_load: number;
  actual_load: number;
  difference: number;
  difference_percent: number;
}

/**
 * Load comparison for a specific day
 */
export interface DailyLoadComparison {
  date: string;
  day_name: string;
  planned_load: number;
  actual_load: number;
  difference: number;
  adherence_status: 'matched' | 'under' | 'over' | 'rest_day';
}

/**
 * Plan adherence trend over multiple weeks
 */
export interface AdherenceTrend {
  weeks: WeeklyAdherence[];
  average_adherence_rate: number;
  trend: 'improving' | 'stable' | 'declining';
  patterns: string[];
}

/**
 * Weekly adherence data point
 */
export interface WeeklyAdherence {
  week_start: string;
  adherence_rate: number;
  load_adherence_rate: number;
  total_planned: number;
  total_completed: number;
}

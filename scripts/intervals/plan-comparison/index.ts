/**
 * Plan vs Actual Comparison Module
 *
 * Main entry point for comparing planned workouts (events) from intervals.icu
 * against actual completed activities to track training plan adherence.
 *
 * This module orchestrates the comparison workflow by delegating to specialized classes:
 * - WorkoutMatcher: Matches planned workouts with actual activities
 * - LoadComparator: Compares training load across dimensions
 * - InsightsGenerator: Calculates adherence metrics and generates insights
 */

import type { EventData, ActivityData } from '../../interfaces/intervals-types.js';
import type { PlanComparison } from '../../interfaces/plan-comparison-types.js';
import { getWeekRange } from '../../utils/date-helpers.js';
import { WorkoutMatcher, isWorkoutEvent } from './workout-matching.js';
import { LoadComparator } from './load-comparison.js';
import { InsightsGenerator } from './adherence-insights.js';

/**
 * Compare planned workouts against actual activities for a week
 *
 * @param plannedEvents - All planned events from intervals.icu (includes races, notes, etc.)
 * @param actualActivities - All completed activities for the week
 * @param weekStartDate - The Monday of the week to analyze
 * @returns Comprehensive plan comparison analysis
 */
export function comparePlanVsActual(
  plannedEvents: EventData[],
  actualActivities: ActivityData[],
  weekStartDate: Date
): PlanComparison {
  const { monday: weekStart, sunday: weekEnd } = getWeekRange(weekStartDate);

  // Filter events to only include workouts (exclude races, notes, etc.)
  const plannedWorkouts = plannedEvents.filter(isWorkoutEvent);

  // Initialize specialized components
  const matcher = new WorkoutMatcher();
  const loadComparator = new LoadComparator();
  const insightsGenerator = new InsightsGenerator();

  // Match planned workouts with actual activities
  const { matched, missed, unplanned } = matcher.match(plannedWorkouts, actualActivities);

  // Calculate adherence metrics
  const adherenceSummary = insightsGenerator.calculateAdherence(
    plannedWorkouts,
    actualActivities,
    matched,
    missed,
    unplanned
  );

  // Compare load between planned and actual
  const loadComparison = loadComparator.compare(plannedWorkouts, actualActivities, weekStartDate);

  // Generate insights
  const insights = insightsGenerator.generateInsights(
    adherenceSummary,
    loadComparison,
    matched,
    missed,
    unplanned
  );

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

// Re-export utility function for external use
export { isWorkoutEvent } from './workout-matching.js';

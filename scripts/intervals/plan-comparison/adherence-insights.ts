/**
 * Adherence Insights Module
 *
 * Calculates adherence metrics and generates actionable insights
 * from plan vs actual comparison.
 */

import type { EventData, ActivityData } from '../../interfaces/intervals-types.js';
import type {
  AdherenceSummary,
  MatchedWorkout,
  MissedWorkout,
  UnplannedWorkout,
  LoadComparison,
} from '../../interfaces/plan-comparison-types.js';

/**
 * InsightsGenerator - Calculates adherence and generates insights
 */
export class InsightsGenerator {
  /**
   * Calculate adherence metrics
   */
  calculateAdherence(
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
   * Generate insights from the comparison
   */
  generateInsights(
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
}

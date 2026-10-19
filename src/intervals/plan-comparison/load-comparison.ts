/**
 * Load Comparison Module
 *
 * Handles comparison of training load between planned and actual workouts
 * by total, discipline, and day-by-day.
 */

import type { EventData, ActivityData } from '../../types/intervals-types.js';
import type {
  LoadComparison,
  DisciplineLoadComparison,
  DailyLoadComparison,
} from '../../types/plan-comparison-types.js';
import { formatDate, getDayName, isSameDay } from '../../utils/date-helpers.js';

/**
 * LoadComparator - Compares training load across different dimensions
 */
export class LoadComparator {
  /**
   * Compare load between planned and actual workouts
   */
  compare(
    plannedWorkouts: EventData[],
    actualActivities: ActivityData[],
    weekStartDate: Date
  ): LoadComparison {
    const plannedTotalLoad = plannedWorkouts.reduce((sum, w) => sum + (w.load || 0), 0);
    const actualTotalLoad = actualActivities.reduce(
      (sum, a) => sum + (a.icu_training_load || 0),
      0
    );
    const loadDifference = actualTotalLoad - plannedTotalLoad;
    const loadDifferencePercent =
      plannedTotalLoad > 0 ? (loadDifference / plannedTotalLoad) * 100 : 0;

    // Group by discipline
    const byDiscipline = this.compareByDiscipline(plannedWorkouts, actualActivities);

    // Group by day
    const byDay = this.compareByDay(plannedWorkouts, actualActivities, weekStartDate);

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
   * Compare load by discipline (ride, run, swim, etc.)
   */
  private compareByDiscipline(
    plannedWorkouts: EventData[],
    actualActivities: ActivityData[]
  ): DisciplineLoadComparison[] {
    const disciplines = new Set<string>();

    plannedWorkouts.forEach((w) =>
      disciplines.add(this.normalizeType(w.type || w.category || 'workout'))
    );
    actualActivities.forEach((a) => disciplines.add(this.normalizeType(a.type || 'workout')));

    return Array.from(disciplines).map((discipline) => {
      const plannedLoad = plannedWorkouts
        .filter((w) => this.normalizeType(w.type || w.category || '') === discipline)
        .reduce((sum, w) => sum + (w.load || 0), 0);

      const actualLoad = actualActivities
        .filter((a) => this.normalizeType(a.type || '') === discipline)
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
   * Compare load by day (Monday-Sunday)
   */
  private compareByDay(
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
}

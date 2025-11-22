/**
 * Fitness Metrics Calculator
 *
 * Calculates training fitness metrics including CTL, ATL, and TSB.
 *
 * Formulas:
 * - CTL (Chronic Training Load): 42-day exponentially weighted moving average of TSS
 * - ATL (Acute Training Load): 7-day exponentially weighted moving average of TSS
 * - TSB (Training Stress Balance): CTL - ATL
 */

import type { ActivityData } from '../interfaces/intervals-types.js';
import { formatDate, addDays } from '../utils/date-helpers.js';

/**
 * Fitness metrics for a specific date
 */
export interface FitnessMetrics {
  date: string;
  tss: number;
  ctl: number;
  atl: number;
  tsb: number;
}

/**
 * Calculate exponentially weighted moving average
 *
 * @param previousEMA - Previous EMA value
 * @param todayValue - Today's value (TSS)
 * @param period - Time period (7 for ATL, 42 for CTL)
 * @returns New EMA value
 */
function calculateEMA(previousEMA: number, todayValue: number, period: number): number {
  const weight = 2 / (period + 1);
  return todayValue * weight + previousEMA * (1 - weight);
}

/**
 * Calculate fitness metrics for a date range
 *
 * @param activities - All activities (sorted by date)
 * @param startDate - Start date for calculation
 * @param endDate - End date for calculation
 * @param initialCTL - Initial CTL value (from previous period)
 * @param initialATL - Initial ATL value (from previous period)
 * @returns Array of fitness metrics for each day
 */
export function calculateFitnessMetrics(
  activities: ActivityData[],
  startDate: Date,
  endDate: Date,
  initialCTL: number = 0,
  initialATL: number = 0
): FitnessMetrics[] {
  const metrics: FitnessMetrics[] = [];

  // Group activities by date
  const activitiesByDate = new Map<string, ActivityData[]>();
  for (const activity of activities) {
    const date = activity.start_date_local.split('T')[0];
    if (!activitiesByDate.has(date)) {
      activitiesByDate.set(date, []);
    }
    activitiesByDate.get(date)!.push(activity);
  }

  let currentCTL = initialCTL;
  let currentATL = initialATL;
  let currentDate = new Date(startDate);

  while (currentDate <= endDate) {
    const dateStr = formatDate(currentDate);
    const dayActivities = activitiesByDate.get(dateStr) || [];

    // Calculate total TSS for the day
    const dayTSS = dayActivities.reduce(
      (sum, activity) => sum + (activity.icu_training_load || 0),
      0
    );

    // Update CTL and ATL
    currentCTL = calculateEMA(currentCTL, dayTSS, 42);
    currentATL = calculateEMA(currentATL, dayTSS, 7);

    // Calculate TSB
    const tsb = currentCTL - currentATL;

    metrics.push({
      date: dateStr,
      tss: Math.round(dayTSS * 10) / 10,
      ctl: Math.round(currentCTL * 10) / 10,
      atl: Math.round(currentATL * 10) / 10,
      tsb: Math.round(tsb * 10) / 10,
    });

    currentDate = addDays(currentDate, 1);
  }

  return metrics;
}

/**
 * Get fitness metrics for a specific week
 *
 * @param activities - All activities
 * @param mondayDate - Monday of the week to calculate
 * @param initialCTL - Initial CTL value
 * @param initialATL - Initial ATL value
 * @returns Fitness metrics for the end of the week (Sunday)
 */
export function getWeekFitnessMetrics(
  activities: ActivityData[],
  mondayDate: Date,
  initialCTL: number = 0,
  initialATL: number = 0
): { ctl: number; atl: number; tsb: number } {
  const sunday = addDays(mondayDate, 6);

  const metrics = calculateFitnessMetrics(
    activities,
    mondayDate,
    sunday,
    initialCTL,
    initialATL
  );

  if (metrics.length === 0) {
    return { ctl: initialCTL, atl: initialATL, tsb: initialCTL - initialATL };
  }

  // Return metrics from the last day of the week
  const lastMetrics = metrics[metrics.length - 1];
  return {
    ctl: lastMetrics.ctl,
    atl: lastMetrics.atl,
    tsb: lastMetrics.tsb,
  };
}

/**
 * Calculate fitness metrics using historical data
 *
 * This function calculates CTL and ATL by processing historical data
 * from up to 42 days before the target week to ensure accurate values.
 *
 * @param activities - All activities (including historical)
 * @param targetWeekMonday - Monday of the target week
 * @returns Fitness metrics for the target week
 */
export function calculateFitnessWithHistory(
  activities: ActivityData[],
  targetWeekMonday: Date
): { ctl: number; atl: number; tsb: number } {
  // Start calculation from 42 days before (for CTL)
  const startDate = addDays(targetWeekMonday, -42);
  const endDate = addDays(targetWeekMonday, 6); // Sunday of target week

  // Filter activities within the date range
  const relevantActivities = activities.filter(a => {
    const activityDate = new Date(a.start_date_local.split('T')[0]);
    return activityDate >= startDate && activityDate <= endDate;
  });

  // Sort by date
  relevantActivities.sort((a, b) =>
    a.start_date_local.localeCompare(b.start_date_local)
  );

  // Calculate metrics
  const metrics = calculateFitnessMetrics(
    relevantActivities,
    startDate,
    endDate,
    0, // No initial CTL (we're starting fresh)
    0  // No initial ATL
  );

  if (metrics.length === 0) {
    return { ctl: 0, atl: 0, tsb: 0 };
  }

  // Return metrics from the end of the target week
  const targetWeekEnd = formatDate(endDate);
  const weekEndMetrics = metrics.find(m => m.date === targetWeekEnd);

  if (weekEndMetrics) {
    return {
      ctl: weekEndMetrics.ctl,
      atl: weekEndMetrics.atl,
      tsb: weekEndMetrics.tsb,
    };
  }

  // Fallback to last available metrics
  const lastMetrics = metrics[metrics.length - 1];
  return {
    ctl: lastMetrics.ctl,
    atl: lastMetrics.atl,
    tsb: lastMetrics.tsb,
  };
}

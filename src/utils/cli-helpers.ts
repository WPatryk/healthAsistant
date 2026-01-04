/**
 * CLI helpers for week-based scripts
 *
 * Shared utilities for parsing CLI arguments and calculating week dates.
 */

import { getMondayOfWeek, addDays } from './date-helpers.js';

/**
 * Base options for week-based CLI commands
 */
export interface BaseWeekOptions {
  date?: string; // Specific date (YYYY-MM-DD)
  week?: string; // 'last', 'current', or number of weeks ago
}

/**
 * Calculate the Monday date based on CLI options
 *
 * @param options - CLI options with date or week specification
 * @returns Monday date of the target week
 *
 * @example
 * ```ts
 * calculateMondayFromOptions({ date: '2024-03-15' }) // Monday of that week
 * calculateMondayFromOptions({ week: 'last' })       // Previous Monday
 * calculateMondayFromOptions({ week: 'current' })    // This Monday
 * calculateMondayFromOptions({ week: '2' })          // Monday 2 weeks ago
 * calculateMondayFromOptions({})                     // This Monday (default)
 * ```
 */
export function calculateMondayFromOptions(options: BaseWeekOptions): Date {
  if (options.date) {
    const date = new Date(options.date);
    if (isNaN(date.getTime())) {
      throw new Error(`Invalid date format: ${options.date}. Use YYYY-MM-DD format.`);
    }
    return getMondayOfWeek(date);
  }

  if (options.week) {
    const today = new Date();
    const currentMonday = getMondayOfWeek(today);

    if (options.week === 'current') {
      return currentMonday;
    }

    if (options.week === 'last') {
      return addDays(currentMonday, -7);
    }

    const weeksAgo = parseInt(options.week, 10);
    if (isNaN(weeksAgo) || weeksAgo < 0) {
      throw new Error(
        `Invalid week value: ${options.week}. Use 'last', 'current', or a positive number.`
      );
    }

    return addDays(currentMonday, -7 * weeksAgo);
  }

  // Default: current week
  return getMondayOfWeek(new Date());
}

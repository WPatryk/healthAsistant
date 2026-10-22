/**
 * CLI helpers for week-based scripts
 *
 * Shared utilities for parsing CLI arguments and calculating week dates.
 */

import { getMondayOfWeek, addDays, isIsoDate, parseDate, parseIsoDate } from './date-helpers.js';
import { TIME } from './constants.js';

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
  if (options.date !== undefined) {
    return getMondayOfWeek(parseDate(options.date));
  }

  if (options.week !== undefined) {
    const today = new Date();
    const currentMonday = getMondayOfWeek(today);

    if (options.week === 'current') {
      return currentMonday;
    }

    if (options.week === 'last') {
      return addDays(currentMonday, -TIME.DAYS_IN_WEEK);
    }

    const weeksAgo = Number(options.week);
    const monday = addDays(currentMonday, -TIME.DAYS_IN_WEEK * weeksAgo);
    if (
      !/^\d+$/.test(options.week) ||
      !Number.isSafeInteger(weeksAgo) ||
      isNaN(monday.getTime()) ||
      monday.getFullYear() < 0
    ) {
      throw new Error(
        `Invalid week value: ${options.week}. Use 'last', 'current', or a nonnegative whole number of weeks within the supported date range.`
      );
    }

    return monday;
  }

  // Default: current week
  return getMondayOfWeek(new Date());
}

/**
 * Resolve a strict week reference to the Monday (local midnight) of that week.
 *
 * Unlike {@link calculateMondayFromOptions}, nothing is guessed: `ref` must be a real
 * `YYYY-MM-DD` date (any day of the week; timestamps are rejected), `current`, `last`,
 * or a non-negative whole number of weeks ago (`0` is the current week).
 *
 * @param ref - The week reference
 * @param now - The clock used for `current`, `last` and numbers; injectable for tests
 * @throws Error `Invalid week reference ...` for anything else
 */
export function resolveWeekReference(ref: string, now: Date = new Date()): Date {
  const invalid = (): Error =>
    new Error(
      `Invalid week reference "${ref}". Use a real YYYY-MM-DD date, "current", "last", or a whole number of weeks ago.`
    );

  let monday: Date;
  if (isIsoDate(ref)) {
    monday = getMondayOfWeek(parseIsoDate(ref));
  } else if (ref === 'current') {
    monday = getMondayOfWeek(now);
  } else if (ref === 'last') {
    monday = addDays(getMondayOfWeek(now), -TIME.DAYS_IN_WEEK);
  } else if (/^\d+$/.test(ref) && Number.isSafeInteger(Number(ref))) {
    monday = addDays(getMondayOfWeek(now), -TIME.DAYS_IN_WEEK * Number(ref));
  } else {
    throw invalid();
  }

  if (isNaN(monday.getTime()) || monday.getFullYear() < 1) {
    throw invalid();
  }
  return monday;
}

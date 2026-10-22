/**
 * Date Helper Utilities
 *
 * Shared date manipulation functions for TrainingPeaks and intervals.icu integrations.
 * Provides consistent date parsing, formatting, and week calculation across the application.
 */

import { TIME } from './constants';

const ISO_TIMESTAMP_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?$/;

/**
 * Parse date string in unambiguous formats only
 *
 * Supports only:
 * - YYYY-MM-DD (validated local calendar date, at local midnight)
 * - ISO 8601 full format (YYYY-MM-DDTHH:mm:ss.sssZ)
 *
 * @param dateStr - Date string to parse
 * @returns Parsed Date object
 * @throws Error if date string cannot be parsed
 *
 * @example
 * ```typescript
 * parseDate('2025-11-20')              // => Date object for Nov 20, 2025
 * parseDate('2025-11-20T10:30:00Z')    // => Date object with time
 * parseDate('01/02/2025')              // => throws Error (ambiguous)
 * ```
 */
export function parseDate(dateStr: string): Date {
  // Only support YYYY-MM-DD format to avoid ambiguity
  const isoDateMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoDateMatch) {
    const year = parseInt(isoDateMatch[1], 10);
    const month = parseInt(isoDateMatch[2], 10) - 1; // Months are 0-indexed
    const day = parseInt(isoDateMatch[3], 10);
    // setFullYear avoids JavaScript's 1900 offset for years 00–99.
    const date = new Date(0);
    date.setFullYear(year, month, day);
    date.setHours(0, 0, 0, 0);
    if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) {
      throw new Error(`Invalid calendar date: "${dateStr}". Use a real YYYY-MM-DD date.`);
    }
    return date;
  }

  const isoTimestampMatch = dateStr.match(ISO_TIMESTAMP_PATTERN);
  if (isoTimestampMatch) {
    const [year, month, day] = isoTimestampMatch.slice(1, 4).map(Number);
    const calendarDate = new Date(0);
    calendarDate.setUTCFullYear(year, month - 1, day);
    const timestamp = new Date(dateStr);
    const isRealCalendarDay =
      calendarDate.getUTCMonth() === month - 1 && calendarDate.getUTCDate() === day;
    if (isRealCalendarDay && !isNaN(timestamp.getTime())) {
      return timestamp;
    }
    throw new Error(`Invalid calendar date: "${dateStr}". Use a real ISO 8601 timestamp.`);
  }

  throw new Error(
    `Could not parse date: "${dateStr}". ` + `Only YYYY-MM-DD and ISO 8601 formats are supported.`
  );
}

/**
 * Check whether a value is a strict ISO calendar date: exactly YYYY-MM-DD and a real day.
 * Unlike {@link parseDate}, timestamps are never accepted.
 */
export function isIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/**
 * Parse a strict ISO calendar date (YYYY-MM-DD) to local midnight.
 * Unlike {@link parseDate}, timestamps are rejected.
 *
 * @throws Error if the value is not a real YYYY-MM-DD date
 *
 * @example
 * ```typescript
 * parseIsoDate('2026-01-20')        // => local midnight on 2026-01-20
 * parseIsoDate('2026-02-30')        // => throws
 * parseIsoDate('2026-01-20T10:00Z') // => throws
 * ```
 */
export function parseIsoDate(value: string): Date {
  if (!isIsoDate(value)) {
    throw new Error(`Invalid calendar date "${value}". Use a real YYYY-MM-DD date.`);
  }
  return parseDate(value);
}

/**
 * Get the Monday of the week for any given date
 * Training weeks run Monday-Sunday
 *
 * @param date - Input date (not modified)
 * @returns New Date object representing Monday of that week
 *
 * @example
 * ```typescript
 * const thursday = new Date('2025-11-20');  // Thursday
 * const monday = getMondayOfWeek(thursday);
 * // => Date for 2025-11-17 (Monday)
 * ```
 */
export function getMondayOfWeek(date: Date): Date {
  const day = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const diff = day === 0 ? -TIME.SUNDAY_OFFSET : 1 - day; // If Sunday, go back 6 days; otherwise go back to Monday
  const monday = new Date(date);
  monday.setDate(date.getDate() + diff);
  // Reset time to midnight to avoid timezone issues
  monday.setHours(0, 0, 0, 0);
  return monday;
}

/**
 * Get the Sunday of the week for any given date
 * Training weeks run Monday-Sunday
 */
export function getSundayOfWeek(date: Date): Date {
  const monday = getMondayOfWeek(date);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + TIME.SUNDAY_OFFSET);
  sunday.setHours(23, 59, 59, 999);
  return sunday;
}

/**
 * Get all 7 days of the week starting from given date (auto-adjusts to Monday)
 * Returns array of Date objects from Monday to Sunday
 */
export function getWeekDates(weekStartDate: string | Date): Date[] {
  const inputDate = typeof weekStartDate === 'string' ? parseDate(weekStartDate) : weekStartDate;
  const monday = getMondayOfWeek(inputDate);
  const dates: Date[] = [];

  for (let i = 0; i < TIME.DAYS_IN_WEEK; i++) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    dates.push(date);
  }

  return dates;
}

/**
 * Format date as YYYY-MM-DD (ISO 8601 date format)
 * This is the standard format used throughout the application
 *
 * @param date - Date to format
 * @returns Date string in YYYY-MM-DD format
 *
 * @example
 * ```typescript
 * const date = new Date('2025-11-20T10:30:00Z');
 * formatDate(date);  // => '2025-11-20'
 * ```
 */
export function formatDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Format date as ISO 8601 string (YYYY-MM-DDTHH:mm:ss.sssZ)
 * Used for timestamps and API requests
 */
export function formatISO(date: Date): string {
  return date.toISOString();
}

/**
 * Get week range (Monday and Sunday dates) for a given date
 * Returns object with both dates in YYYY-MM-DD format
 */
export function getWeekRange(date: Date | string): { monday: string; sunday: string } {
  const inputDate = typeof date === 'string' ? parseDate(date) : date;
  const monday = getMondayOfWeek(inputDate);
  const sunday = getSundayOfWeek(inputDate);

  return {
    monday: formatDate(monday),
    sunday: formatDate(sunday),
  };
}

/**
 * Get date range for API queries
 * Returns object with oldest and newest dates in YYYY-MM-DD format
 */
export function getDateRange(
  startDate: Date | string,
  endDate: Date | string
): {
  oldest: string;
  newest: string;
} {
  const start = typeof startDate === 'string' ? parseDate(startDate) : startDate;
  const end = typeof endDate === 'string' ? parseDate(endDate) : endDate;

  return {
    oldest: formatDate(start),
    newest: formatDate(end),
  };
}

/**
 * Get the day name (Monday, Tuesday, etc.) for a given date
 */
export function getDayName(date: Date): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[date.getDay()];
}

/**
 * Add days to a date
 */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Subtract days from a date
 */
export function subtractDays(date: Date, days: number): Date {
  return addDays(date, -days);
}

/**
 * Check if two dates are the same day (ignoring time)
 */
export function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

/**
 * Get the start of day (00:00:00.000)
 */
export function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

/**
 * Get the end of day (23:59:59.999)
 */
export function endOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

/**
 * Parse duration string to minutes
 *
 * @param durationStr - Duration string in various formats
 * @returns Duration in minutes, or undefined if cannot parse
 *
 * @example
 * ```typescript
 * parseDuration('1:30')       // => 90 (1 hour 30 minutes)
 * parseDuration('45min')      // => 45
 * parseDuration('1h 30m')     // => 90
 * parseDuration('01:30:00')   // => 90
 * parseDuration('2 hours')    // => 120
 * parseDuration('invalid')    // => undefined
 * ```
 */
export function parseDuration(durationStr?: string): number | undefined {
  if (!durationStr) return undefined;

  // Try HH:MM:SS format
  const timeMatch3 = durationStr.match(/(\d+):(\d+):(\d+)/);
  if (timeMatch3) {
    const hours = parseInt(timeMatch3[1]);
    const minutes = parseInt(timeMatch3[2]);
    const seconds = parseInt(timeMatch3[3]);
    return hours * TIME.MINUTES_PER_HOUR + minutes + Math.round(seconds / TIME.SECONDS_PER_MINUTE);
  }

  // Try HH:MM format
  const timeMatch2 = durationStr.match(/(\d+):(\d+)/);
  if (timeMatch2) {
    const hours = parseInt(timeMatch2[1]);
    const minutes = parseInt(timeMatch2[2]);
    return hours * TIME.MINUTES_PER_HOUR + minutes;
  }

  // Try hours and minutes
  const hourMinMatch = durationStr.match(/(\d+)\s*h(?:our)?s?\s*(\d+)\s*m(?:in)?/i);
  if (hourMinMatch) {
    const hours = parseInt(hourMinMatch[1]);
    const minutes = parseInt(hourMinMatch[2]);
    return hours * TIME.MINUTES_PER_HOUR + minutes;
  }

  // Try minutes only
  const minMatch = durationStr.match(/(\d+)\s*min/i);
  if (minMatch) {
    return parseInt(minMatch[1]);
  }

  // Try hours only
  const hourMatch = durationStr.match(/(\d+)\s*h(?:our)?s?/i);
  if (hourMatch) {
    return parseInt(hourMatch[1]) * TIME.MINUTES_PER_HOUR;
  }

  return undefined;
}

/**
 * Convert seconds to hours
 *
 * @param seconds - Duration in seconds
 * @returns Duration in hours
 *
 * @example
 * ```typescript
 * secondsToHours(3600)   // => 1
 * secondsToHours(5400)   // => 1.5 (1 hour 30 minutes)
 * secondsToHours(7200)   // => 2
 * ```
 */
export function secondsToHours(seconds: number): number {
  return seconds / (TIME.MINUTES_PER_HOUR * TIME.SECONDS_PER_MINUTE);
}

/**
 * Convert seconds to minutes
 */
export function secondsToMinutes(seconds: number): number {
  return seconds / TIME.SECONDS_PER_MINUTE;
}

/**
 * Format seconds as HH:MM:SS
 */
export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / (TIME.MINUTES_PER_HOUR * TIME.SECONDS_PER_MINUTE));
  const minutes = Math.floor(
    (seconds % (TIME.MINUTES_PER_HOUR * TIME.SECONDS_PER_MINUTE)) / TIME.SECONDS_PER_MINUTE
  );
  const secs = seconds % TIME.SECONDS_PER_MINUTE;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  } else {
    return `${minutes}:${String(secs).padStart(2, '0')}`;
  }
}

/**
 * Format decimal hours as HH:MM (e.g., 1.5 hours => "1:30")
 *
 * @param hours - Duration in decimal hours (e.g., 1.5 for 1 hour 30 minutes)
 * @returns Formatted string in HH:MM format
 *
 * @example
 * ```typescript
 * formatHoursAsTime(1.5)   // => "1:30"
 * formatHoursAsTime(0.25)  // => "0:15"
 * formatHoursAsTime(2.75)  // => "2:45"
 * formatHoursAsTime(0.8)   // => "0:48"
 * ```
 */
export function formatHoursAsTime(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * TIME.MINUTES_PER_HOUR);
  return `${h}:${String(m).padStart(2, '0')}`;
}

/**
 * Get the number of days between two dates
 */
export function daysBetween(date1: Date, date2: Date): number {
  const oneDay =
    TIME.HOURS_PER_DAY * TIME.MINUTES_PER_HOUR * TIME.SECONDS_PER_MINUTE * TIME.MS_PER_SECOND; // milliseconds in a day
  const diffMs = Math.abs(date2.getTime() - date1.getTime());
  return Math.round(diffMs / oneDay);
}

/**
 * Check if a date is in the past
 */
export function isPast(date: Date): boolean {
  return date < new Date();
}

/**
 * Check if a date is in the future
 */
export function isFuture(date: Date): boolean {
  return date > new Date();
}

/**
 * Get yesterday's date
 */
export function getYesterday(): Date {
  return subtractDays(new Date(), 1);
}

/**
 * Get tomorrow's date
 */
export function getTomorrow(): Date {
  return addDays(new Date(), 1);
}

/**
 * Get the current week's Monday
 */
export function getCurrentWeekMonday(): Date {
  return getMondayOfWeek(new Date());
}

/**
 * Get the previous week's Monday
 */
export function getPreviousWeekMonday(): Date {
  const today = new Date();
  const lastWeek = subtractDays(today, TIME.DAYS_IN_WEEK);
  return getMondayOfWeek(lastWeek);
}

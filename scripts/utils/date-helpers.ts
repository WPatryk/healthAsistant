/**
 * Date Helper Utilities
 *
 * Shared date manipulation functions for TrainingPeaks and intervals.icu integrations.
 * Provides consistent date parsing, formatting, and week calculation across the application.
 */

/**
 * Parse date string in various formats
 * Supports: YYYY-MM-DD, MM/DD/YYYY, DD/MM/YYYY, and ISO 8601
 */
export function parseDate(dateStr: string): Date {
  const formats = [
    // YYYY-MM-DD
    /^(\d{4})-(\d{2})-(\d{2})$/,
    // MM/DD/YYYY
    /^(\d{2})\/(\d{2})\/(\d{4})$/,
    // DD/MM/YYYY
    /^(\d{2})\/(\d{2})\/(\d{4})$/,
  ];

  // Try YYYY-MM-DD first (preferred format)
  const match1 = dateStr.match(formats[0]);
  if (match1) {
    return new Date(parseInt(match1[1]), parseInt(match1[2]) - 1, parseInt(match1[3]));
  }

  // Try native Date parsing (handles ISO 8601 and other formats)
  const date = new Date(dateStr);
  if (!isNaN(date.getTime())) {
    return date;
  }

  throw new Error(`Could not parse date: ${dateStr}`);
}

/**
 * Get the Monday of the week for any given date
 * Training weeks run Monday-Sunday
 */
export function getMondayOfWeek(date: Date): Date {
  const day = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const diff = day === 0 ? -6 : 1 - day; // If Sunday, go back 6 days; otherwise go back to Monday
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
  sunday.setDate(monday.getDate() + 6);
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

  for (let i = 0; i < 7; i++) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    dates.push(date);
  }

  return dates;
}

/**
 * Format date as YYYY-MM-DD (ISO 8601 date format)
 * This is the standard format used throughout the application
 */
export function formatDate(date: Date): string {
  const year = date.getFullYear();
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
export function getDateRange(startDate: Date | string, endDate: Date | string): {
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
 * Examples: "1:30" -> 90, "45min" -> 45, "1h 30m" -> 90, "01:30:00" -> 90
 */
export function parseDuration(durationStr?: string): number | undefined {
  if (!durationStr) return undefined;

  // Try HH:MM:SS format
  const timeMatch3 = durationStr.match(/(\d+):(\d+):(\d+)/);
  if (timeMatch3) {
    const hours = parseInt(timeMatch3[1]);
    const minutes = parseInt(timeMatch3[2]);
    const seconds = parseInt(timeMatch3[3]);
    return hours * 60 + minutes + Math.round(seconds / 60);
  }

  // Try HH:MM format
  const timeMatch2 = durationStr.match(/(\d+):(\d+)/);
  if (timeMatch2) {
    const hours = parseInt(timeMatch2[1]);
    const minutes = parseInt(timeMatch2[2]);
    return hours * 60 + minutes;
  }

  // Try minutes only
  const minMatch = durationStr.match(/(\d+)\s*min/i);
  if (minMatch) {
    return parseInt(minMatch[1]);
  }

  // Try hours and minutes
  const hourMinMatch = durationStr.match(/(\d+)\s*h(?:our)?s?\s*(\d+)\s*m(?:in)?/i);
  if (hourMinMatch) {
    const hours = parseInt(hourMinMatch[1]);
    const minutes = parseInt(hourMinMatch[2]);
    return hours * 60 + minutes;
  }

  // Try hours only
  const hourMatch = durationStr.match(/(\d+)\s*h(?:our)?s?/i);
  if (hourMatch) {
    return parseInt(hourMatch[1]) * 60;
  }

  return undefined;
}

/**
 * Convert seconds to hours
 */
export function secondsToHours(seconds: number): number {
  return seconds / 3600;
}

/**
 * Convert seconds to minutes
 */
export function secondsToMinutes(seconds: number): number {
  return seconds / 60;
}

/**
 * Format seconds as HH:MM:SS
 */
export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  } else {
    return `${minutes}:${String(secs).padStart(2, '0')}`;
  }
}

/**
 * Get the number of days between two dates
 */
export function daysBetween(date1: Date, date2: Date): number {
  const oneDay = 24 * 60 * 60 * 1000; // milliseconds in a day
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
  const lastWeek = subtractDays(today, 7);
  return getMondayOfWeek(lastWeek);
}

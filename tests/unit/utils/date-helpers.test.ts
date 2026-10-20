/**
 * Unit tests for date-helpers.ts
 *
 * Run with: npm test
 */

import { describe, it, expect } from 'vitest';
import {
  parseDate,
  getMondayOfWeek,
  getSundayOfWeek,
  getWeekDates,
  formatDate,
  formatISO,
  getDateRange,
  parseDuration,
  secondsToHours,
  secondsToMinutes,
  getWeekRange,
  getDayName,
  addDays,
  subtractDays,
  isSameDay,
  startOfDay,
  endOfDay,
  formatDuration,
  formatHoursAsTime,
  daysBetween,
  isPast,
  isFuture,
  getYesterday,
  getTomorrow,
  getCurrentWeekMonday,
  getPreviousWeekMonday,
} from '../../../src/utils/date-helpers.js';

describe('parseDate', () => {
  it.each(['2026-02-30', '2025-02-29', '2026-04-31', '2026-00-10', '2026-13-01', '2026-01-00'])(
    'rejects impossible calendar date %s',
    (date) => {
      expect(() => parseDate(date)).toThrow(/Invalid calendar date/);
    }
  );

  it.each(['2026-02-30T00:00:00', '2026-02-30T10:00:00Z', '2025-02-29T12:00:00+01:00'])(
    'rejects impossible calendar day in timestamp %s',
    (timestamp) => {
      expect(() => parseDate(timestamp)).toThrow(/Invalid calendar date/);
    }
  );

  it.each(['Tue Feb 30 2026', 'Tue Mar 03 2026', 'Tomorrow', '2026-03-02T25:00:00'])(
    'rejects non-ISO or out-of-range timestamp text %s',
    (text) => {
      expect(() => parseDate(text)).toThrow();
    }
  );

  it.each([
    ['2025-11-20T10:30:00.123Z', '2025-11-20T10:30:00.123Z'],
    ['2025-11-20T10:30:00+02:00', '2025-11-20T08:30:00.000Z'],
    ['2025-11-20T10:30Z', '2025-11-20T10:30:00.000Z'],
  ])('keeps the instant of valid timestamp %s', (input, expectedIso) => {
    expect(parseDate(input).toISOString()).toBe(expectedIso);
  });

  it('accepts the proleptic leap day in year 0 in timestamp form like the date-only form', () => {
    expect(parseDate('0000-02-29T12:00:00Z').toISOString()).toBe('0000-02-29T12:00:00.000Z');
    expect(() => parseDate('0001-02-29T12:00:00Z')).toThrow(/Invalid calendar date/);
  });

  it('keeps zone-less timestamps on the local leap day', () => {
    const parsed = parseDate('2024-02-29T23:30:00');
    expect([parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), parsed.getHours()]).toEqual([
      2024, 1, 29, 23,
    ]);
  });

  it('preserves leap days and years below one hundred', () => {
    expect(formatDate(parseDate('2024-02-29'))).toBe('2024-02-29');
    expect(parseDate('0099-01-05').getFullYear()).toBe(99);
    expect(formatDate(parseDate('0099-01-05'))).toBe('0099-01-05');
  });
  it('should parse YYYY-MM-DD format', () => {
    const date = parseDate('2025-11-20');
    expect(date.getFullYear()).toBe(2025);
    expect(date.getMonth()).toBe(10); // November is month 10 (0-indexed)
    expect(date.getDate()).toBe(20);
  });

  it('should parse ISO 8601 format with time', () => {
    const date = parseDate('2025-11-20T10:30:00Z');
    expect(date).toBeInstanceOf(Date);
    expect(isNaN(date.getTime())).toBe(false);
  });

  it('should throw error for ambiguous formats', () => {
    expect(() => parseDate('01/02/2025')).toThrow(
      /Only YYYY-MM-DD and ISO 8601 formats are supported/
    );
  });

  it('should throw error for invalid date strings', () => {
    expect(() => parseDate('invalid-date')).toThrow(/Could not parse date/);
  });

  it('should throw error for MM-DD-YYYY format', () => {
    expect(() => parseDate('11-20-2025')).toThrow(
      /Only YYYY-MM-DD and ISO 8601 formats are supported/
    );
  });
});

describe('getMondayOfWeek', () => {
  it('should return Monday for a Thursday', () => {
    const thursday = new Date('2025-11-20'); // Thursday
    const monday = getMondayOfWeek(thursday);
    expect(formatDate(monday)).toBe('2025-11-17');
    expect(monday.getDay()).toBe(1); // Monday is day 1
  });

  it('should return same date if input is Monday', () => {
    const monday = new Date('2025-11-17'); // Monday
    const result = getMondayOfWeek(monday);
    expect(formatDate(result)).toBe('2025-11-17');
  });

  it('should handle Sunday correctly', () => {
    const sunday = new Date('2025-11-23'); // Sunday
    const monday = getMondayOfWeek(sunday);
    expect(formatDate(monday)).toBe('2025-11-17'); // Previous Monday
  });

  it('should not modify the input date', () => {
    const original = new Date('2025-11-20');
    const originalTime = original.getTime();
    getMondayOfWeek(original);
    expect(original.getTime()).toBe(originalTime);
  });
});

describe('formatDate', () => {
  it('should format date as YYYY-MM-DD', () => {
    const date = new Date('2025-11-20T10:30:00Z');
    const formatted = formatDate(date);
    expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('should pad single-digit months and days', () => {
    const date = new Date(2025, 0, 5); // January 5, 2025
    const formatted = formatDate(date);
    expect(formatted).toMatch(/2025-01-05/);
  });

  it('should handle year 2000', () => {
    const date = new Date(2000, 11, 31); // December 31, 2000
    const formatted = formatDate(date);
    expect(formatted).toBe('2000-12-31');
  });
});

describe('parseDuration', () => {
  it('should parse HH:MM:SS format', () => {
    expect(parseDuration('01:30:00')).toBe(90);
    expect(parseDuration('02:15:30')).toBe(136); // 2 hours 15 minutes + 30 seconds (rounds to 1 minute)
    expect(parseDuration('02:15:00')).toBe(135); // Exactly 2 hours 15 minutes
  });

  it('should parse HH:MM format', () => {
    expect(parseDuration('1:30')).toBe(90);
    expect(parseDuration('2:45')).toBe(165);
  });

  it('should parse "Xmin" format', () => {
    expect(parseDuration('45min')).toBe(45);
    expect(parseDuration('30 min')).toBe(30);
  });

  it('should parse "Xh Ym" format', () => {
    expect(parseDuration('1h 30m')).toBe(90);
    expect(parseDuration('1h 30min')).toBe(90);
    expect(parseDuration('2 hours 15 minutes')).toBe(135);
    expect(parseDuration('2h 15m')).toBe(135);
  });

  it('should parse "Xh" format', () => {
    expect(parseDuration('2h')).toBe(120);
    expect(parseDuration('1hour')).toBe(60);
  });

  it('should return undefined for invalid format', () => {
    expect(parseDuration('invalid')).toBeUndefined();
    expect(parseDuration('')).toBeUndefined();
    expect(parseDuration(undefined)).toBeUndefined();
  });
});

describe('secondsToHours', () => {
  it('should convert seconds to hours', () => {
    expect(secondsToHours(3600)).toBe(1);
    expect(secondsToHours(7200)).toBe(2);
    expect(secondsToHours(5400)).toBe(1.5);
  });

  it('should handle zero', () => {
    expect(secondsToHours(0)).toBe(0);
  });

  it('should handle fractions', () => {
    expect(secondsToHours(1800)).toBe(0.5); // 30 minutes
  });
});

describe('secondsToMinutes', () => {
  it('should convert seconds to minutes', () => {
    expect(secondsToMinutes(60)).toBe(1);
    expect(secondsToMinutes(120)).toBe(2);
    expect(secondsToMinutes(90)).toBe(1.5);
  });

  it('should handle zero', () => {
    expect(secondsToMinutes(0)).toBe(0);
  });
});

describe('getWeekRange', () => {
  it('should return Monday and Sunday for any date in week', () => {
    const thursday = new Date('2025-11-20');
    const range = getWeekRange(thursday);
    expect(range.monday).toBe('2025-11-17');
    expect(range.sunday).toBe('2025-11-23');
  });

  it('should accept string dates', () => {
    const range = getWeekRange('2025-11-20');
    expect(range.monday).toBe('2025-11-17');
    expect(range.sunday).toBe('2025-11-23');
  });
});

describe('getDayName', () => {
  it('should return correct day names', () => {
    expect(getDayName(new Date('2025-11-17'))).toBe('Monday');
    expect(getDayName(new Date('2025-11-18'))).toBe('Tuesday');
    expect(getDayName(new Date('2025-11-19'))).toBe('Wednesday');
    expect(getDayName(new Date('2025-11-20'))).toBe('Thursday');
    expect(getDayName(new Date('2025-11-21'))).toBe('Friday');
    expect(getDayName(new Date('2025-11-22'))).toBe('Saturday');
    expect(getDayName(new Date('2025-11-23'))).toBe('Sunday');
  });
});

describe('addDays', () => {
  it('should add days to a date', () => {
    const date = new Date('2025-11-20');
    const result = addDays(date, 5);
    expect(formatDate(result)).toBe('2025-11-25');
  });

  it('should handle negative days (subtract)', () => {
    const date = new Date('2025-11-20');
    const result = addDays(date, -5);
    expect(formatDate(result)).toBe('2025-11-15');
  });

  it('should not modify original date', () => {
    const date = new Date('2025-11-20');
    const originalTime = date.getTime();
    addDays(date, 5);
    expect(date.getTime()).toBe(originalTime);
  });
});

describe('isSameDay', () => {
  it('should return true for same day different times', () => {
    const date1 = new Date('2025-11-20T10:00:00Z');
    const date2 = new Date('2025-11-20T18:00:00Z');
    expect(isSameDay(date1, date2)).toBe(true);
  });

  it('should return false for different days', () => {
    const date1 = new Date('2025-11-20');
    const date2 = new Date('2025-11-21');
    expect(isSameDay(date1, date2)).toBe(false);
  });

  it('should return true for exact same date', () => {
    const date = new Date('2025-11-20');
    expect(isSameDay(date, date)).toBe(true);
  });
});

describe('getSundayOfWeek', () => {
  it('should return Sunday for a Thursday', () => {
    const thursday = new Date('2025-11-20');
    const sunday = getSundayOfWeek(thursday);
    expect(formatDate(sunday)).toBe('2025-11-23');
    expect(sunday.getDay()).toBe(0); // Sunday is day 0
  });

  it('should return same date if input is Sunday', () => {
    const sunday = new Date('2025-11-23');
    const result = getSundayOfWeek(sunday);
    expect(formatDate(result)).toBe('2025-11-23');
  });

  it('should handle Monday correctly', () => {
    const monday = new Date('2025-11-17');
    const sunday = getSundayOfWeek(monday);
    expect(formatDate(sunday)).toBe('2025-11-23');
  });

  it('should set time to end of day', () => {
    const thursday = new Date('2025-11-20');
    const sunday = getSundayOfWeek(thursday);
    expect(sunday.getHours()).toBe(23);
    expect(sunday.getMinutes()).toBe(59);
    expect(sunday.getSeconds()).toBe(59);
  });
});

describe('getWeekDates', () => {
  it('should return 7 dates starting from Monday', () => {
    const dates = getWeekDates('2025-11-20');
    expect(dates).toHaveLength(7);
    expect(formatDate(dates[0])).toBe('2025-11-17'); // Monday
    expect(formatDate(dates[6])).toBe('2025-11-23'); // Sunday
  });

  it('should accept Date object', () => {
    const dates = getWeekDates(new Date('2025-11-20'));
    expect(dates).toHaveLength(7);
    expect(formatDate(dates[0])).toBe('2025-11-17');
  });

  it('should return consecutive days', () => {
    const dates = getWeekDates('2025-11-20');
    for (let i = 1; i < dates.length; i++) {
      const diffMs = dates[i].getTime() - dates[i - 1].getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      expect(diffDays).toBeCloseTo(1, 0);
    }
  });
});

describe('formatISO', () => {
  it('should format date as ISO 8601 string', () => {
    const date = new Date('2025-11-20T10:30:00Z');
    const iso = formatISO(date);
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/);
  });

  it('should include milliseconds', () => {
    const date = new Date('2025-11-20T10:30:00.123Z');
    const iso = formatISO(date);
    expect(iso).toContain('.123Z');
  });
});

describe('getDateRange', () => {
  it('should return oldest and newest dates', () => {
    const range = getDateRange('2025-11-17', '2025-11-23');
    expect(range.oldest).toBe('2025-11-17');
    expect(range.newest).toBe('2025-11-23');
  });

  it('should accept Date objects', () => {
    const range = getDateRange(new Date('2025-11-17'), new Date('2025-11-23'));
    expect(range.oldest).toBe('2025-11-17');
    expect(range.newest).toBe('2025-11-23');
  });

  it('should accept mixed string and Date', () => {
    const range = getDateRange('2025-11-17', new Date('2025-11-23'));
    expect(range.oldest).toBe('2025-11-17');
    expect(range.newest).toBe('2025-11-23');
  });
});

describe('subtractDays', () => {
  it('should subtract days from a date', () => {
    const date = new Date('2025-11-20');
    const result = subtractDays(date, 5);
    expect(formatDate(result)).toBe('2025-11-15');
  });

  it('should handle month boundary', () => {
    const date = new Date('2025-11-03');
    const result = subtractDays(date, 5);
    expect(formatDate(result)).toBe('2025-10-29');
  });

  it('should not modify original date', () => {
    const date = new Date('2025-11-20');
    const originalTime = date.getTime();
    subtractDays(date, 5);
    expect(date.getTime()).toBe(originalTime);
  });
});

describe('startOfDay', () => {
  it('should set time to 00:00:00.000', () => {
    const date = new Date('2025-11-20T15:30:45.123');
    const result = startOfDay(date);
    expect(result.getHours()).toBe(0);
    expect(result.getMinutes()).toBe(0);
    expect(result.getSeconds()).toBe(0);
    expect(result.getMilliseconds()).toBe(0);
  });

  it('should preserve the date', () => {
    const date = new Date('2025-11-20T15:30:45.123');
    const result = startOfDay(date);
    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(10); // November
    expect(result.getDate()).toBe(20);
  });

  it('should not modify original date', () => {
    const date = new Date('2025-11-20T15:30:45.123');
    const originalTime = date.getTime();
    startOfDay(date);
    expect(date.getTime()).toBe(originalTime);
  });
});

describe('endOfDay', () => {
  it('should set time to 23:59:59.999', () => {
    const date = new Date('2025-11-20T15:30:45.123');
    const result = endOfDay(date);
    expect(result.getHours()).toBe(23);
    expect(result.getMinutes()).toBe(59);
    expect(result.getSeconds()).toBe(59);
    expect(result.getMilliseconds()).toBe(999);
  });

  it('should preserve the date', () => {
    const date = new Date('2025-11-20T15:30:45.123');
    const result = endOfDay(date);
    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(10);
    expect(result.getDate()).toBe(20);
  });

  it('should not modify original date', () => {
    const date = new Date('2025-11-20T15:30:45.123');
    const originalTime = date.getTime();
    endOfDay(date);
    expect(date.getTime()).toBe(originalTime);
  });
});

describe('formatDuration', () => {
  it('should format seconds with hours as HH:MM:SS', () => {
    expect(formatDuration(3661)).toBe('1:01:01'); // 1 hour, 1 minute, 1 second
    expect(formatDuration(7200)).toBe('2:00:00'); // 2 hours
    expect(formatDuration(5400)).toBe('1:30:00'); // 1.5 hours
  });

  it('should format seconds without hours as MM:SS', () => {
    expect(formatDuration(90)).toBe('1:30'); // 1 minute 30 seconds
    expect(formatDuration(45)).toBe('0:45'); // 45 seconds
    expect(formatDuration(0)).toBe('0:00'); // 0 seconds
  });

  it('should pad minutes and seconds', () => {
    expect(formatDuration(3605)).toBe('1:00:05'); // 1 hour, 5 seconds
    expect(formatDuration(65)).toBe('1:05'); // 1 minute, 5 seconds
  });
});

describe('formatHoursAsTime', () => {
  it('should format decimal hours as HH:MM', () => {
    expect(formatHoursAsTime(1.5)).toBe('1:30');
    expect(formatHoursAsTime(2.75)).toBe('2:45');
    expect(formatHoursAsTime(0.25)).toBe('0:15');
  });

  it('should handle whole hours', () => {
    expect(formatHoursAsTime(1)).toBe('1:00');
    expect(formatHoursAsTime(2)).toBe('2:00');
    expect(formatHoursAsTime(0)).toBe('0:00');
  });

  it('should round minutes correctly', () => {
    expect(formatHoursAsTime(0.8)).toBe('0:48'); // 0.8 * 60 = 48
    expect(formatHoursAsTime(1.1)).toBe('1:06'); // 0.1 * 60 = 6
  });
});

describe('daysBetween', () => {
  it('should return number of days between two dates', () => {
    const date1 = new Date('2025-11-20');
    const date2 = new Date('2025-11-25');
    expect(daysBetween(date1, date2)).toBe(5);
  });

  it('should return absolute value (order independent)', () => {
    const date1 = new Date('2025-11-25');
    const date2 = new Date('2025-11-20');
    expect(daysBetween(date1, date2)).toBe(5);
  });

  it('should return 0 for same date', () => {
    const date = new Date('2025-11-20');
    expect(daysBetween(date, date)).toBe(0);
  });

  it('should handle month boundaries', () => {
    const date1 = new Date('2025-10-30');
    const date2 = new Date('2025-11-05');
    expect(daysBetween(date1, date2)).toBe(6);
  });
});

describe('isPast', () => {
  it('should return true for past dates', () => {
    const pastDate = new Date('2020-01-01');
    expect(isPast(pastDate)).toBe(true);
  });

  it('should return false for future dates', () => {
    const futureDate = new Date('2030-01-01');
    expect(isPast(futureDate)).toBe(false);
  });
});

describe('isFuture', () => {
  it('should return true for future dates', () => {
    const futureDate = new Date('2030-01-01');
    expect(isFuture(futureDate)).toBe(true);
  });

  it('should return false for past dates', () => {
    const pastDate = new Date('2020-01-01');
    expect(isFuture(pastDate)).toBe(false);
  });
});

describe('getYesterday', () => {
  it('should return a date one day before today', () => {
    const yesterday = getYesterday();
    const today = new Date();
    const diffMs = today.getTime() - yesterday.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    expect(diffDays).toBeCloseTo(1, 0);
  });
});

describe('getTomorrow', () => {
  it('should return a date one day after today', () => {
    const tomorrow = getTomorrow();
    const today = new Date();
    const diffMs = tomorrow.getTime() - today.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    expect(diffDays).toBeCloseTo(1, 0);
  });
});

describe('getCurrentWeekMonday', () => {
  it('should return a Monday', () => {
    const monday = getCurrentWeekMonday();
    expect(monday.getDay()).toBe(1); // Monday is day 1
  });

  it('should return a date within the current week', () => {
    const monday = getCurrentWeekMonday();
    const today = new Date();
    const diffDays = daysBetween(monday, today);
    expect(diffDays).toBeLessThan(8); // 0-6 days from Monday, but account for edge cases
  });
});

describe('getPreviousWeekMonday', () => {
  it('should return a Monday', () => {
    const monday = getPreviousWeekMonday();
    expect(monday.getDay()).toBe(1); // Monday is day 1
  });

  it('should be 7 days before current week Monday', () => {
    const currentMonday = getCurrentWeekMonday();
    const previousMonday = getPreviousWeekMonday();
    const diffDays = daysBetween(previousMonday, currentMonday);
    expect(diffDays).toBe(7);
  });
});

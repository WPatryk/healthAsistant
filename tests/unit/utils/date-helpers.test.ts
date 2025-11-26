/**
 * Unit tests for date-helpers.ts
 *
 * Run with: npm test
 */

import { describe, it, expect } from 'vitest';
import {
  parseDate,
  getMondayOfWeek,
  formatDate,
  parseDuration,
  secondsToHours,
  secondsToMinutes,
  getWeekRange,
  getDayName,
  addDays,
  isSameDay,
} from '../../../src/utils/date-helpers.js';

describe('parseDate', () => {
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

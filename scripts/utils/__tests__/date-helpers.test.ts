/**
 * Unit tests for date-helpers.ts
 *
 * Run with: npm test
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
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
} from '../date-helpers.js';

describe('parseDate', () => {
  it('should parse YYYY-MM-DD format', () => {
    const date = parseDate('2025-11-20');
    assert.strictEqual(date.getFullYear(), 2025);
    assert.strictEqual(date.getMonth(), 10); // November is month 10 (0-indexed)
    assert.strictEqual(date.getDate(), 20);
  });

  it('should parse ISO 8601 format with time', () => {
    const date = parseDate('2025-11-20T10:30:00Z');
    assert.ok(date instanceof Date);
    assert.ok(!isNaN(date.getTime()));
  });

  it('should throw error for ambiguous formats', () => {
    assert.throws(
      () => parseDate('01/02/2025'),
      /Only YYYY-MM-DD and ISO 8601 formats are supported/
    );
  });

  it('should throw error for invalid date strings', () => {
    assert.throws(
      () => parseDate('invalid-date'),
      /Could not parse date/
    );
  });

  it('should throw error for MM-DD-YYYY format', () => {
    assert.throws(
      () => parseDate('11-20-2025'),
      /Only YYYY-MM-DD and ISO 8601 formats are supported/
    );
  });
});

describe('getMondayOfWeek', () => {
  it('should return Monday for a Thursday', () => {
    const thursday = new Date('2025-11-20'); // Thursday
    const monday = getMondayOfWeek(thursday);
    assert.strictEqual(formatDate(monday), '2025-11-17');
    assert.strictEqual(monday.getDay(), 1); // Monday is day 1
  });

  it('should return same date if input is Monday', () => {
    const monday = new Date('2025-11-17'); // Monday
    const result = getMondayOfWeek(monday);
    assert.strictEqual(formatDate(result), '2025-11-17');
  });

  it('should handle Sunday correctly', () => {
    const sunday = new Date('2025-11-23'); // Sunday
    const monday = getMondayOfWeek(sunday);
    assert.strictEqual(formatDate(monday), '2025-11-17'); // Previous Monday
  });

  it('should not modify the input date', () => {
    const original = new Date('2025-11-20');
    const originalTime = original.getTime();
    getMondayOfWeek(original);
    assert.strictEqual(original.getTime(), originalTime);
  });
});

describe('formatDate', () => {
  it('should format date as YYYY-MM-DD', () => {
    const date = new Date('2025-11-20T10:30:00Z');
    const formatted = formatDate(date);
    assert.match(formatted, /^\d{4}-\d{2}-\d{2}$/);
  });

  it('should pad single-digit months and days', () => {
    const date = new Date(2025, 0, 5); // January 5, 2025
    const formatted = formatDate(date);
    assert.match(formatted, /2025-01-05/);
  });

  it('should handle year 2000', () => {
    const date = new Date(2000, 11, 31); // December 31, 2000
    const formatted = formatDate(date);
    assert.strictEqual(formatted, '2000-12-31');
  });
});

describe('parseDuration', () => {
  it('should parse HH:MM:SS format', () => {
    assert.strictEqual(parseDuration('01:30:00'), 90);
    assert.strictEqual(parseDuration('02:15:30'), 136); // 2 hours 15 minutes + 30 seconds (rounds to 1 minute)
    assert.strictEqual(parseDuration('02:15:00'), 135); // Exactly 2 hours 15 minutes
  });

  it('should parse HH:MM format', () => {
    assert.strictEqual(parseDuration('1:30'), 90);
    assert.strictEqual(parseDuration('2:45'), 165);
  });

  it('should parse "Xmin" format', () => {
    assert.strictEqual(parseDuration('45min'), 45);
    assert.strictEqual(parseDuration('30 min'), 30);
  });

  it('should parse "Xh Ym" format', () => {
    assert.strictEqual(parseDuration('1h 30m'), 90);
    assert.strictEqual(parseDuration('2h 15m'), 135);
  });

  it('should parse "Xh" format', () => {
    assert.strictEqual(parseDuration('2h'), 120);
    assert.strictEqual(parseDuration('1hour'), 60);
  });

  it('should return undefined for invalid format', () => {
    assert.strictEqual(parseDuration('invalid'), undefined);
    assert.strictEqual(parseDuration(''), undefined);
    assert.strictEqual(parseDuration(undefined), undefined);
  });
});

describe('secondsToHours', () => {
  it('should convert seconds to hours', () => {
    assert.strictEqual(secondsToHours(3600), 1);
    assert.strictEqual(secondsToHours(7200), 2);
    assert.strictEqual(secondsToHours(5400), 1.5);
  });

  it('should handle zero', () => {
    assert.strictEqual(secondsToHours(0), 0);
  });

  it('should handle fractions', () => {
    assert.strictEqual(secondsToHours(1800), 0.5); // 30 minutes
  });
});

describe('secondsToMinutes', () => {
  it('should convert seconds to minutes', () => {
    assert.strictEqual(secondsToMinutes(60), 1);
    assert.strictEqual(secondsToMinutes(120), 2);
    assert.strictEqual(secondsToMinutes(90), 1.5);
  });

  it('should handle zero', () => {
    assert.strictEqual(secondsToMinutes(0), 0);
  });
});

describe('getWeekRange', () => {
  it('should return Monday and Sunday for any date in week', () => {
    const thursday = new Date('2025-11-20');
    const range = getWeekRange(thursday);
    assert.strictEqual(range.monday, '2025-11-17');
    assert.strictEqual(range.sunday, '2025-11-23');
  });

  it('should accept string dates', () => {
    const range = getWeekRange('2025-11-20');
    assert.strictEqual(range.monday, '2025-11-17');
    assert.strictEqual(range.sunday, '2025-11-23');
  });
});

describe('getDayName', () => {
  it('should return correct day names', () => {
    assert.strictEqual(getDayName(new Date('2025-11-17')), 'Monday');
    assert.strictEqual(getDayName(new Date('2025-11-18')), 'Tuesday');
    assert.strictEqual(getDayName(new Date('2025-11-19')), 'Wednesday');
    assert.strictEqual(getDayName(new Date('2025-11-20')), 'Thursday');
    assert.strictEqual(getDayName(new Date('2025-11-21')), 'Friday');
    assert.strictEqual(getDayName(new Date('2025-11-22')), 'Saturday');
    assert.strictEqual(getDayName(new Date('2025-11-23')), 'Sunday');
  });
});

describe('addDays', () => {
  it('should add days to a date', () => {
    const date = new Date('2025-11-20');
    const result = addDays(date, 5);
    assert.strictEqual(formatDate(result), '2025-11-25');
  });

  it('should handle negative days (subtract)', () => {
    const date = new Date('2025-11-20');
    const result = addDays(date, -5);
    assert.strictEqual(formatDate(result), '2025-11-15');
  });

  it('should not modify original date', () => {
    const date = new Date('2025-11-20');
    const originalTime = date.getTime();
    addDays(date, 5);
    assert.strictEqual(date.getTime(), originalTime);
  });
});

describe('isSameDay', () => {
  it('should return true for same day different times', () => {
    const date1 = new Date('2025-11-20T10:00:00Z');
    const date2 = new Date('2025-11-20T18:00:00Z');
    assert.strictEqual(isSameDay(date1, date2), true);
  });

  it('should return false for different days', () => {
    const date1 = new Date('2025-11-20');
    const date2 = new Date('2025-11-21');
    assert.strictEqual(isSameDay(date1, date2), false);
  });

  it('should return true for exact same date', () => {
    const date = new Date('2025-11-20');
    assert.strictEqual(isSameDay(date, date), true);
  });
});

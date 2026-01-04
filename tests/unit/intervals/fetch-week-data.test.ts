/**
 * Unit tests for fetch-week-data.ts
 *
 * Run with: npm test
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  calculateMondayFromOptions,
  saveWellnessData,
  saveActivitiesData,
} from '../../../src/intervals/fetch-week-data.js';
import { formatDate } from '../../../src/utils/date-helpers.js';
import type { WellnessData, ActivityData } from '../../../src/types/intervals-types.js';
import * as fs from 'fs';
import { join } from 'path';

// Mock fs module
vi.mock('fs', () => ({
  writeFileSync: vi.fn(),
  mkdirSync: vi.fn(),
  existsSync: vi.fn(),
}));

describe('fetch-week-data', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('calculateMondayFromOptions', () => {
    it('should return current Monday when no options provided', () => {
      const today = new Date('2025-11-20'); // Thursday
      vi.useFakeTimers();
      vi.setSystemTime(today);

      const result = calculateMondayFromOptions({});

      expect(formatDate(result)).toBe('2025-11-17'); // Monday of that week
      vi.useRealTimers();
    });

    it('should return Monday for specific date', () => {
      const result = calculateMondayFromOptions({ date: '2025-11-20' }); // Thursday

      expect(formatDate(result)).toBe('2025-11-17'); // Monday
    });

    it('should handle when date is already Monday', () => {
      const result = calculateMondayFromOptions({ date: '2025-11-17' }); // Monday

      expect(formatDate(result)).toBe('2025-11-17'); // Same Monday
    });

    it('should return current Monday for week=current', () => {
      const today = new Date('2025-11-20');
      vi.useFakeTimers();
      vi.setSystemTime(today);

      const result = calculateMondayFromOptions({ week: 'current' });

      expect(formatDate(result)).toBe('2025-11-17');
      vi.useRealTimers();
    });

    it('should return last Monday for week=last', () => {
      const today = new Date('2025-11-20'); // Thursday
      vi.useFakeTimers();
      vi.setSystemTime(today);

      const result = calculateMondayFromOptions({ week: 'last' });

      expect(formatDate(result)).toBe('2025-11-10'); // Previous Monday
      vi.useRealTimers();
    });

    it('should calculate Monday for weeks ago', () => {
      const today = new Date('2025-11-20');
      vi.useFakeTimers();
      vi.setSystemTime(today);

      const result = calculateMondayFromOptions({ week: '2' }); // 2 weeks ago

      expect(formatDate(result)).toBe('2025-11-03');
      vi.useRealTimers();
    });

    it('should throw error for invalid date format', () => {
      expect(() => calculateMondayFromOptions({ date: 'invalid-date' })).toThrow(
        'Invalid date format'
      );
    });

    it('should throw error for invalid week value', () => {
      expect(() => calculateMondayFromOptions({ week: 'invalid' })).toThrow('Invalid week value');
    });

    it('should throw error for negative week number', () => {
      expect(() => calculateMondayFromOptions({ week: '-1' })).toThrow('Invalid week value');
    });
  });

  describe('saveWellnessData', () => {
    const mockWellness: WellnessData[] = [
      {
        id: '2025-11-17',
        athlete_id: 'test-athlete-123',
        date: '2025-11-17',
        restingHR: 45,
        hrv: 65,
        weight: 70.5,
        sleepSecs: 28800,
        avgSleepingHR: 42,
      },
      {
        id: '2025-11-18',
        athlete_id: 'test-athlete-123',
        date: '2025-11-18',
        restingHR: 46,
        hrv: 63,
        weight: 70.3,
        sleepSecs: 27000,
        avgSleepingHR: 43,
      },
    ];

    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2025-11-20T10:00:00Z'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should save wellness data to default directory', () => {
      const mondayDate = '2025-11-17';
      const filePath = saveWellnessData(mockWellness, mondayDate);

      expect(filePath).toBe(join('data', 'health', 'wellness', '2025-11-17_wellness.json'));
      expect(fs.mkdirSync).toHaveBeenCalledWith(join('data', 'health', 'wellness'), {
        recursive: true,
      });
      expect(fs.writeFileSync).toHaveBeenCalledWith(
        join('data', 'health', 'wellness', '2025-11-17_wellness.json'),
        expect.stringContaining('"week_start": "2025-11-17"'),
        'utf-8'
      );
    });

    it('should save wellness data to custom directory', () => {
      const mondayDate = '2025-11-17';
      const customDir = join('custom', 'output', 'dir');
      const filePath = saveWellnessData(mockWellness, mondayDate, customDir);

      expect(filePath).toBe(join('custom', 'output', 'dir', '2025-11-17_wellness.json'));
      expect(fs.mkdirSync).toHaveBeenCalledWith(join('custom', 'output', 'dir'), {
        recursive: true,
      });
    });

    it('should include metadata in saved file', () => {
      const mondayDate = '2025-11-17';
      saveWellnessData(mockWellness, mondayDate);

      const writeCall = (fs.writeFileSync as ReturnType<typeof vi.fn>).mock.calls[0];
      const savedData = JSON.parse(writeCall[1] as string) as Record<string, unknown>;

      expect(savedData).toMatchObject({
        fetched_at: '2025-11-20T10:00:00.000Z',
        week_start: '2025-11-17',
        count: 2,
        wellness: mockWellness,
      });
    });

    it('should format JSON with proper indentation', () => {
      const mondayDate = '2025-11-17';
      saveWellnessData(mockWellness, mondayDate);

      const writeCall = (fs.writeFileSync as ReturnType<typeof vi.fn>).mock.calls[0];
      const savedContent = writeCall[1] as string;

      // Check that it's pretty-printed (has newlines and indentation)
      expect(savedContent).toContain('\n');
      expect(savedContent).toContain('  '); // 2-space indentation
    });
  });

  describe('saveActivitiesData', () => {
    const mockActivities: ActivityData[] = [
      {
        id: 'activity-1',
        athlete_id: 'test-athlete-123',
        type: 'Run',
        name: 'Morning Run',
        start_date_local: '2025-11-17T07:00:00',
        distance: 10000,
        moving_time: 3600,
        icu_training_load: 85,
      },
      {
        id: 'activity-2',
        athlete_id: 'test-athlete-123',
        type: 'Bike',
        name: 'Bike Ride',
        start_date_local: '2025-11-18T08:00:00',
        distance: 50000,
        moving_time: 7200,
        icu_training_load: 120,
      },
    ];

    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2025-11-20T10:00:00Z'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should save activities data to default directory', () => {
      const mondayDate = '2025-11-17';
      const filePath = saveActivitiesData(mockActivities, mondayDate);

      expect(filePath).toBe(join('data', 'training', 'analysis', '2025-11-17_activities.json'));
      expect(fs.mkdirSync).toHaveBeenCalledWith(join('data', 'training', 'analysis'), {
        recursive: true,
      });
      expect(fs.writeFileSync).toHaveBeenCalledWith(
        join('data', 'training', 'analysis', '2025-11-17_activities.json'),
        expect.stringContaining('"week_start": "2025-11-17"'),
        'utf-8'
      );
    });

    it('should save activities data to custom directory', () => {
      const mondayDate = '2025-11-17';
      const customDir = join('custom', 'training', 'dir');
      const filePath = saveActivitiesData(mockActivities, mondayDate, customDir);

      expect(filePath).toBe(join('custom', 'training', 'dir', '2025-11-17_activities.json'));
      expect(fs.mkdirSync).toHaveBeenCalledWith(join('custom', 'training', 'dir'), {
        recursive: true,
      });
    });

    it('should include metadata in saved file', () => {
      const mondayDate = '2025-11-17';
      saveActivitiesData(mockActivities, mondayDate);

      const writeCall = (fs.writeFileSync as ReturnType<typeof vi.fn>).mock.calls[0];
      const savedData = JSON.parse(writeCall[1] as string) as Record<string, unknown>;

      expect(savedData).toMatchObject({
        fetched_at: '2025-11-20T10:00:00.000Z',
        week_start: '2025-11-17',
        count: 2,
        activities: mockActivities,
      });
    });

    it('should handle empty activities array', () => {
      const mondayDate = '2025-11-17';
      saveActivitiesData([], mondayDate);

      const writeCall = (fs.writeFileSync as ReturnType<typeof vi.fn>).mock.calls[0];
      const savedData = JSON.parse(writeCall[1] as string) as {
        count: number;
        activities: unknown[];
      };

      expect(savedData.count).toBe(0);
      expect(savedData.activities).toEqual([]);
    });

    it('should format JSON with proper indentation', () => {
      const mondayDate = '2025-11-17';
      saveActivitiesData(mockActivities, mondayDate);

      const writeCall = (fs.writeFileSync as ReturnType<typeof vi.fn>).mock.calls[0];
      const savedContent = writeCall[1] as string;

      // Check that it's pretty-printed
      expect(savedContent).toContain('\n');
      expect(savedContent).toContain('  ');
    });
  });

  describe('file operations', () => {
    it('should create nested directories recursively', () => {
      const mockWellness: WellnessData[] = [
        { id: '2025-11-17', athlete_id: 'test-athlete-123', date: '2025-11-17', restingHR: 45 },
      ];

      const deepDir = join('deep', 'nested', 'custom', 'dir');
      saveWellnessData(mockWellness, '2025-11-17', deepDir);

      expect(fs.mkdirSync).toHaveBeenCalledWith(deepDir, { recursive: true });
    });

    it('should handle both wellness and activities in same session', () => {
      const mockWellness: WellnessData[] = [
        { id: '2025-11-17', athlete_id: 'test-athlete-123', date: '2025-11-17', restingHR: 45 },
      ];
      const mockActivities: ActivityData[] = [
        {
          id: 'act-1',
          athlete_id: 'test-athlete-123',
          type: 'Run',
          name: 'Run',
          start_date_local: '2025-11-17T07:00:00',
        },
      ];

      const mondayDate = '2025-11-17';
      const wellnessPath = saveWellnessData(mockWellness, mondayDate);
      const activitiesPath = saveActivitiesData(mockActivities, mondayDate);

      expect(wellnessPath).toContain('wellness');
      expect(activitiesPath).toContain('activities');
      expect(fs.writeFileSync).toHaveBeenCalledTimes(2);
    });
  });

  describe('date handling edge cases', () => {
    it('should handle year boundaries correctly', () => {
      const result = calculateMondayFromOptions({ date: '2025-01-01' }); // Wednesday, Jan 1

      expect(formatDate(result)).toBe('2024-12-30'); // Monday is in previous year
    });

    it('should handle leap year dates', () => {
      const result = calculateMondayFromOptions({ date: '2024-02-29' }); // Thursday, leap day

      expect(formatDate(result)).toBe('2024-02-26'); // Monday
    });

    it('should handle dates at end of month', () => {
      const result = calculateMondayFromOptions({ date: '2025-03-31' }); // Monday

      expect(formatDate(result)).toBe('2025-03-31'); // Same day
    });
  });
});

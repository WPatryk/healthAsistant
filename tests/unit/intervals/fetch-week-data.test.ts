/**
 * Unit tests for fetch-week-data.ts
 *
 * Run with: npm test
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  calculateMondayFromOptions,
  rateLimitDelay,
  fetchSingleWeek,
  fetchDateRange,
} from '../../../src/intervals/fetch-week-data.js';
import {
  saveWellnessData,
  saveActivitiesData,
  saveEventsData,
  hasWeekData,
} from '../../../src/repositories/weekly-storage.js';
import { formatDate } from '../../../src/utils/date-helpers.js';
import type { WellnessData, ActivityData, EventData } from '../../../src/types/intervals-types.js';
import { IntervalsApiError } from '../../../src/clients/api-error.js';
import { IntervalsApiClient } from '../../../src/clients/intervals-client.js';
import * as fs from 'fs';
import { join } from 'path';

// Mock fs module
vi.mock('fs', () => ({
  readFileSync: vi.fn(),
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

      expect(savedContent).toContain('\n');
      expect(savedContent).toContain('  ');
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

  describe('saveEventsData', () => {
    const mockEvents: EventData[] = [
      {
        id: 123,
        athlete_id: 'test-athlete-123',
        start_date_local: '2025-11-17',
        category: 'WORKOUT',
        name: 'Morning Run',
      },
      {
        id: 124,
        athlete_id: 'test-athlete-123',
        start_date_local: '2025-11-18',
        category: 'WORKOUT',
        name: 'Bike Ride',
      },
    ];

    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2025-11-20T10:00:00Z'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should save events data to default directory', () => {
      const mondayDate = '2025-11-17';
      const filePath = saveEventsData(mockEvents, mondayDate);

      expect(filePath).toBe(join('data', 'training', 'analysis', '2025-11-17_events.json'));
      expect(fs.mkdirSync).toHaveBeenCalledWith(join('data', 'training', 'analysis'), {
        recursive: true,
      });
      expect(fs.writeFileSync).toHaveBeenCalledWith(
        join('data', 'training', 'analysis', '2025-11-17_events.json'),
        expect.stringContaining('"week_start": "2025-11-17"'),
        'utf-8'
      );
    });

    it('should save events data to custom directory', () => {
      const mondayDate = '2025-11-17';
      const customDir = join('custom', 'events', 'dir');
      const filePath = saveEventsData(mockEvents, mondayDate, customDir);

      expect(filePath).toBe(join('custom', 'events', 'dir', '2025-11-17_events.json'));
    });

    it('should include metadata in saved file', () => {
      const mondayDate = '2025-11-17';
      saveEventsData(mockEvents, mondayDate);

      const writeCall = (fs.writeFileSync as ReturnType<typeof vi.fn>).mock.calls[0];
      const savedData = JSON.parse(writeCall[1] as string) as Record<string, unknown>;

      expect(savedData).toMatchObject({
        fetched_at: '2025-11-20T10:00:00.000Z',
        week_start: '2025-11-17',
        count: 2,
        events: mockEvents,
      });
    });

    it('should handle empty events array', () => {
      const mondayDate = '2025-11-17';
      saveEventsData([], mondayDate);

      const writeCall = (fs.writeFileSync as ReturnType<typeof vi.fn>).mock.calls[0];
      const savedData = JSON.parse(writeCall[1] as string) as { count: number; events: unknown[] };

      expect(savedData.count).toBe(0);
      expect(savedData.events).toEqual([]);
    });
  });

  describe('hasWeekData', () => {
    it('returns true when all files exist', () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);

      const result = hasWeekData('2025-11-17');

      expect(result).toBe(true);
      expect(fs.existsSync).toHaveBeenCalledTimes(3);
    });

    it('returns false when wellness file is missing', () => {
      vi.mocked(fs.existsSync)
        .mockReturnValueOnce(false) // wellness
        .mockReturnValueOnce(true) // activities
        .mockReturnValueOnce(true); // events

      const result = hasWeekData('2025-11-17');

      expect(result).toBe(false);
    });

    it('returns false when activities file is missing', () => {
      vi.mocked(fs.existsSync)
        .mockReturnValueOnce(true) // wellness
        .mockReturnValueOnce(false) // activities
        .mockReturnValueOnce(true); // events

      const result = hasWeekData('2025-11-17');

      expect(result).toBe(false);
    });

    it('returns false when events file is missing', () => {
      vi.mocked(fs.existsSync)
        .mockReturnValueOnce(true) // wellness
        .mockReturnValueOnce(true) // activities
        .mockReturnValueOnce(false); // events

      const result = hasWeekData('2025-11-17');

      expect(result).toBe(false);
    });

    it('uses custom directory when provided', () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      const customDir = 'custom/data';

      hasWeekData('2025-11-17', customDir);

      // All 3 files should use the custom directory
      expect(fs.existsSync).toHaveBeenCalledWith(join(customDir, '2025-11-17_wellness.json'));
      expect(fs.existsSync).toHaveBeenCalledWith(join(customDir, '2025-11-17_activities.json'));
      expect(fs.existsSync).toHaveBeenCalledWith(join(customDir, '2025-11-17_events.json'));
    });
  });

  describe('retry budget through the real client and fetch caller', () => {
    const expectedMaxAttempts = 3;
    const rateLimitTotalWaitMs = 120_000;
    const serverTotalWaitMs = 6_000;
    const recoveryRateLimitWaitMs = 60_000;
    const recoveryServerWaitMs = 2_000;
    const scenarios = [
      {
        name: 'exhausted rate limit',
        status: 429,
        attempts: expectedMaxAttempts,
        waitMs: rateLimitTotalWaitMs,
      },
      {
        name: 'exhausted server error',
        status: 500,
        attempts: expectedMaxAttempts,
        waitMs: serverTotalWaitMs,
      },
      {
        name: 'exhausted network failure',
        status: 0,
        attempts: expectedMaxAttempts,
        waitMs: serverTotalWaitMs,
      },
      { name: 'unauthorized', status: 401, attempts: 1, waitMs: 0 },
      { name: 'forbidden', status: 403, attempts: 1, waitMs: 0 },
      { name: 'missing resource', status: 404, attempts: 1, waitMs: 0 },
      { name: 'recoverable rate limit', status: 429, attempts: 2, waitMs: recoveryRateLimitWaitMs },
      { name: 'recoverable server error', status: 500, attempts: 2, waitMs: recoveryServerWaitMs },
    ];

    beforeEach(() => {
      vi.useFakeTimers();
      vi.mocked(fs.existsSync).mockReturnValue(false);
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    });

    describe.each(['wellness', 'events'])('%s endpoint', (endpoint) => {
      it.each(scenarios)('$name keeps one budget and the final error details', async (scenario) => {
        const counts = { wellness: 0, activities: 0, events: 0 };
        const networkError = new TypeError('fixture connection reset', {
          cause: new Error('fixture socket closed'),
        });
        const mockFetch = vi.fn<(url: string) => Promise<Response>>().mockImplementation((url) => {
          const operation = new URL(url).pathname.split('/').pop();
          if (operation !== 'wellness' && operation !== 'activities' && operation !== 'events') {
            throw new Error('Unexpected endpoint: ' + url);
          }
          counts[operation]++;
          if (operation !== endpoint || (scenario.attempts === 2 && counts[operation] === 2)) {
            return Promise.resolve(new Response('[]', { status: 200 }));
          }
          if (scenario.status === 0) return Promise.reject(networkError);
          return Promise.resolve(
            new Response('fixture failure attempt ' + counts[operation], {
              status: scenario.status,
              statusText: 'Fixture remote failure',
            })
          );
        });
        vi.stubGlobal('fetch', mockFetch);
        const client = new IntervalsApiClient({
          api_key: 'dummy-key',
          athlete_id: 'dummy-athlete',
          base_url: 'http://localhost',
        });
        const startedMs = Date.now();
        const handled = fetchSingleWeek(client, '2025-01-06', {}).then(
          (result) => ({ result, error: undefined }),
          (error: unknown) => ({ result: undefined, error })
        );
        await vi.runAllTimersAsync();
        const outcome = await handled;

        expect(counts).toEqual({
          wellness: endpoint === 'wellness' ? scenario.attempts : 1,
          activities: 1,
          events: endpoint === 'events' ? scenario.attempts : scenario.attempts === 2 ? 1 : 0,
        });
        expect(Date.now() - startedMs).toBe(scenario.waitMs);
        if (scenario.attempts === 2) {
          expect(outcome.result).toEqual({ wellness: 0, activities: 0, events: 0 });
          expect(fs.writeFileSync).toHaveBeenCalledTimes(3);
        } else {
          expect(fs.writeFileSync).not.toHaveBeenCalled();
          if (scenario.status === 0) {
            expect(outcome.error).toBe(networkError);
            expect(outcome.error).toMatchObject({ cause: { message: 'fixture socket closed' } });
          } else {
            expect(outcome.error).toBeInstanceOf(IntervalsApiError);
            expect(outcome.error).toMatchObject({
              status: scenario.status,
              message: 'API request failed: Fixture remote failure',
              context: {
                endpoint: '/athlete/dummy-athlete/' + endpoint,
                errorText:
                  scenario.attempts === expectedMaxAttempts
                    ? 'fixture failure attempt 3'
                    : 'fixture failure attempt 1',
              },
              response: { status: scenario.status },
            });
          }
        }
      });
    });
  });

  describe('rateLimitDelay', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('delays for default 500ms', async () => {
      const promise = rateLimitDelay();

      await vi.advanceTimersByTimeAsync(500);

      await expect(promise).resolves.toBeUndefined();
    });

    it('delays for custom duration', async () => {
      const promise = rateLimitDelay(2000);

      await vi.advanceTimersByTimeAsync(2000);

      await expect(promise).resolves.toBeUndefined();
    });

    it('does not resolve before delay completes', async () => {
      let resolved = false;
      const promise = rateLimitDelay(1000).then(() => {
        resolved = true;
      });

      await vi.advanceTimersByTimeAsync(500);
      expect(resolved).toBe(false);

      await vi.advanceTimersByTimeAsync(500);
      await promise;
      expect(resolved).toBe(true);
    });
  });

  describe('fetchSingleWeek', () => {
    let mockClient: IntervalsApiClient;

    beforeEach(() => {
      mockClient = {
        getWeekData: vi.fn(),
        getEvents: vi.fn(),
      } as unknown as IntervalsApiClient;

      (fs.existsSync as ReturnType<typeof vi.fn>).mockReturnValue(false);
    });

    it('fetches and saves week data successfully', async () => {
      const wellnessData: WellnessData[] = [
        { id: 1, icu_athlete_id: 'test', date: '2025-01-06', hrv_rmssd: 65 } as WellnessData,
      ];
      const activitiesData: ActivityData[] = [
        { id: 101, start_date_local: '2025-01-06' } as ActivityData,
      ];
      const eventsData: EventData[] = [{ id: 201, start_date_local: '2025-01-06' } as EventData];

      (mockClient.getWeekData as ReturnType<typeof vi.fn>).mockResolvedValue({
        wellness: wellnessData,
        activities: activitiesData,
      });
      (mockClient.getEvents as ReturnType<typeof vi.fn>).mockResolvedValue(eventsData);

      const result = await fetchSingleWeek(mockClient, '2025-01-06', {});

      expect(result).toEqual({ wellness: 1, activities: 1, events: 1 });
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getWeekData).toHaveBeenCalledWith('2025-01-06');
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getEvents).toHaveBeenCalled();
      expect(fs.writeFileSync).toHaveBeenCalledTimes(3); // wellness, activities, events
    });

    it('skips fetching when data already exists and skipExisting is true', async () => {
      (fs.existsSync as ReturnType<typeof vi.fn>).mockReturnValue(true);

      const result = await fetchSingleWeek(
        mockClient,
        '2025-01-06',
        {},
        { shouldSkipExisting: true }
      );

      expect(result).toBeNull();
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getWeekData).not.toHaveBeenCalled();
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getEvents).not.toHaveBeenCalled();
    });

    it('fetches data when force option is true even if files exist', async () => {
      (fs.existsSync as ReturnType<typeof vi.fn>).mockReturnValue(true);

      const wellnessData: WellnessData[] = [
        { id: 1, icu_athlete_id: 'test', date: '2025-01-06', hrv_rmssd: 65 } as WellnessData,
      ];
      const activitiesData: ActivityData[] = [];
      const eventsData: EventData[] = [];

      (mockClient.getWeekData as ReturnType<typeof vi.fn>).mockResolvedValue({
        wellness: wellnessData,
        activities: activitiesData,
      });
      (mockClient.getEvents as ReturnType<typeof vi.fn>).mockResolvedValue(eventsData);

      const result = await fetchSingleWeek(
        mockClient,
        '2025-01-06',
        { force: true },
        { shouldSkipExisting: true }
      );

      expect(result).toEqual({ wellness: 1, activities: 0, events: 0 });
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getWeekData).toHaveBeenCalled();
    });

    it('does not skip when skipExisting is false', async () => {
      (fs.existsSync as ReturnType<typeof vi.fn>).mockReturnValue(true);

      const wellnessData: WellnessData[] = [];
      const activitiesData: ActivityData[] = [];
      const eventsData: EventData[] = [];

      (mockClient.getWeekData as ReturnType<typeof vi.fn>).mockResolvedValue({
        wellness: wellnessData,
        activities: activitiesData,
      });
      (mockClient.getEvents as ReturnType<typeof vi.fn>).mockResolvedValue(eventsData);

      const result = await fetchSingleWeek(
        mockClient,
        '2025-01-06',
        {},
        { shouldSkipExisting: false }
      );

      expect(result).toEqual({ wellness: 0, activities: 0, events: 0 });
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getWeekData).toHaveBeenCalled();
    });

    it('uses custom output directory when provided', async () => {
      const wellnessData: WellnessData[] = [];
      const activitiesData: ActivityData[] = [];
      const eventsData: EventData[] = [];

      (mockClient.getWeekData as ReturnType<typeof vi.fn>).mockResolvedValue({
        wellness: wellnessData,
        activities: activitiesData,
      });
      (mockClient.getEvents as ReturnType<typeof vi.fn>).mockResolvedValue(eventsData);

      await fetchSingleWeek(mockClient, '2025-01-06', { output: 'custom/dir' });

      // Check that mkdirSync was called with custom directory (path separators may vary by OS)
      expect(fs.mkdirSync).toHaveBeenCalled();
      const firstCall = (fs.mkdirSync as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(firstCall[0]).toMatch(/custom[/\\\\]dir/);
      expect(firstCall[1]).toEqual({ recursive: true });
    });

    it('returns correct counts for multiple records', async () => {
      const wellnessData: WellnessData[] = [
        { id: 1, icu_athlete_id: 'test', date: '2025-01-06' } as WellnessData,
        { id: 2, icu_athlete_id: 'test', date: '2025-01-07' } as WellnessData,
      ];
      const activitiesData: ActivityData[] = [
        { id: 101, start_date_local: '2025-01-06' } as ActivityData,
        { id: 102, start_date_local: '2025-01-07' } as ActivityData,
        { id: 103, start_date_local: '2025-01-08' } as ActivityData,
      ];
      const eventsData: EventData[] = [{ id: 201, start_date_local: '2025-01-06' } as EventData];

      (mockClient.getWeekData as ReturnType<typeof vi.fn>).mockResolvedValue({
        wellness: wellnessData,
        activities: activitiesData,
      });
      (mockClient.getEvents as ReturnType<typeof vi.fn>).mockResolvedValue(eventsData);

      const result = await fetchSingleWeek(mockClient, '2025-01-06', {});

      expect(result).toEqual({ wellness: 2, activities: 3, events: 1 });
    });
  });

  describe('fetchDateRange', () => {
    let mockClient: IntervalsApiClient;
    let consoleSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      mockClient = {
        getWeekData: vi.fn(),
        getEvents: vi.fn(),
      } as unknown as IntervalsApiClient;

      (fs.existsSync as ReturnType<typeof vi.fn>).mockReturnValue(false);

      // Spy on console methods to suppress output during tests
      consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    });

    afterEach(() => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      consoleSpy.mockRestore();
    });

    it('fetches data for a single week range', async () => {
      const wellnessData: WellnessData[] = [{ id: 1 } as WellnessData];
      const activitiesData: ActivityData[] = [{ id: 101 } as ActivityData];
      const eventsData: EventData[] = [{ id: 201 } as EventData];

      (mockClient.getWeekData as ReturnType<typeof vi.fn>).mockResolvedValue({
        wellness: wellnessData,
        activities: activitiesData,
      });
      (mockClient.getEvents as ReturnType<typeof vi.fn>).mockResolvedValue(eventsData);

      const fromDate = new Date('2025-01-06'); // Monday
      const toDate = new Date('2025-01-12'); // Sunday

      await fetchDateRange(mockClient, fromDate, toDate, {});

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getWeekData).toHaveBeenCalledTimes(1);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getEvents).toHaveBeenCalledTimes(1);
    });

    it('fetches data for multiple weeks', async () => {
      const wellnessData: WellnessData[] = [];
      const activitiesData: ActivityData[] = [];
      const eventsData: EventData[] = [];

      (mockClient.getWeekData as ReturnType<typeof vi.fn>).mockResolvedValue({
        wellness: wellnessData,
        activities: activitiesData,
      });
      (mockClient.getEvents as ReturnType<typeof vi.fn>).mockResolvedValue(eventsData);

      const fromDate = new Date('2025-01-06'); // Monday week 1
      const toDate = new Date('2025-01-19'); // Sunday week 2

      await fetchDateRange(mockClient, fromDate, toDate, {});

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getWeekData).toHaveBeenCalledTimes(2);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getEvents).toHaveBeenCalledTimes(2);
    });

    it('calculates correct Monday for non-Monday start dates', async () => {
      const wellnessData: WellnessData[] = [];
      const activitiesData: ActivityData[] = [];
      const eventsData: EventData[] = [];

      (mockClient.getWeekData as ReturnType<typeof vi.fn>).mockResolvedValue({
        wellness: wellnessData,
        activities: activitiesData,
      });
      (mockClient.getEvents as ReturnType<typeof vi.fn>).mockResolvedValue(eventsData);

      const fromDate = new Date('2025-01-08'); // Wednesday
      const toDate = new Date('2025-01-10'); // Friday (same week)

      await fetchDateRange(mockClient, fromDate, toDate, {});

      // Should fetch only one week (2025-01-06 Monday)
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getWeekData).toHaveBeenCalledTimes(1);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getWeekData).toHaveBeenCalledWith('2025-01-06');
    });

    it('continues fetching after error in one week', async () => {
      const wellnessData: WellnessData[] = [];
      const activitiesData: ActivityData[] = [];
      const eventsData: EventData[] = [];

      // Mock first week to fail once (client owns retries), second week to succeed
      (mockClient.getWeekData as ReturnType<typeof vi.fn>)
        .mockRejectedValueOnce(new Error('API error'))
        .mockResolvedValue({
          wellness: wellnessData,
          activities: activitiesData,
        });
      (mockClient.getEvents as ReturnType<typeof vi.fn>).mockResolvedValue(eventsData);

      const fromDate = new Date('2025-01-06');
      const toDate = new Date('2025-01-19'); // 2 weeks

      await expect(fetchDateRange(mockClient, fromDate, toDate, {})).rejects.toThrow(
        'Failed to fetch weeks: 2025-01-06'
      );

      // Caller makes exactly 1 attempt for week 1 (fails), then 1 attempt for week 2 (succeeds) = 2 total
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getWeekData).toHaveBeenCalledTimes(2);
    });

    it('handles IntervalsApiError gracefully', async () => {
      const apiError = new IntervalsApiError('Internal Server Error', 500);

      (mockClient.getWeekData as ReturnType<typeof vi.fn>).mockRejectedValue(apiError);

      const fromDate = new Date('2025-01-06');
      const toDate = new Date('2025-01-06');

      await expect(fetchDateRange(mockClient, fromDate, toDate, {})).rejects.toThrow(
        'Failed to fetch weeks: 2025-01-06'
      );

      expect(console.error).toHaveBeenCalled();
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getWeekData).toHaveBeenCalledTimes(1);
    });

    it('skips weeks where data already exists', async () => {
      (fs.existsSync as ReturnType<typeof vi.fn>).mockReturnValue(true);

      const fromDate = new Date('2025-01-06');
      const toDate = new Date('2025-01-12');

      await fetchDateRange(mockClient, fromDate, toDate, {});

      // Should skip because files exist
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getWeekData).not.toHaveBeenCalled();
    });

    it('respects force option to refetch existing data', async () => {
      (fs.existsSync as ReturnType<typeof vi.fn>).mockReturnValue(true);

      const wellnessData: WellnessData[] = [];
      const activitiesData: ActivityData[] = [];
      const eventsData: EventData[] = [];

      (mockClient.getWeekData as ReturnType<typeof vi.fn>).mockResolvedValue({
        wellness: wellnessData,
        activities: activitiesData,
      });
      (mockClient.getEvents as ReturnType<typeof vi.fn>).mockResolvedValue(eventsData);

      const fromDate = new Date('2025-01-06');
      const toDate = new Date('2025-01-12');

      await fetchDateRange(mockClient, fromDate, toDate, { force: true });

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockClient.getWeekData).toHaveBeenCalled();
    });
  });
});

/**
 * Unit tests for intervals-client.ts with API mocking
 *
 * Run with: npm test
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  IntervalsApiClient,
  createClientFromConfig,
} from '../../../src/clients/intervals-client.js';
import { IntervalsApiError, ValidationError } from '../../../src/clients/api-error.js';
import type {
  IntervalsConfig,
  WellnessData,
  ActivityData,
  EventData,
  AthleteData,
} from '../../../src/types/intervals-types.js';

describe('IntervalsApiClient', () => {
  let client: IntervalsApiClient;
  let mockFetch: ReturnType<typeof vi.fn>;
  const config: IntervalsConfig = {
    api_key: 'test-api-key',
    athlete_id: 'test-athlete-id',
    base_url: 'https://intervals.icu/api/v1',
  };

  beforeEach(() => {
    // Mock fetch globally
    mockFetch = vi.fn();
    vi.stubGlobal('fetch', mockFetch);

    // Mock console methods to reduce noise
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    client = new IntervalsApiClient(config);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with config', () => {
      expect(client).toBeInstanceOf(IntervalsApiClient);
      expect(client.getAthleteId()).toBe('test-athlete-id');
    });

    it('should create proper Basic Auth header', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ id: 'test-athlete-id', name: 'Test Athlete' }),
      });

      await client.getAthlete();

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        expect.objectContaining({
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          headers: expect.objectContaining({
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            Authorization: expect.stringMatching(/^Basic /),
          }),
        })
      );
    });
  });

  describe('getAthleteId', () => {
    it('should return athlete ID from config', () => {
      expect(client.getAthleteId()).toBe('test-athlete-id');
    });
  });

  describe('getWellness', () => {
    it('should fetch wellness data for date range', async () => {
      const mockWellness: WellnessData[] = [
        {
          id: '2025-11-20',
          athlete_id: 'test-athlete-123',
          date: '2025-11-20',
          restingHR: 45,
          hrv: 65,
          weight: 70.5,
          sleepSecs: 28800,
          avgSleepingHR: 42,
        },
        {
          id: '2025-11-21',
          athlete_id: 'test-athlete-123',
          date: '2025-11-21',
          restingHR: 46,
          hrv: 63,
          weight: 70.3,
          sleepSecs: 27000,
          avgSleepingHR: 43,
        },
      ];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockWellness),
      });

      const result = await client.getWellness('2025-11-20', '2025-11-21');

      expect(result).toEqual(mockWellness);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://intervals.icu/api/v1/athlete/test-athlete-id/wellness?oldest=2025-11-20&newest=2025-11-21',
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        expect.objectContaining({
          method: 'GET',
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            Accept: 'application/json',
          }),
        })
      );
    });

    it('should throw IntervalsApiError on API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        text: () => Promise.resolve('Invalid API key'),
      });

      await expect(client.getWellness('2025-11-20', '2025-11-21')).rejects.toThrow(
        IntervalsApiError
      );
    });

    it('preserves the network failure after exhausting retries', async () => {
      vi.useFakeTimers();
      try {
        mockFetch.mockRejectedValue(new Error('Network error'));
        const promise = client.getWellness('2025-11-20', '2025-11-21');
        const handled = promise.catch((err: unknown) => err);
        await vi.runAllTimersAsync();
        const err = await handled;
        expect((err as Error).message).toBe('Network error');
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('getWellnessForDate', () => {
    it('should fetch wellness data for specific date', async () => {
      const mockWellness: WellnessData = {
        id: '2025-11-20',
        athlete_id: 'test-athlete-123',
        date: '2025-11-20',
        restingHR: 45,
        hrv: 65,
        weight: 70.5,
        sleepSecs: 28800,
        avgSleepingHR: 42,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockWellness),
      });

      const result = await client.getWellnessForDate('2025-11-20');

      expect(result).toEqual(mockWellness);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://intervals.icu/api/v1/athlete/test-athlete-id/wellness/2025-11-20',
        expect.any(Object)
      );
    });

    it('should return null for 404 (no data)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        text: () => Promise.resolve('No wellness data'),
      });

      const result = await client.getWellnessForDate('2025-11-20');

      expect(result).toBeNull();
    });

    it('should throw IntervalsApiError for non-404 errors', async () => {
      vi.useFakeTimers();
      try {
        mockFetch.mockResolvedValue({
          ok: false,
          status: 500,
          statusText: 'Internal Server Error',
          text: () => Promise.resolve('Server error'),
        });
        const promise = client.getWellnessForDate('2025-11-20');
        const handled = promise.catch((err: unknown) => err);
        await vi.runAllTimersAsync();
        const err = await handled;
        expect(err).toBeInstanceOf(IntervalsApiError);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('updateWellness', () => {
    it('should update wellness data with PUT request', async () => {
      const updateData: Partial<WellnessData> = {
        restingHR: 46,
        hrv: 64,
      };

      const mockResponse: WellnessData = {
        id: '2025-11-20',
        athlete_id: 'test-athlete-123',
        date: '2025-11-20',
        restingHR: 46,
        hrv: 64,
        weight: 70.5,
        sleepSecs: 28800,
        avgSleepingHR: 42,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await client.updateWellness('2025-11-20', updateData);

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://intervals.icu/api/v1/athlete/test-athlete-id/wellness/2025-11-20',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify(updateData),
        })
      );
    });

    it('should throw IntervalsApiError on update failure', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        statusText: 'Forbidden',
        text: () => Promise.resolve('No permission'),
      });

      await expect(client.updateWellness('2025-11-20', { restingHR: 46 })).rejects.toThrow(
        IntervalsApiError
      );
    });
  });

  describe('getActivities', () => {
    it('should fetch activities for date range', async () => {
      const mockActivities: ActivityData[] = [
        {
          id: 'activity-1',
          athlete_id: 'test-athlete-123',
          type: 'Run',
          name: 'Morning Run',
          start_date_local: '2025-11-20T07:00:00',
          distance: 10000,
          moving_time: 3600,
          icu_training_load: 85,
        },
        {
          id: 'activity-2',
          athlete_id: 'test-athlete-123',
          type: 'Bike',
          name: 'Bike Ride',
          start_date_local: '2025-11-21T08:00:00',
          distance: 50000,
          moving_time: 7200,
          icu_training_load: 120,
        },
      ];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockActivities),
      });

      const result = await client.getActivities('2025-11-20', '2025-11-21');

      expect(result).toEqual(mockActivities);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://intervals.icu/api/v1/athlete/test-athlete-id/activities?oldest=2025-11-20&newest=2025-11-21',
        expect.any(Object)
      );
    });
  });

  describe('getActivity', () => {
    it('should fetch single activity by ID', async () => {
      const mockActivity: ActivityData = {
        id: 'activity-1',
        athlete_id: 'test-athlete-123',
        type: 'Run',
        name: 'Morning Run',
        start_date_local: '2025-11-20T07:00:00',
        distance: 10000,
        moving_time: 3600,
        icu_training_load: 85,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockActivity),
      });

      const result = await client.getActivity('activity-1');

      expect(result).toEqual(mockActivity);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://intervals.icu/api/v1/athlete/test-athlete-id/activities/activity-1',
        expect.any(Object)
      );
    });
  });

  describe('getActivityStreams', () => {
    it('should fetch activity with streams parameter', async () => {
      const mockActivity: ActivityData = {
        id: 'activity-1',
        athlete_id: 'test-athlete-123',
        type: 'Run',
        name: 'Morning Run',
        start_date_local: '2025-11-20T07:00:00',
        distance: 10000,
        moving_time: 3600,
        icu_training_load: 85,
        stream_types: ['watts', 'heartrate', 'cadence'],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockActivity),
      });

      const result = await client.getActivityStreams('activity-1');

      expect(result).toEqual(mockActivity);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://intervals.icu/api/v1/athlete/test-athlete-id/activities/activity-1?streams=true',
        expect.any(Object)
      );
    });
  });

  describe('getEvents', () => {
    it('should fetch planned events for date range', async () => {
      const mockEvents: EventData[] = [
        {
          id: 'event-1',
          athlete_id: 'test-athlete-123',
          start_date_local: '2025-11-20',
          category: 'WORKOUT',
          name: 'Interval Training',
          description: '5x1000m intervals',
        },
        {
          id: 'event-2',
          athlete_id: 'test-athlete-123',
          start_date_local: '2025-11-22',
          category: 'WORKOUT',
          name: 'Long Run',
          description: '20km easy pace',
        },
      ];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockEvents),
      });

      const result = await client.getEvents('2025-11-20', '2025-11-22');

      expect(result).toEqual(mockEvents);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://intervals.icu/api/v1/athlete/test-athlete-id/events?oldest=2025-11-20&newest=2025-11-22',
        expect.any(Object)
      );
    });
  });

  describe('getWeekData', () => {
    it('should fetch wellness and activities in parallel', async () => {
      const mockWellness: WellnessData[] = [
        { id: '2025-11-18', athlete_id: 'test-athlete-123', date: '2025-11-18', restingHR: 45 },
        { id: '2025-11-19', athlete_id: 'test-athlete-123', date: '2025-11-19', restingHR: 46 },
      ];

      const mockActivities: ActivityData[] = [
        {
          id: 'activity-1',
          athlete_id: 'test-athlete-123',
          type: 'Run',
          name: 'Run',
          start_date_local: '2025-11-18T07:00:00',
        },
      ];

      // Mock both parallel requests
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(mockWellness),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(mockActivities),
        });

      const result = await client.getWeekData('2025-11-18');

      expect(result.wellness).toEqual(mockWellness);
      expect(result.activities).toEqual(mockActivities);
      expect(mockFetch).toHaveBeenCalledTimes(2);

      // Verify wellness call
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/wellness?oldest=2025-11-18&newest=2025-11-24'),
        expect.any(Object)
      );

      // Verify activities call
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/activities?oldest=2025-11-18&newest=2025-11-24'),
        expect.any(Object)
      );
    });

    it('should handle errors in parallel requests', async () => {
      vi.useFakeTimers();
      try {
        mockFetch.mockRejectedValue(new Error('Network error'));
        const promise = client.getWeekData('2025-11-18');
        const handled = promise.catch((err: unknown) => err);
        await vi.runAllTimersAsync();
        const err = await handled;
        expect((err as Error).message).toBe('Network error');
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('getAthlete', () => {
    it('should fetch athlete information', async () => {
      const mockAthlete: AthleteData = {
        id: 'test-athlete-id',
        name: 'Test Athlete',
        created: '2025-01-01T00:00:00Z',
        ctl: 85.5,
        atl: 65.2,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockAthlete),
      });

      const result = await client.getAthlete();

      expect(result).toEqual(mockAthlete);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://intervals.icu/api/v1/athlete/test-athlete-id',
        expect.any(Object)
      );
    });

    it('should throw IntervalsApiError on API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        text: () => Promise.resolve('Invalid credentials'),
      });

      await expect(client.getAthlete()).rejects.toThrow(IntervalsApiError);
    });
  });

  describe('testConnection', () => {
    it('should return true on successful connection', async () => {
      const mockAthlete: AthleteData = {
        id: 'test-athlete-id',
        name: 'Test Athlete',
        created: '2025-01-01T00:00:00Z',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockAthlete),
      });

      const result = await client.testConnection();

      expect(result).toBe(true);
    });

    it('should throw error on failed connection', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        text: () => Promise.resolve('Invalid API key'),
      });

      await expect(client.testConnection()).rejects.toThrow(IntervalsApiError);
    });

    it('should throw error on network failure', async () => {
      vi.useFakeTimers();
      try {
        mockFetch.mockRejectedValue(new Error('Network timeout'));
        const promise = client.testConnection();
        const handled = promise.catch((err: unknown) => err);
        await vi.runAllTimersAsync();
        const err = await handled;
        expect((err as Error).message).toBe('Network timeout');
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('error handling', () => {
    it('should preserve IntervalsApiError instances', async () => {
      // Use 401 instead of 429 to avoid long retry waits
      // Auth errors don't retry, so test runs quickly
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        text: () => Promise.resolve('Invalid API key'),
      });

      try {
        await client.getWellness('2025-11-20', '2025-11-21');
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(IntervalsApiError);
        expect((error as IntervalsApiError).status).toBe(401);
        expect((error as IntervalsApiError).isUnauthorized()).toBe(true);
      }
    });

    it('preserves the original transport error type', async () => {
      vi.useFakeTimers();
      try {
        mockFetch.mockRejectedValue(new TypeError('Failed to fetch'));
        const promise = client.getWellness('2025-11-20', '2025-11-21');
        const handled = promise.catch((err: unknown) => err);
        await vi.runAllTimersAsync();
        const error = await handled;
        expect(error).toBeInstanceOf(TypeError);
        expect((error as TypeError).message).toContain('Failed to fetch');
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('bounded retry policy and rate limiting (Ticket 07)', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('preserves the final rate-limit status after three attempts', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        text: () => Promise.resolve('Rate limit exceeded. Try again in 60s.'),
      });

      const promise = client.getAthlete();
      const handled = promise.catch((err: unknown) => err);

      await vi.runAllTimersAsync();

      const error = await handled;
      expect(error).toBeInstanceOf(IntervalsApiError);
      const apiErr = error as IntervalsApiError;
      expect(apiErr.status).toBe(429);
      expect(apiErr.isRateLimited()).toBe(true);
      expect(apiErr.message).toContain('Too Many Requests');
      expect(mockFetch).toHaveBeenCalledTimes(3);
    });

    it('should recover on second attempt after transient 429 rate limit', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: false,
          status: 429,
          statusText: 'Too Many Requests',
          text: () => Promise.resolve('Rate limit exceeded'),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ id: 'test-athlete-id', name: 'Test Athlete' }),
        });

      const promise = client.getAthlete();
      await vi.advanceTimersByTimeAsync(60000);

      const result = await promise;
      expect(result).toEqual({ id: 'test-athlete-id', name: 'Test Athlete' });
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('preserves the final server error after three attempts', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: () => Promise.resolve('Internal server error details'),
      });

      const promise = client.getAthlete();
      const handled = promise.catch((err: unknown) => err);

      await vi.runAllTimersAsync();

      const error = await handled;
      expect(error).toBeInstanceOf(IntervalsApiError);
      const apiErr = error as IntervalsApiError;
      expect(apiErr.status).toBe(500);
      expect(apiErr.isServerError()).toBe(true);
      expect(mockFetch).toHaveBeenCalledTimes(3);
    });

    it('should fail immediately without retrying on 401 unauthorized', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        text: () => Promise.resolve('Bad API key'),
      });

      await expect(client.getAthlete()).rejects.toThrow(IntervalsApiError);
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should fail immediately without retrying on 404 client error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        text: () => Promise.resolve('Athlete not found'),
      });

      await expect(client.getAthlete()).rejects.toThrow(IntervalsApiError);
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('response validation and cache poisoning prevention (Ticket 06)', () => {
    it('should reject malformed activity payload with ValidationError and not cache it', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve([
            {
              id: 'activity-bad',
              type: 'Run',
              start_date_local: '2025-11-20T07:00:00',
              icu_training_load: 'invalid-string-load', // Incompatible type
            },
          ]),
      });

      await expect(client.getActivities('2025-11-20', '2025-11-21')).rejects.toThrow(
        ValidationError
      );
      expect(mockFetch).toHaveBeenCalledTimes(1);

      // Subsequent call with valid data should make a second transport call and succeed
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve([
            {
              id: 'activity-good',
              type: 'Run',
              start_date_local: '2025-11-20T07:00:00',
              icu_training_load: 42,
            },
          ]),
      });

      const validResult = await client.getActivities('2025-11-20', '2025-11-21');
      expect(validResult).toHaveLength(1);
      expect(validResult[0].id).toBe('activity-good');
      expect(validResult[0].icu_training_load).toBe(42);
      expect(mockFetch).toHaveBeenCalledTimes(2);

      // Third call should hit cache and not call transport again
      const cachedResult = await client.getActivities('2025-11-20', '2025-11-21');
      expect(cachedResult).toEqual(validResult);
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should reject malformed wellness payload with ValidationError and not cache it', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve([
            {
              id: '2025-11-20',
              restingHR: 'not-a-number', // Incompatible type
            },
          ]),
      });

      await expect(client.getWellness('2025-11-20', '2025-11-21')).rejects.toThrow(ValidationError);
      expect(mockFetch).toHaveBeenCalledTimes(1);

      // Verify second valid call succeeds and fetches anew
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve([
            {
              id: '2025-11-20',
              restingHR: 48,
            },
          ]),
      });

      const validWellness = await client.getWellness('2025-11-20', '2025-11-21');
      expect(validWellness).toHaveLength(1);
      expect(validWellness[0].restingHR).toBe(48);
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should reject activity payload with missing or incompatible required fields without caching', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve([
            {
              id: 'activity-missing-required',
              // missing required start_date_local and type
            },
          ]),
      });

      await expect(client.getActivities('2025-11-20', '2025-11-21')).rejects.toThrow(
        ValidationError
      );
      expect(mockFetch).toHaveBeenCalledTimes(1);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve([
            {
              id: 'activity-valid-required',
              start_date_local: '2025-11-20T09:00:00',
              type: 'Run',
            },
          ]),
      });

      const valid = await client.getActivities('2025-11-20', '2025-11-21');
      expect(valid).toHaveLength(1);
      expect(valid[0].id).toBe('activity-valid-required');
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should reject wellness payload with missing or incompatible required id field without caching', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve([
            {
              // missing required id (date string)
              restingHR: 50,
            },
          ]),
      });

      await expect(client.getWellness('2025-11-20', '2025-11-21')).rejects.toThrow(ValidationError);
      expect(mockFetch).toHaveBeenCalledTimes(1);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve([
            {
              id: '2025-11-20',
              restingHR: 50,
            },
          ]),
      });

      const valid = await client.getWellness('2025-11-20', '2025-11-21');
      expect(valid).toHaveLength(1);
      expect(valid[0].id).toBe('2025-11-20');
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should reject malformed event payload with ValidationError', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve([
            {
              id: 'evt-bad',
              athlete_id: 'test-athlete-123',
              // missing start_date_local and category
            },
          ]),
      });

      await expect(client.getEvents('2025-11-20', '2025-11-21')).rejects.toThrow(ValidationError);
    });

    it('should preserve valid optional and unmodeled fields through passthrough', async () => {
      const richActivity = {
        id: 'act-rich',
        type: 'Ride',
        start_date_local: '2025-11-20T07:00:00',
        calories: 650,
        average_temp: 18.5,
        trainer: true,
        custom_extra_field: 'retained',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([richActivity]),
      });

      const result = await client.getActivities('2025-11-20', '2025-11-21');
      expect(result).toHaveLength(1);
      expect((result[0] as Record<string, unknown>).custom_extra_field).toBe('retained');
      expect((result[0] as Record<string, unknown>).calories).toBe(650);
      expect((result[0] as Record<string, unknown>).trainer).toBe(true);
    });
  });
});

describe('createClientFromConfig', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create client from valid config file', async () => {
    const mockConfig = {
      api_key: 'test-api-key',
      athlete_id: 'test-athlete',
      base_url: 'https://intervals.icu/api/v1',
    };

    // Mock fs module
    const mockFs = {
      existsSync: vi.fn().mockReturnValue(true),
      readFileSync: vi.fn().mockReturnValue(JSON.stringify(mockConfig)),
    };

    vi.doMock('fs', () => mockFs);

    const client = await createClientFromConfig('/path/to/config.json');

    expect(client).toBeInstanceOf(IntervalsApiClient);
    expect(client.getAthleteId()).toBe('test-athlete');
  });

  it('should throw error if config file does not exist', async () => {
    const mockFs = {
      existsSync: vi.fn().mockReturnValue(false),
      readFileSync: vi.fn(),
    };

    vi.doMock('fs', () => mockFs);

    await expect(createClientFromConfig('/path/to/missing.json')).rejects.toThrow(
      'Config file not found'
    );
  });

  it('should throw error for invalid config (missing fields)', async () => {
    const invalidConfig = {
      api_key: 'test-api-key',
      // Missing athlete_id and base_url
    };

    const mockFs = {
      existsSync: vi.fn().mockReturnValue(true),
      readFileSync: vi.fn().mockReturnValue(JSON.stringify(invalidConfig)),
    };

    vi.doMock('fs', () => mockFs);

    // Zod now validates config and throws validation errors
    await expect(createClientFromConfig('/path/to/invalid.json')).rejects.toThrow();
  });
});

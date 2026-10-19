/**
 * intervals.icu API Client
 *
 * Provides a TypeScript client for interacting with the intervals.icu REST API.
 * Handles authentication, rate limiting, error handling, caching, and data retrieval.
 *
 * API Documentation: https://intervals.icu/api-docs.html
 * Swagger UI: https://intervals.icu/api/v1/docs/swagger-ui/index.html
 */

import { z } from 'zod';
import {
  IntervalsConfig,
  WellnessData,
  ActivityData,
  EventData,
  AthleteData,
  CreateEventRequest,
} from '../types/intervals-types.js';
import {
  IntervalsConfigSchema,
  WellnessDataSchema,
  ActivityDataSchema,
  EventDataSchema,
  AthleteDataSchema,
  CreateEventRequestSchema,
  UpdateEventRequestSchema,
} from '../types/intervals-schemas.js';
import { formatDate, parseDate } from '../utils/date-helpers.js';
import { IntervalsApiError, ValidationError } from './api-error.js';
import { createLogger } from '../utils/logger.js';
import { RETRY, REQUEST, CACHE, TIME } from '../utils/constants.js';

const log = createLogger({ module: 'intervals-client' });

/**
 * Cache entry structure
 */
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

/**
 * intervals.icu API Client with retry logic, caching, and validation
 *
 * @example
 * ```typescript
 * const client = new IntervalsApiClient(config);
 * const wellness = await client.getWellness('2025-11-18', '2025-11-24');
 * const activities = await client.getActivities('2025-11-18', '2025-11-24');
 * ```
 */
export class IntervalsApiClient {
  private config: IntervalsConfig;
  private authHeader: string;
  private cache = new Map<string, CacheEntry<unknown>>();

  constructor(config: IntervalsConfig) {
    // Validate config with Zod
    const validatedConfig = IntervalsConfigSchema.parse(config);
    this.config = validatedConfig;

    // intervals.icu uses Basic Auth with username "API_KEY" and password as the actual API key
    const credentials = Buffer.from(`API_KEY:${config.api_key}`).toString('base64');
    this.authHeader = `Basic ${credentials}`;
  }

  /**
   * Sleep utility for retry delays
   */
  private async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async withDeadline<T>(requestFn: (signal: AbortSignal) => Promise<T>): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort(new DOMException('Request deadline exceeded', 'TimeoutError'));
    }, REQUEST.DEADLINE_MS);

    try {
      return await requestFn(controller.signal);
    } catch (error) {
      if (controller.signal.aborted) {
        // Body reads can replace the timeout reason with a generic AbortError.
        throw new Error(`Request timed out after ${REQUEST.DEADLINE_MS}ms`, {
          cause: controller.signal.reason,
        });
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Generate cache key from endpoint and params
   */
  private getCacheKey(endpoint: string, params?: Record<string, string>): string {
    const paramStr = params ? `?${new URLSearchParams(params).toString()}` : '';
    return `${endpoint}${paramStr}`;
  }

  /**
   * Get data from cache if available and not expired
   */
  private getFromCache<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) {
      return null;
    }

    const isExpired = Date.now() - entry.timestamp > entry.ttl;
    if (isExpired) {
      this.cache.delete(key);
      return null;
    }

    log.debug(`Cache hit for ${key}`);
    return entry.data as T;
  }

  /**
   * Set data in cache
   */
  private setInCache<T>(key: string, data: T, ttl = CACHE.DEFAULT_TTL_MS): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
    });
  }

  /**
   * Clear all cache entries
   */
  public clearCache(): void {
    this.cache.clear();
    log.debug('Cache cleared');
  }

  /**
   * Execute request with retry logic
   */
  private async requestWithRetry<T>(
    requestFn: () => Promise<T>,
    context?: Record<string, unknown>
  ): Promise<T> {
    let lastError: Error | undefined;

    for (let attempt = 1; attempt <= RETRY.MAX_ATTEMPTS; attempt++) {
      try {
        return await requestFn();
      } catch (error) {
        if (error instanceof IntervalsApiError) {
          // Don't retry on auth errors
          if (error.isUnauthorized() || error.isForbidden()) {
            log.error('Authentication error, not retrying', error.toJSON());
            throw error;
          }

          // Special handling for rate limiting
          if (error.isRateLimited()) {
            lastError = error;
            if (attempt < RETRY.MAX_ATTEMPTS) {
              log.warn(
                `Rate limited, waiting ${RETRY.RATE_LIMIT_WAIT_MS}ms before retry ${attempt}/${RETRY.MAX_ATTEMPTS}`
              );
              await this.sleep(RETRY.RATE_LIMIT_WAIT_MS);
              continue;
            }
            throw error;
          }

          // Don't retry on client errors (except rate limiting)
          if (error.isClientError() && !error.isRateLimited()) {
            throw error;
          }

          // Retry on server errors
          if (error.isServerError()) {
            lastError = error;
            if (attempt < RETRY.MAX_ATTEMPTS) {
              const delay = RETRY.DELAY_MS * attempt; // Exponential backoff
              log.warn(
                `Server error, retrying in ${delay}ms (attempt ${attempt}/${RETRY.MAX_ATTEMPTS})`,
                { context, error: error.toJSON() }
              );
              await this.sleep(delay);
              continue;
            }
            throw error;
          }

          throw error;
        }

        // Network or unexpected errors
        lastError = error as Error;
        if (attempt < RETRY.MAX_ATTEMPTS) {
          const delay = RETRY.DELAY_MS * attempt;
          log.warn(
            `Request failed, retrying in ${delay}ms (attempt ${attempt}/${RETRY.MAX_ATTEMPTS})`,
            {
              error: lastError.message,
              context,
            }
          );
          await this.sleep(delay);
          continue;
        }
        throw error;
      }
    }

    throw lastError || new Error(`Request failed after ${RETRY.MAX_ATTEMPTS} attempts`);
  }

  /**
   * Make a GET request to the intervals.icu API with retry, caching, and optional validation
   */
  private async get<T>(
    endpoint: string,
    params?: Record<string, string>,
    options: {
      useCache?: boolean;
      cacheTtl?: number;
      schema?: z.ZodType<T, z.ZodTypeDef, unknown>;
    } = {}
  ): Promise<T> {
    const { useCache = true, cacheTtl = CACHE.DEFAULT_TTL_MS, schema } = options;

    // Check cache first
    if (useCache) {
      const cacheKey = this.getCacheKey(endpoint, params);
      const cached = this.getFromCache<T>(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const context = { endpoint, params };

    const rawData = await this.requestWithRetry(
      () =>
        this.withDeadline(async (signal) => {
          const url = new URL(`${this.config.base_url}${endpoint}`);

          // Add query parameters
          if (params) {
            Object.entries(params).forEach(([key, value]) => {
              url.searchParams.append(key, value);
            });
          }

          log.debug(`GET ${url.toString()}`);

          const response = await fetch(url.toString(), {
            method: 'GET',
            signal,
            headers: {
              Authorization: this.authHeader,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
          });

          if (!response.ok) {
            const errorText = await response.text();
            throw new IntervalsApiError(
              `API request failed: ${response.statusText}`,
              response.status,
              response,
              undefined,
              { ...context, errorText }
            );
          }

          return await response.json();
        }),
      context
    );

    // Validate with Zod if schema provided before caching or returning
    let data: T;
    if (schema) {
      try {
        data = schema.parse(rawData);
      } catch (validationError) {
        log.error('Response validation failed', {
          endpoint,
          error: validationError,
        });
        const issues = validationError instanceof z.ZodError ? validationError.issues : undefined;
        throw new ValidationError(
          `Response validation failed for endpoint ${endpoint}: ${
            validationError instanceof Error ? validationError.message : String(validationError)
          }`,
          validationError instanceof Error ? validationError : undefined,
          { endpoint, params },
          issues
        );
      }
    } else {
      data = rawData as T;
    }

    // Cache the validated result
    if (useCache) {
      const cacheKey = this.getCacheKey(endpoint, params);
      this.setInCache(cacheKey, data, cacheTtl);
    }

    return data;
  }

  /**
   * Make a POST request to the intervals.icu API with retry
   */
  private async post<T>(endpoint: string, body: unknown): Promise<T> {
    const url = `${this.config.base_url}${endpoint}`;
    const context = { endpoint, method: 'POST' };

    return this.requestWithRetry(
      () =>
        this.withDeadline(async (signal) => {
          log.debug(`POST ${url}`);

          const response = await fetch(url, {
            method: 'POST',
            signal,
            headers: {
              Authorization: this.authHeader,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify(body),
          });

          if (!response.ok) {
            const errorText = await response.text();
            throw new IntervalsApiError(
              `API request failed: ${response.statusText}`,
              response.status,
              response,
              undefined,
              { ...context, errorText }
            );
          }

          const data = await response.json();
          return data as T;
        }),
      context
    );
  }

  /**
   * Make a PUT request to the intervals.icu API with retry
   */
  private async put<T>(endpoint: string, body: unknown): Promise<T> {
    const url = `${this.config.base_url}${endpoint}`;
    const context = { endpoint, method: 'PUT' };

    return this.requestWithRetry(
      () =>
        this.withDeadline(async (signal) => {
          log.debug(`PUT ${url}`);

          const response = await fetch(url, {
            method: 'PUT',
            signal,
            headers: {
              Authorization: this.authHeader,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify(body),
          });

          if (!response.ok) {
            const errorText = await response.text();
            throw new IntervalsApiError(
              `API request failed: ${response.statusText}`,
              response.status,
              response,
              undefined,
              { ...context, errorText }
            );
          }

          const data = await response.json();
          return data as T;
        }),
      context
    );
  }

  /**
   * Make a DELETE request to the intervals.icu API with retry
   */
  private async delete<T = void>(endpoint: string): Promise<T> {
    const url = `${this.config.base_url}${endpoint}`;
    const context = { endpoint, method: 'DELETE' };

    return this.requestWithRetry(
      () =>
        this.withDeadline(async (signal) => {
          log.debug(`DELETE ${url}`);

          const response = await fetch(url, {
            method: 'DELETE',
            signal,
            headers: {
              Authorization: this.authHeader,
              Accept: 'application/json',
            },
          });

          if (!response.ok) {
            const errorText = await response.text();
            throw new IntervalsApiError(
              `API request failed: ${response.statusText}`,
              response.status,
              response,
              undefined,
              { ...context, errorText }
            );
          }

          // DELETE may return empty response
          if (response.status === 204) {
            return undefined as T;
          }

          const data = await response.json();
          return data as T;
        }),
      context
    );
  }

  /**
   * Get athlete ID from config
   */
  public getAthleteId(): string {
    return this.config.athlete_id;
  }

  /**
   * Get wellness data for a date range
   *
   * @param oldest - Start date (YYYY-MM-DD format)
   * @param newest - End date (YYYY-MM-DD format)
   * @returns Array of wellness data
   *
   * @example
   * ```typescript
   * const wellness = await client.getWellness('2025-11-18', '2025-11-24');
   * ```
   */
  public async getWellness(oldest: string, newest: string): Promise<WellnessData[]> {
    const endpoint = `/athlete/${this.config.athlete_id}/wellness`;
    const params = { oldest, newest };

    log.info(`Fetching wellness data from ${oldest} to ${newest}`);
    const data = await this.get<WellnessData[]>(endpoint, params, {
      schema: z.array(WellnessDataSchema),
    });
    log.info(`Retrieved ${data.length} wellness records`);

    return data;
  }

  /**
   * Get wellness data for a specific date
   *
   * @param date - Date (YYYY-MM-DD format)
   * @returns Wellness data for that date or null if not found
   */
  public async getWellnessForDate(date: string): Promise<WellnessData | null> {
    const endpoint = `/athlete/${this.config.athlete_id}/wellness/${date}`;

    log.info(`Fetching wellness data for ${date}`);
    try {
      const data = await this.get<WellnessData>(endpoint, undefined, {
        schema: WellnessDataSchema,
      });
      return data;
    } catch (error) {
      // Return null if no data exists for this date
      if (error instanceof IntervalsApiError && error.isNotFound()) {
        log.debug(`No wellness data found for ${date}`);
        return null;
      }
      throw error;
    }
  }

  /**
   * Update or create wellness data for a specific date
   *
   * @param date - Date (YYYY-MM-DD format)
   * @param wellnessData - Partial wellness data to update
   * @returns Updated wellness data
   */
  public async updateWellness(
    date: string,
    wellnessData: Partial<WellnessData>
  ): Promise<WellnessData> {
    const endpoint = `/athlete/${this.config.athlete_id}/wellness/${date}`;

    log.info(`Updating wellness data for ${date}`);
    const data = await this.put<WellnessData>(endpoint, wellnessData);
    log.info('Successfully updated wellness data');

    return data;
  }

  /**
   * Get activities for a date range
   *
   * @param oldest - Start date (YYYY-MM-DD format)
   * @param newest - End date (YYYY-MM-DD format)
   * @returns Array of activity data
   *
   * @example
   * ```typescript
   * const activities = await client.getActivities('2025-11-18', '2025-11-24');
   * ```
   */
  public async getActivities(oldest: string, newest: string): Promise<ActivityData[]> {
    const endpoint = `/athlete/${this.config.athlete_id}/activities`;
    const params = { oldest, newest };

    log.info(`Fetching activities from ${oldest} to ${newest}`);
    const data = await this.get<ActivityData[]>(endpoint, params, {
      schema: z.array(ActivityDataSchema),
    });
    log.info(`Retrieved ${data.length} activities`);

    return data;
  }

  /**
   * Get a single activity by ID
   *
   * @param activityId - Activity ID
   * @returns Activity data with full details
   */
  public async getActivity(activityId: string): Promise<ActivityData> {
    const endpoint = `/athlete/${this.config.athlete_id}/activities/${activityId}`;

    log.info(`Fetching activity ${activityId}`);
    const data = await this.get<ActivityData>(endpoint, undefined, {
      schema: ActivityDataSchema,
    });
    log.info(`Retrieved activity: ${data.name || data.type}`);

    return data;
  }

  /**
   * Get activity streams (second-by-second data)
   *
   * @param activityId - Activity ID
   * @returns Activity with streams data
   *
   * @note Streams include time-series data like watts, heartrate, cadence, etc.
   */
  public async getActivityStreams(activityId: string): Promise<ActivityData> {
    const endpoint = `/athlete/${this.config.athlete_id}/activities/${activityId}`;
    const params = { streams: 'true' };

    log.info(`Fetching activity ${activityId} with streams`);
    const data = await this.get<ActivityData>(endpoint, params, {
      schema: ActivityDataSchema,
      useCache: false, // Don't cache streams (large data)
    });
    log.info(`Retrieved activity with ${data.stream_types?.length || 0} stream types`);

    return data;
  }

  /**
   * Get events/planned workouts for a date range
   *
   * @param oldest - Start date (YYYY-MM-DD format)
   * @param newest - End date (YYYY-MM-DD format)
   * @returns Array of planned events
   */
  public async getEvents(oldest: string, newest: string): Promise<EventData[]> {
    const endpoint = `/athlete/${this.config.athlete_id}/events`;
    const params = { oldest, newest };

    log.info(`Fetching planned events from ${oldest} to ${newest}`);
    const data = await this.get<EventData[]>(endpoint, params, {
      schema: z.array(EventDataSchema),
      useCache: false, // Don't cache events (they can be modified)
    });
    log.info(`Retrieved ${data.length} planned events`);

    return data;
  }

  /**
   * Create a new planned workout event
   *
   * @param event - Event creation request
   * @returns Created event data
   *
   * @example
   * ```typescript
   * const event = await client.createEvent({
   *   start_date_local: "2026-01-13T00:00:00",
   *   category: "WORKOUT",
   *   type: "Run",
   *   name: "Easy Run",
   *   description: "40 min easy run",
   *   moving_time: 2400,
   *   external_id: "tp-sync-2026-01-13-mon-am",
   *   tags: ["tp-sync", "tt-coach-plan", "run"]
   * });
   * ```
   */
  public async createEvent(event: CreateEventRequest): Promise<EventData> {
    const validated = CreateEventRequestSchema.parse(event);

    const endpoint = `/athlete/${this.config.athlete_id}/events`;
    log.info(`Creating event: ${event.name} on ${event.start_date_local}`);

    const response = await this.post<EventData>(endpoint, validated);
    const data = EventDataSchema.parse(response);

    log.info(`✓ Event created successfully: ${data.id}`);
    return data;
  }

  /**
   * Update an existing event
   *
   * @param id - Event ID to update
   * @param updates - Partial event data to update
   * @returns Updated event data
   *
   * @example
   * ```typescript
   * const updated = await client.updateEvent("event-123", {
   *   name: "Updated Run",
   *   moving_time: 3000
   * });
   * ```
   */
  public async updateEvent(id: string, updates: Partial<CreateEventRequest>): Promise<EventData> {
    const validated = UpdateEventRequestSchema.parse({ id, ...updates });

    const endpoint = `/athlete/${this.config.athlete_id}/events/${id}`;
    log.info(`Updating event: ${id}`);

    const response = await this.put<EventData>(endpoint, validated);
    const data = EventDataSchema.parse(response);

    log.info(`✓ Event updated successfully: ${data.id}`);
    return data;
  }

  /**
   * Delete an event
   *
   * @param id - Event ID to delete
   *
   * @example
   * ```typescript
   * await client.deleteEvent("event-123");
   * ```
   */
  public async deleteEvent(id: string): Promise<void> {
    const endpoint = `/athlete/${this.config.athlete_id}/events/${id}`;
    log.info(`Deleting event: ${id}`);

    await this.delete<void>(endpoint);

    log.info(`✓ Event deleted successfully: ${id}`);
  }

  /**
   * Get complete week data (wellness + activities)
   * Convenience method that fetches both wellness and activities for a week
   *
   * @param mondayDate - Monday date (YYYY-MM-DD format)
   * @returns Object with wellness and activities arrays
   */
  public async getWeekData(
    mondayDate: string
  ): Promise<{ wellness: WellnessData[]; activities: ActivityData[] }> {
    // Calculate week range (Monday to Sunday)
    const monday = parseDate(mondayDate);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + TIME.SUNDAY_OFFSET);

    const oldest = formatDate(monday);
    const newest = formatDate(sunday);

    log.info(`Fetching complete week data: ${oldest} to ${newest}`);

    // Fetch wellness and activities in parallel for better performance
    const [wellness, activities] = await Promise.all([
      this.getWellness(oldest, newest),
      this.getActivities(oldest, newest),
    ]);

    log.info(
      `Week data summary: ${wellness.length} wellness records, ${activities.length} activities`
    );

    return { wellness, activities };
  }

  /**
   * Get athlete information
   *
   * @returns Athlete profile data
   */
  public async getAthlete(): Promise<AthleteData> {
    const endpoint = `/athlete/${this.config.athlete_id}`;

    log.info('Fetching athlete information');
    const data = await this.get<AthleteData>(endpoint, undefined, {
      schema: AthleteDataSchema,
    });
    log.info(`Retrieved athlete: ${data.name || 'Unknown'}`);

    return data;
  }

  /**
   * Test API connection
   * Useful for validating credentials and API access
   *
   * @returns True if connection successful, throws error otherwise
   */
  public async testConnection(): Promise<boolean> {
    try {
      log.info('Testing intervals.icu API connection');
      const athlete = await this.getAthlete();
      log.info(`✓ Connection successful! Athlete: ${athlete.name || 'Unknown'}`);
      return true;
    } catch (error) {
      log.error('✗ Connection failed!');
      if (error instanceof Error) {
        log.error(`Error: ${error.message}`);
      }
      throw error;
    }
  }
}

/**
 * Create an intervals.icu API client from config file or environment variables
 *
 * Priority order:
 * 1. Environment variables (INTERVALS_API_KEY, INTERVALS_ATHLETE_ID, INTERVALS_BASE_URL)
 * 2. Config file at provided path
 *
 * @param configPath - Optional path to intervals.json config file
 * @returns Configured IntervalsApiClient instance
 */
export async function createClientFromConfig(configPath?: string): Promise<IntervalsApiClient> {
  // Try environment variables first
  if (process.env.INTERVALS_API_KEY && process.env.INTERVALS_ATHLETE_ID) {
    log.info('Creating client from environment variables');
    const config: IntervalsConfig = {
      api_key: process.env.INTERVALS_API_KEY,
      athlete_id: process.env.INTERVALS_ATHLETE_ID,
      base_url: process.env.INTERVALS_BASE_URL || 'https://intervals.icu/api/v1',
    };
    return new IntervalsApiClient(config);
  }

  // Fallback to JSON config file
  if (!configPath) {
    configPath = 'config/intervals.json';
  }

  const { readFileSync, existsSync } = await import('fs');

  if (!existsSync(configPath)) {
    throw new Error(
      `Config file not found: ${configPath}\n\n` +
        'Please either:\n' +
        '1. Set environment variables: INTERVALS_API_KEY, INTERVALS_ATHLETE_ID\n' +
        '2. Create config/intervals.json with your API credentials\n' +
        'See config/intervals.json.template for the required format.'
    );
  }

  log.info(`Creating client from config file: ${configPath}`);
  const configData = readFileSync(configPath, 'utf-8');
  const config = JSON.parse(configData) as IntervalsConfig;

  // Validate config (will throw if invalid)
  IntervalsConfigSchema.parse(config);

  return new IntervalsApiClient(config);
}

// Export types for convenience
export type { IntervalsConfig, WellnessData, ActivityData, EventData, AthleteData };
export { IntervalsApiError, ValidationError };

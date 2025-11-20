/**
 * intervals.icu API Client
 *
 * Provides a TypeScript client for interacting with the intervals.icu REST API.
 * Handles authentication, rate limiting, error handling, and data retrieval.
 *
 * API Documentation: https://intervals.icu/api-docs.html
 * Swagger UI: https://intervals.icu/api/v1/docs/swagger-ui/index.html
 */

import {
  IntervalsConfig,
  WellnessData,
  ActivityData,
  EventData,
  AthleteData,
} from '../interfaces/intervals-types.js';
import { formatDate } from '../utils/date-helpers.js';
import { IntervalsApiError } from './api-error.js';

/**
 * intervals.icu API Client
 *
 * Usage:
 *   const client = new IntervalsApiClient(config);
 *   const wellness = await client.getWellness('2025-11-18', '2025-11-24');
 *   const activities = await client.getActivities('2025-11-18', '2025-11-24');
 */
export class IntervalsApiClient {
  private config: IntervalsConfig;
  private authHeader: string;

  constructor(config: IntervalsConfig) {
    this.config = config;
    // intervals.icu uses Basic Auth with username "API_KEY" and password as the actual API key
    const credentials = Buffer.from(`API_KEY:${config.api_key}`).toString('base64');
    this.authHeader = `Basic ${credentials}`;
  }

  /**
   * Make a GET request to the intervals.icu API
   */
  private async get<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
    const url = new URL(`${this.config.base_url}${endpoint}`);

    // Add query parameters
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.append(key, value);
      });
    }

    try {
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          Authorization: this.authHeader,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new IntervalsApiError(
          `API request failed: ${response.statusText}\n${errorText}`,
          response.status,
          response
        );
      }

      const data = await response.json();
      return data as T;
    } catch (error) {
      if (error instanceof IntervalsApiError) {
        throw error;
      }
      if (error instanceof Error) {
        throw new IntervalsApiError(
          `Failed to fetch from intervals.icu: ${error.message}`,
          0,
          undefined,
          error
        );
      }
      throw error;
    }
  }

  /**
   * Make a PUT request to the intervals.icu API
   */
  private async put<T>(endpoint: string, body: unknown): Promise<T> {
    const url = `${this.config.base_url}${endpoint}`;

    try {
      const response = await fetch(url, {
        method: 'PUT',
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
          `API request failed: ${response.statusText}\n${errorText}`,
          response.status,
          response
        );
      }

      const data = await response.json();
      return data as T;
    } catch (error) {
      if (error instanceof IntervalsApiError) {
        throw error;
      }
      if (error instanceof Error) {
        throw new IntervalsApiError(
          `Failed to update intervals.icu: ${error.message}`,
          0,
          undefined,
          error
        );
      }
      throw error;
    }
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
   * Example:
   *   const wellness = await client.getWellness('2025-11-18', '2025-11-24');
   */
  public async getWellness(oldest: string, newest: string): Promise<WellnessData[]> {
    const endpoint = `/athlete/${this.config.athlete_id}/wellness`;
    const params = { oldest, newest };

    console.log(`Fetching wellness data from ${oldest} to ${newest}...`);
    const data = await this.get<WellnessData[]>(endpoint, params);
    console.log(`Retrieved ${data.length} wellness records`);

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

    console.log(`Fetching wellness data for ${date}...`);
    try {
      const data = await this.get<WellnessData>(endpoint);
      return data;
    } catch (error) {
      // Return null if no data exists for this date
      if (error instanceof IntervalsApiError && error.isNotFound()) {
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

    console.log(`Updating wellness data for ${date}...`);
    const data = await this.put<WellnessData>(endpoint, wellnessData);
    console.log(`Successfully updated wellness data`);

    return data;
  }

  /**
   * Get activities for a date range
   *
   * @param oldest - Start date (YYYY-MM-DD format)
   * @param newest - End date (YYYY-MM-DD format)
   * @returns Array of activity data
   *
   * Example:
   *   const activities = await client.getActivities('2025-11-18', '2025-11-24');
   */
  public async getActivities(oldest: string, newest: string): Promise<ActivityData[]> {
    const endpoint = `/athlete/${this.config.athlete_id}/activities`;
    const params = { oldest, newest };

    console.log(`Fetching activities from ${oldest} to ${newest}...`);
    const data = await this.get<ActivityData[]>(endpoint, params);
    console.log(`Retrieved ${data.length} activities`);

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

    console.log(`Fetching activity ${activityId}...`);
    const data = await this.get<ActivityData>(endpoint);
    console.log(`Retrieved activity: ${data.name || data.type}`);

    return data;
  }

  /**
   * Get activity streams (second-by-second data)
   *
   * @param activityId - Activity ID
   * @returns Activity with streams data
   *
   * Note: Streams include time-series data like watts, heartrate, cadence, etc.
   */
  public async getActivityStreams(activityId: string): Promise<ActivityData> {
    const endpoint = `/athlete/${this.config.athlete_id}/activities/${activityId}`;
    const params = { streams: 'true' };

    console.log(`Fetching activity ${activityId} with streams...`);
    const data = await this.get<ActivityData>(endpoint, params);
    console.log(`Retrieved activity with ${data.stream_types?.length || 0} stream types`);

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

    console.log(`Fetching planned events from ${oldest} to ${newest}...`);
    const data = await this.get<EventData[]>(endpoint, params);
    console.log(`Retrieved ${data.length} planned events`);

    return data;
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
    const monday = new Date(mondayDate);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const oldest = formatDate(monday);
    const newest = formatDate(sunday);

    console.log(`\n${'='.repeat(70)}`);
    console.log(`Fetching complete week data: ${oldest} to ${newest}`);
    console.log('='.repeat(70));

    // Fetch wellness and activities in parallel for better performance
    const [wellness, activities] = await Promise.all([
      this.getWellness(oldest, newest),
      this.getActivities(oldest, newest),
    ]);

    console.log(`\n${'='.repeat(70)}`);
    console.log('Week data summary:');
    console.log(`  Wellness records: ${wellness.length}`);
    console.log(`  Activities: ${activities.length}`);
    console.log(`${'='.repeat(70)}\n`);

    return { wellness, activities };
  }

  /**
   * Get athlete information
   *
   * @returns Athlete profile data
   */
  public async getAthlete(): Promise<AthleteData> {
    const endpoint = `/athlete/${this.config.athlete_id}`;

    console.log(`Fetching athlete information...`);
    const data = await this.get<AthleteData>(endpoint);
    console.log(`Retrieved athlete: ${data.name || 'Unknown'}`);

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
      console.log('Testing intervals.icu API connection...');
      const athlete = await this.getAthlete();
      console.log(`✓ Connection successful! Athlete: ${athlete.name || 'Unknown'}`);
      return true;
    } catch (error) {
      console.error('✗ Connection failed!');
      if (error instanceof Error) {
        console.error(`  Error: ${error.message}`);
      }
      throw error;
    }
  }
}

/**
 * Create an intervals.icu API client from config file
 *
 * @param configPath - Path to intervals.json config file
 * @returns Configured IntervalsApiClient instance
 */
export async function createClientFromConfig(configPath: string): Promise<IntervalsApiClient> {
  const { readFileSync, existsSync } = await import('fs');

  if (!existsSync(configPath)) {
    throw new Error(
      `Config file not found: ${configPath}\n\n` +
        'Please create config/intervals.json with your API credentials.\n' +
        'See config/intervals.json.template for the required format.'
    );
  }

  const configData = readFileSync(configPath, 'utf-8');
  const config: IntervalsConfig = JSON.parse(configData);

  // Validate config
  if (!config.api_key || !config.athlete_id || !config.base_url) {
    throw new Error(
      'Invalid config file. Required fields: api_key, athlete_id, base_url\n' +
        'See config/intervals.json.template for the required format.'
    );
  }

  return new IntervalsApiClient(config);
}

// Export types for convenience
export type { IntervalsConfig, WellnessData, ActivityData, EventData, AthleteData };
export { IntervalsApiError };

#!/usr/bin/env tsx
/**
 * Fetch Week Data from intervals.icu
 *
 * Fetches wellness and activity data for a specified week from intervals.icu
 * and stores it in local JSON files for analysis.
 *
 * Usage:
 *   npm run intervals:fetch                         # Current week
 *   npm run intervals:fetch -- --date 2025-11-18    # Specific week (any day in week)
 *   npm run intervals:fetch -- --week last          # Last week
 *   npm run intervals:fetch -- --week 2             # 2 weeks ago
 *   npm run intervals:fetch -- --from 2023-01-01 --to 2025-11-22  # Date range
 *   npm run intervals:fetch -- --from 2023-01-01    # From date to today
 */

import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { parseArgs } from 'node:util';
import { createClientFromConfig, IntervalsApiClient } from '../clients/intervals-client.js';
import { IntervalsApiError } from '../clients/api-error.js';
import { getMondayOfWeek, formatDate, getWeekRange, addDays } from '../utils/date-helpers.js';
import type { WellnessData, ActivityData, EventData } from '../types/intervals-types.js';

/**
 * CLI Options
 */
interface FetchOptions {
  date?: string; // Specific date (any day in the week)
  week?: string; // 'last', 'current', or number of weeks ago
  from?: string; // Start date for range (YYYY-MM-DD)
  to?: string; // End date for range (YYYY-MM-DD)
  force?: boolean; // Force refetch even if data exists
  output?: string; // Custom output directory
}

/**
 * Parse command line arguments
 */
function parseCliArgs(): FetchOptions {
  try {
    const { values } = parseArgs({
      options: {
        date: {
          type: 'string',
          short: 'd',
        },
        week: {
          type: 'string',
          short: 'w',
        },
        from: {
          type: 'string',
        },
        to: {
          type: 'string',
        },
        force: {
          type: 'boolean',
          short: 'f',
          default: false,
        },
        output: {
          type: 'string',
          short: 'o',
        },
      },
      allowPositionals: false,
    });

    return values as FetchOptions;
  } catch (error) {
    console.error('Error parsing arguments:', error);
    process.exit(1);
  }
}

/**
 * Calculate the Monday date based on options
 */
function calculateMondayDate(options: FetchOptions): Date {
  if (options.date) {
    // User provided specific date - find the Monday of that week
    const date = new Date(options.date);
    if (isNaN(date.getTime())) {
      throw new Error(`Invalid date format: ${options.date}. Use YYYY-MM-DD format.`);
    }
    return getMondayOfWeek(date);
  }

  if (options.week) {
    const today = new Date();
    const currentMonday = getMondayOfWeek(today);

    if (options.week === 'current') {
      return currentMonday;
    }

    if (options.week === 'last') {
      return addDays(currentMonday, -7);
    }

    // Parse number of weeks ago
    const weeksAgo = parseInt(options.week, 10);
    if (isNaN(weeksAgo) || weeksAgo < 0) {
      throw new Error(
        `Invalid week value: ${options.week}. Use 'last', 'current', or a positive number.`
      );
    }

    return addDays(currentMonday, -7 * weeksAgo);
  }

  // Default: current week
  return getMondayOfWeek(new Date());
}

/**
 * Save wellness data to JSON file
 */
function saveWellnessData(
  wellness: WellnessData[],
  mondayDate: string,
  outputDir?: string
): string {
  const baseDir = outputDir || 'data/health/wellness';
  const filePath = join(baseDir, `${mondayDate}_wellness.json`);

  // Ensure directory exists
  mkdirSync(dirname(filePath), { recursive: true });

  // Save with pretty formatting
  const data = {
    fetched_at: new Date().toISOString(),
    week_start: mondayDate,
    count: wellness.length,
    wellness,
  };

  writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  return filePath;
}

/**
 * Save activities data to JSON file
 */
function saveActivitiesData(
  activities: ActivityData[],
  mondayDate: string,
  outputDir?: string
): string {
  const baseDir = outputDir || 'data/training/analysis';
  const filePath = join(baseDir, `${mondayDate}_activities.json`);

  // Ensure directory exists
  mkdirSync(dirname(filePath), { recursive: true });

  // Save with pretty formatting
  const data = {
    fetched_at: new Date().toISOString(),
    week_start: mondayDate,
    count: activities.length,
    activities,
  };

  writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  return filePath;
}

/**
 * Save events data to JSON file
 */
function saveEventsData(events: EventData[], mondayDate: string, outputDir?: string): string {
  const baseDir = outputDir || 'data/training/analysis';
  const filePath = join(baseDir, `${mondayDate}_events.json`);

  // Ensure directory exists
  mkdirSync(dirname(filePath), { recursive: true });

  // Save with pretty formatting
  const data = {
    fetched_at: new Date().toISOString(),
    week_start: mondayDate,
    count: events.length,
    events,
  };

  writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  return filePath;
}

/**
 * Check if data files already exist
 */
function dataFilesExist(mondayDate: string, outputDir?: string): boolean {
  const wellnessDir = outputDir || 'data/health/wellness';
  const activitiesDir = outputDir || 'data/training/analysis';

  const wellnessPath = join(wellnessDir, `${mondayDate}_wellness.json`);
  const activitiesPath = join(activitiesDir, `${mondayDate}_activities.json`);
  const eventsPath = join(activitiesDir, `${mondayDate}_events.json`);

  return existsSync(wellnessPath) && existsSync(activitiesPath) && existsSync(eventsPath);
}

/**
 * Retry wrapper for API calls
 */
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  delayMs: number = 2000
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      // Don't retry client errors (4xx) except rate limiting
      if (error instanceof IntervalsApiError) {
        if (error.isClientError() && !error.isRateLimited()) {
          throw error;
        }
      }

      if (attempt < maxRetries) {
        const waitTime =
          error instanceof IntervalsApiError && error.isRateLimited()
            ? 60000 // Wait 1 minute for rate limit
            : delayMs * attempt; // Exponential backoff

        console.log(`  ⚠️  Attempt ${attempt} failed. Retrying in ${waitTime / 1000}s...`);
        console.log(`  Error: ${error instanceof Error ? error.message : String(error)}`);

        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
    }
  }

  throw lastError ?? new Error(`Request failed after ${maxRetries} attempts`);
}

/**
 * Add delay between API calls to respect rate limits
 */
async function rateLimitDelay(ms: number = 500): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fetch and save a single week of data
 */
async function fetchSingleWeek(
  client: IntervalsApiClient,
  mondayStr: string,
  options: FetchOptions,
  skipExisting: boolean = true
): Promise<{ wellness: number; activities: number; events: number }> {
  const { monday: weekStart, sunday: weekEnd } = getWeekRange(mondayStr);

  // Check if data already exists
  if (skipExisting && !options.force && dataFilesExist(mondayStr, options.output)) {
    console.log(`   ℹ️  Week ${weekStart} - data already exists, skipping`);
    return { wellness: 0, activities: 0, events: 0 };
  }

  // Fetch week data with retry logic
  const { wellness, activities } = await withRetry(() => client.getWeekData(mondayStr));

  // Fetch events (planned workouts) for the week
  const events = await withRetry(() => client.getEvents(weekStart, weekEnd));

  // Save wellness data
  saveWellnessData(wellness, mondayStr, options.output);

  // Save activities data
  saveActivitiesData(activities, mondayStr, options.output);

  // Save events data
  saveEventsData(events, mondayStr, options.output);

  return { wellness: wellness.length, activities: activities.length, events: events.length };
}

/**
 * Fetch data for a date range (week by week)
 */
async function fetchDateRange(
  client: IntervalsApiClient,
  fromDate: Date,
  toDate: Date,
  options: FetchOptions
): Promise<void> {
  const startMonday = getMondayOfWeek(fromDate);
  const endMonday = getMondayOfWeek(toDate);

  // Calculate total weeks
  const totalWeeks =
    Math.ceil((endMonday.getTime() - startMonday.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1;

  console.log(
    `\n📅 Fetching ${totalWeeks} weeks from ${formatDate(startMonday)} to ${formatDate(endMonday)}\n`
  );

  let currentMonday = new Date(startMonday);
  let weekNumber = 1;
  let totalWellness = 0;
  let totalActivities = 0;
  let totalEvents = 0;
  let skipped = 0;

  while (currentMonday <= endMonday) {
    const mondayStr = formatDate(currentMonday);
    const { monday: weekStart } = getWeekRange(mondayStr);

    process.stdout.write(`   [${weekNumber}/${totalWeeks}] Week ${weekStart} ... `);

    try {
      const stats = await fetchSingleWeek(client, mondayStr, options, true);

      if (stats.wellness === 0 && stats.activities === 0 && stats.events === 0) {
        console.log('skipped');
        skipped++;
      } else {
        console.log(
          `✓ (${stats.wellness} wellness, ${stats.activities} activities, ${stats.events} events)`
        );
        totalWellness += stats.wellness;
        totalActivities += stats.activities;
        totalEvents += stats.events;
      }

      // Rate limit delay between weeks
      if (currentMonday < endMonday) {
        await rateLimitDelay(1000); // 1 second between weeks
      }
    } catch (error) {
      console.log('✗ failed');
      if (error instanceof IntervalsApiError) {
        console.error(`      Error: ${error.getUserMessage()}`);
      }
      // Continue with next week despite error
    }

    currentMonday = addDays(currentMonday, 7);
    weekNumber++;
  }

  console.log(`\n✅ Date range fetch complete!`);
  console.log(`   Weeks processed: ${totalWeeks}`);
  console.log(`   Weeks fetched: ${totalWeeks - skipped}`);
  console.log(`   Weeks skipped: ${skipped}`);
  console.log(`   Total wellness records: ${totalWellness}`);
  console.log(`   Total activities: ${totalActivities}`);
  console.log(`   Total events: ${totalEvents}\n`);
}

/**
 * Main fetch function
 */
async function fetchWeekData(): Promise<void> {
  console.log('🏃 intervals.icu Week Data Fetcher\n');

  // Parse CLI arguments
  const options = parseCliArgs();

  // Validate date range options
  if (options.from && options.to) {
    const from = new Date(options.from);
    const to = new Date(options.to);

    if (isNaN(from.getTime())) {
      console.error(`❌ Invalid --from date: ${options.from}. Use YYYY-MM-DD format.\n`);
      process.exit(1);
    }

    if (isNaN(to.getTime())) {
      console.error(`❌ Invalid --to date: ${options.to}. Use YYYY-MM-DD format.\n`);
      process.exit(1);
    }

    if (from > to) {
      console.error(`❌ --from date must be before --to date.\n`);
      process.exit(1);
    }
  }

  try {
    // Load configuration and create client
    const configPath = join(process.cwd(), 'config', 'intervals.json');
    console.log('🔑 Loading intervals.icu configuration...');
    const client = await createClientFromConfig(configPath);
    console.log(`✓ Authenticated as athlete: ${client.getAthleteId()}\n`);

    // Test connection
    console.log('🔌 Testing API connection...');
    await withRetry(() => client.testConnection());
    console.log('✓ Connection successful\n');

    await rateLimitDelay();

    // Handle date range fetching
    if (options.from) {
      const fromDate = new Date(options.from);
      const toDate = options.to ? new Date(options.to) : new Date();

      await fetchDateRange(client, fromDate, toDate, options);
    } else {
      // Single week fetching
      const monday = calculateMondayDate(options);
      const mondayStr = formatDate(monday);
      const { monday: weekStart, sunday: weekEnd } = getWeekRange(monday);

      console.log(`📅 Fetching data for week: ${weekStart} to ${weekEnd}\n`);

      // Check if data already exists
      if (!options.force && dataFilesExist(mondayStr, options.output)) {
        console.log('ℹ️  Data files already exist for this week.');
        console.log('   Use --force to refetch and overwrite existing data.\n');

        const wellnessPath = join(
          options.output || 'data/health/wellness',
          `${mondayStr}_wellness.json`
        );
        const activitiesPath = join(
          options.output || 'data/training/analysis',
          `${mondayStr}_activities.json`
        );
        const eventsPath = join(
          options.output || 'data/training/analysis',
          `${mondayStr}_events.json`
        );

        console.log(`   Wellness: ${wellnessPath}`);
        console.log(`   Activities: ${activitiesPath}`);
        console.log(`   Events: ${eventsPath}\n`);
        return;
      }

      // Fetch week data
      console.log('📥 Fetching week data...');
      const { wellness, activities } = await withRetry(() => client.getWeekData(mondayStr));

      // Fetch events (planned workouts)
      console.log('📥 Fetching planned workouts...');
      const events = await withRetry(() => client.getEvents(weekStart, weekEnd));

      console.log(`✓ Data fetched successfully:`);
      console.log(`  • Wellness records: ${wellness.length}`);
      console.log(`  • Activities: ${activities.length}`);
      console.log(`  • Planned workouts: ${events.length}\n`);

      // Save wellness data
      console.log('💾 Saving wellness data...');
      const wellnessPath = saveWellnessData(wellness, mondayStr, options.output);
      console.log(`✓ Saved to: ${wellnessPath}`);

      // Save activities data
      console.log('💾 Saving activities data...');
      const activitiesPath = saveActivitiesData(activities, mondayStr, options.output);
      console.log(`✓ Saved to: ${activitiesPath}`);

      // Save events data
      console.log('💾 Saving events data...');
      const eventsPath = saveEventsData(events, mondayStr, options.output);
      console.log(`✓ Saved to: ${eventsPath}`);

      // Summary
      console.log('\n✅ Week data fetch complete!\n');
      console.log('📊 Summary:');
      console.log(`   Week: ${weekStart} to ${weekEnd}`);
      console.log(`   Wellness records: ${wellness.length} days`);
      console.log(`   Activities: ${activities.length} sessions`);
      console.log(`   Planned workouts: ${events.length} sessions`);

      if (activities.length > 0) {
        const totalHours = activities.reduce((sum, a) => sum + (a.moving_time || 0), 0) / 3600;
        const totalLoad = activities.reduce((sum, a) => sum + (a.icu_training_load || 0), 0);
        console.log(`   Total training time: ${totalHours.toFixed(1)} hours`);
        console.log(`   Total training load: ${totalLoad.toFixed(0)} TSS`);
      }

      console.log('');
    }
  } catch (error) {
    console.error('\n❌ Error fetching week data:\n');

    if (error instanceof IntervalsApiError) {
      console.error(`   ${error.getUserMessage()}`);
      console.error(`   Status: ${error.status}`);

      if (error.isUnauthorized()) {
        console.error('\n💡 Tip: Check your API key in config/intervals.json');
      }
    } else if (error instanceof Error) {
      console.error(`   ${error.message}`);
    } else {
      console.error(`   ${String(error)}`);
    }

    console.error('');
    process.exit(1);
  }
}

// Run if called directly
// Properly detect main module on both Windows and Unix systems
const currentFile = resolve(fileURLToPath(import.meta.url));
const argvFile = process.argv[1] ? resolve(process.argv[1]) : null;
const isMainModule = argvFile && currentFile === argvFile;

if (isMainModule) {
  fetchWeekData().catch((error) => {
    console.error('Unhandled error:', error);
    process.exit(1);
  });
}

export { fetchWeekData, parseCliArgs, calculateMondayDate, saveWellnessData, saveActivitiesData };

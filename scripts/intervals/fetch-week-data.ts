#!/usr/bin/env tsx
/**
 * Fetch Week Data from intervals.icu
 *
 * Fetches wellness and activity data for a specified week from intervals.icu
 * and stores it in local JSON files for analysis.
 *
 * Usage:
 *   npm run intervals:fetch                    # Current week
 *   npm run intervals:fetch -- --date 2025-11-18  # Specific week (any day in week)
 *   npm run intervals:fetch -- --week last     # Last week
 *   npm run intervals:fetch -- --week 2        # 2 weeks ago
 */

import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { parseArgs } from 'node:util';
import { createClientFromConfig } from '../clients/intervals-client.js';
import { IntervalsApiError } from '../clients/api-error.js';
import { getMondayOfWeek, formatDate, getWeekRange, addDays } from '../utils/date-helpers.js';
import type { WellnessData, ActivityData } from '../interfaces/intervals-types.js';

/**
 * CLI Options
 */
interface FetchOptions {
  date?: string; // Specific date (any day in the week)
  week?: string; // 'last', 'current', or number of weeks ago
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
      throw new Error(`Invalid week value: ${options.week}. Use 'last', 'current', or a positive number.`);
    }

    return addDays(currentMonday, -7 * weeksAgo);
  }

  // Default: current week
  return getMondayOfWeek(new Date());
}

/**
 * Save wellness data to JSON file
 */
function saveWellnessData(wellness: WellnessData[], mondayDate: string, outputDir?: string): string {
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
function saveActivitiesData(activities: ActivityData[], mondayDate: string, outputDir?: string): string {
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
 * Check if data files already exist
 */
function dataFilesExist(mondayDate: string, outputDir?: string): boolean {
  const wellnessDir = outputDir || 'data/health/wellness';
  const activitiesDir = outputDir || 'data/training/analysis';

  const wellnessPath = join(wellnessDir, `${mondayDate}_wellness.json`);
  const activitiesPath = join(activitiesDir, `${mondayDate}_activities.json`);

  return existsSync(wellnessPath) && existsSync(activitiesPath);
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
        const waitTime = error instanceof IntervalsApiError && error.isRateLimited()
          ? 60000 // Wait 1 minute for rate limit
          : delayMs * attempt; // Exponential backoff

        console.log(`  ⚠️  Attempt ${attempt} failed. Retrying in ${waitTime / 1000}s...`);
        console.log(`  Error: ${error instanceof Error ? error.message : String(error)}`);

        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
    }
  }

  throw lastError;
}

/**
 * Add delay between API calls to respect rate limits
 */
async function rateLimitDelay(ms: number = 500): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Main fetch function
 */
async function fetchWeekData(): Promise<void> {
  console.log('🏃 intervals.icu Week Data Fetcher\n');
  console.log('[DEBUG] fetchWeekData() started');

  // Parse CLI arguments
  console.log('[DEBUG] Parsing CLI arguments...');
  const options = parseCliArgs();
  console.log('[DEBUG] Parsed options:', JSON.stringify(options, null, 2));

  // Calculate Monday date for the week
  console.log('[DEBUG] Calculating Monday date...');
  const monday = calculateMondayDate(options);
  console.log('[DEBUG] Calculated monday:', monday);

  const mondayStr = formatDate(monday);
  console.log('[DEBUG] Formatted mondayStr:', mondayStr);

  const { monday: weekStart, sunday: weekEnd } = getWeekRange(monday);
  console.log('[DEBUG] Week range - start:', weekStart, 'end:', weekEnd);

  console.log(`📅 Fetching data for week: ${weekStart} to ${weekEnd}`);
  console.log(`   (Monday: ${mondayStr})\n`);

  // Check if data already exists
  console.log('[DEBUG] Checking if data files exist...');
  console.log('[DEBUG] mondayStr:', mondayStr, 'force:', options.force);

  if (!options.force && dataFilesExist(mondayStr, options.output)) {
    console.log('ℹ️  Data files already exist for this week.');
    console.log('   Use --force to refetch and overwrite existing data.\n');

    const wellnessPath = join(options.output || 'data/health/wellness', `${mondayStr}_wellness.json`);
    const activitiesPath = join(options.output || 'data/training/analysis', `${mondayStr}_activities.json`);

    console.log(`   Wellness: ${wellnessPath}`);
    console.log(`   Activities: ${activitiesPath}\n`);
    console.log('[DEBUG] Exiting early - data already exists');
    return;
  }

  console.log('[DEBUG] Data files do not exist or force=true, proceeding...');

  try {
    // Load configuration and create client
    const configPath = join(process.cwd(), 'config', 'intervals.json');
    console.log('[DEBUG] Config path:', configPath);
    console.log('🔑 Loading intervals.icu configuration...');

    const client = await createClientFromConfig(configPath);
    console.log('[DEBUG] Client created successfully');
    console.log(`✓ Authenticated as athlete: ${client.getAthleteId()}\n`);

    // Test connection
    console.log('🔌 Testing API connection...');
    console.log('[DEBUG] Calling testConnection()...');
    await withRetry(() => client.testConnection());
    console.log('[DEBUG] Connection test passed');
    console.log('✓ Connection successful\n');

    // Add small delay after connection test
    console.log('[DEBUG] Adding rate limit delay...');
    await rateLimitDelay();

    // Fetch week data with retry logic
    console.log('📥 Fetching week data...');
    console.log('[DEBUG] Calling getWeekData with mondayStr:', mondayStr);
    const { wellness, activities } = await withRetry(() =>
      client.getWeekData(mondayStr)
    );

    console.log('[DEBUG] Data fetched - wellness:', wellness.length, 'activities:', activities.length);
    console.log(`\n✓ Data fetched successfully:`);
    console.log(`  • Wellness records: ${wellness.length}`);
    console.log(`  • Activities: ${activities.length}\n`);

    // Save wellness data
    console.log('💾 Saving wellness data...');
    const wellnessPath = saveWellnessData(wellness, mondayStr, options.output);
    console.log(`✓ Saved to: ${wellnessPath}`);

    // Save activities data
    console.log('💾 Saving activities data...');
    const activitiesPath = saveActivitiesData(activities, mondayStr, options.output);
    console.log(`✓ Saved to: ${activitiesPath}`);

    // Summary
    console.log('\n✅ Week data fetch complete!\n');
    console.log('📊 Summary:');
    console.log(`   Week: ${weekStart} to ${weekEnd}`);
    console.log(`   Wellness records: ${wellness.length} days`);
    console.log(`   Activities: ${activities.length} sessions`);

    if (activities.length > 0) {
      const totalHours = activities.reduce((sum, a) => sum + (a.moving_time || 0), 0) / 3600;
      const totalLoad = activities.reduce((sum, a) => sum + (a.icu_training_load || 0), 0);
      console.log(`   Total training time: ${totalHours.toFixed(1)} hours`);
      console.log(`   Total training load: ${totalLoad.toFixed(0)} TSS`);
    }

    console.log('');
  } catch (error) {
    console.error('\n❌ Error fetching week data:\n');
    console.error('[DEBUG] Error type:', error?.constructor?.name);
    console.error('[DEBUG] Full error:', error);

    if (error instanceof IntervalsApiError) {
      console.error(`   ${error.getUserMessage()}`);
      console.error(`   Status: ${error.status}`);

      if (error.isUnauthorized()) {
        console.error('\n💡 Tip: Check your API key in config/intervals.json');
      }
    } else if (error instanceof Error) {
      console.error(`   ${error.message}`);
      console.error('[DEBUG] Stack trace:', error.stack);
    } else {
      console.error(`   ${String(error)}`);
    }

    console.error('');
    process.exit(1);
  }

  console.log('[DEBUG] fetchWeekData() completed successfully');
}

// Run if called directly
// Properly detect main module on both Windows and Unix systems
console.log('[DEBUG] Module loaded - checking if main module...');
console.log('[DEBUG] import.meta.url:', import.meta.url);
console.log('[DEBUG] process.argv[1]:', process.argv[1]);

const currentFile = resolve(fileURLToPath(import.meta.url));
const argvFile = process.argv[1] ? resolve(process.argv[1]) : null;
const isMainModule = argvFile && currentFile === argvFile;

console.log('[DEBUG] currentFile (normalized):', currentFile);
console.log('[DEBUG] argvFile (normalized):', argvFile);
console.log('[DEBUG] isMainModule:', isMainModule);

if (isMainModule) {
  console.log('[DEBUG] Main module detected, starting execution...');
  fetchWeekData().catch((error) => {
    console.error('[DEBUG] Unhandled error in catch block');
    console.error('Unhandled error:', error);
    process.exit(1);
  });
} else {
  console.log('[DEBUG] Not main module, skipping execution');
}

export { fetchWeekData, parseCliArgs, calculateMondayDate, saveWellnessData, saveActivitiesData };

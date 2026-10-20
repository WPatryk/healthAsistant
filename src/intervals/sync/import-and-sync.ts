#!/usr/bin/env tsx
/**
 * Combined TrainingPeaks Import and Sync Workflow
 *
 * 1. Scrapes TrainingPeaks for the specified week
 * 2. Saves to JSON file
 * 3. Syncs to intervals.icu
 *
 * This is the primary workflow for Sunday evening planning.
 *
 * Usage:
 *   npm run tp:import-and-sync                      # Current week
 *   npm run tp:import-and-sync -- --date 2026-01-13 # Specific week
 *   npm run tp:import-and-sync -- --week last       # Last week
 *   npm run tp:import-and-sync -- --dry-run         # Preview only
 *   npm run tp:import-and-sync -- --skip-scrape     # Skip scraping (sync only)
 */

import { parseArgs } from 'node:util';
import { resolve } from 'path';
import { spawn } from 'child_process';
import { createClientFromConfig } from '../../clients/intervals-client.js';
import { IntervalsApiError } from '../../clients/api-error.js';
import { syncWeek } from './sync-week.js';
import { calculateMondayFromOptions, type BaseWeekOptions } from '../../utils/cli-helpers.js';
import { formatDate } from '../../utils/date-helpers.js';
import { PATHS } from '../../utils/config.js';
import { logger } from '../../utils/logger.js';

/**
 * CLI Options for combined import-and-sync command
 */
interface ImportSyncOptions extends BaseWeekOptions {
  'dry-run'?: boolean;
  'skip-scrape'?: boolean;
  headless?: boolean;
  help?: boolean;
}

/**
 * Parse command line arguments
 */
function parseCliArgs(): ImportSyncOptions {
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
        'dry-run': {
          type: 'boolean',
        },
        'skip-scrape': {
          type: 'boolean',
        },
        'no-headless': {
          type: 'boolean',
        },
        help: {
          type: 'boolean',
          short: 'h',
        },
      },
      allowPositionals: false,
    });

    return {
      ...values,
      headless: !values['no-headless'],
    } as ImportSyncOptions;
  } catch (error) {
    if (error instanceof Error) {
      logger.error(`Error parsing arguments: ${error.message}`);
    }
    showHelp();
    process.exit(1);
  }
}

/**
 * Run TrainingPeaks scraper as a subprocess
 *
 * @param date Week date (Monday, YYYY-MM-DD)
 * @param headless Whether to run browser in headless mode
 * @returns Promise that resolves when scraping is complete
 */
function runScraper(date: string, headless: boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    const args = [date];
    if (!headless) {
      args.push('--no-headless');
    }

    const scraper = spawn('npm', ['run', 'scrape', '--', ...args], {
      stdio: 'inherit', // Show scraper output
      shell: true,
    });

    scraper.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Scraper exited with code ${code}`));
      }
    });

    scraper.on('error', (error) => {
      reject(new Error(`Failed to start scraper: ${error.message}`));
    });
  });
}

/**
 * Display help message
 */
function showHelp(): void {
  console.log(`
TrainingPeaks Import & Sync to intervals.icu

Combined workflow: Scrape TrainingPeaks + Sync to intervals.icu

Usage:
  npm run tp:import-and-sync [options]

Options:
  -d, --date <YYYY-MM-DD>   Real local calendar date (selects its Monday–Sunday week)
  -w, --week <last|current|N> Nonnegative whole weeks ago (0 = current; default: current)
  --skip-scrape             Skip scraping (use existing JSON file)
  --dry-run                 Preview changes without syncing
  --no-headless             Show browser during scraping
  -h, --help                Show this help

Examples:
  # Sunday evening: Import next week's plan (preview first)
  npm run tp:import-and-sync -- --dry-run
  npm run tp:import-and-sync

  # Import and sync specific week
  npm run tp:import-and-sync -- --date 2026-01-13

  # Dry run first to preview
  npm run tp:import-and-sync -- --date 2026-01-13 --dry-run

  # Sync only (skip scraping if already done)
  npm run tp:import-and-sync -- --date 2026-01-13 --skip-scrape

  # Show browser during scraping (for debugging)
  npm run tp:import-and-sync -- --no-headless

Workflow:
  1. Scrape TrainingPeaks for specified week
  2. Save to data/training/plans/trainer-plan-{date}.json
  3. Sync planned workouts to intervals.icu
  4. Show combined summary
`);
}

/**
 * Main execution function
 */
async function main(): Promise<void> {
  const options = parseCliArgs();

  // Show help if requested
  if (options.help) {
    showHelp();
    process.exit(0);
  }

  try {
    // Calculate Monday from options
    const mondayDate = calculateMondayFromOptions(options);
    const monday = formatDate(mondayDate);

    logger.info('═'.repeat(60));
    logger.info('TrainingPeaks Import & Sync to intervals.icu');
    logger.info('═'.repeat(60));
    logger.info(`Week: ${monday}`);
    logger.info(`Dry Run: ${options['dry-run'] ? 'Yes' : 'No'}`);
    logger.info('═'.repeat(60) + '\n');

    // Step 1: Scrape TrainingPeaks (if not skipped)
    const filePath = resolve(PATHS.TRAINING_PLANS_DIR, `trainer-plan-${monday}.json`);

    if (!options['skip-scrape']) {
      logger.info('Step 1: Scraping TrainingPeaks...\n');

      await runScraper(monday, options.headless || true);

      logger.info('\n✓ Scraping completed\n');
    } else {
      logger.info('Step 1: Skipping scrape (using existing file)\n');
    }

    // Step 2: Sync to intervals.icu
    logger.info('Step 2: Syncing to intervals.icu...\n');

    const client = await createClientFromConfig();

    const result = await syncWeek(client, {
      weekStartDate: monday,
      isDryRun: options['dry-run'],
      filePath,
    });

    // Print final summary
    logger.info('\n' + '═'.repeat(60));
    if (options['dry-run']) {
      logger.info('✓ Dry run completed successfully!');
      logger.info('  Run without --dry-run to apply changes');
    } else {
      logger.info('✓ Import and sync completed successfully!');
    }
    logger.info('═'.repeat(60) + '\n');

    // Exit with error code if there were failures
    if (result.failed.length > 0) {
      logger.error(`Completed with ${result.failed.length} failures`);
      process.exit(1);
    }

    process.exit(0);
  } catch (error) {
    if (error instanceof IntervalsApiError) {
      logger.error(`\nintervals.icu API Error:`);
      logger.error(`  Status: ${error.status}`);
      logger.error(`  Message: ${error.message}`);

      if (error.isUnauthorized()) {
        logger.error(`\nPlease check your intervals.icu credentials in config/intervals.json`);
      }
    } else if (error instanceof Error) {
      logger.error(`\nWorkflow failed: ${error.message}`);
    } else {
      logger.error(`\nUnexpected error:`, error);
    }

    process.exit(1);
  }
}

// Run main function
void main();

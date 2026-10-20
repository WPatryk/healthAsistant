#!/usr/bin/env tsx
/**
 * TrainingPeaks to intervals.icu Sync CLI
 *
 * Syncs planned workouts from TrainingPeaks (JSON files) to intervals.icu calendar.
 *
 * Usage:
 *   npm run intervals:sync                         # Current week
 *   npm run intervals:sync -- --date 2026-01-13    # Specific week (any day in week)
 *   npm run intervals:sync -- --week last          # Last week
 *   npm run intervals:sync -- --week current       # Current week
 *   npm run intervals:sync -- --dry-run            # Preview changes
 *   npm run intervals:sync -- --file path/to/plan.json  # Custom file
 */

import { parseArgs } from 'node:util';
import { createClientFromConfig } from '../../clients/intervals-client.js';
import { IntervalsApiError } from '../../clients/api-error.js';
import { syncWeek } from './sync-week.js';
import { calculateMondayFromOptions, type BaseWeekOptions } from '../../utils/cli-helpers.js';
import { formatDate } from '../../utils/date-helpers.js';
import { createLogger } from '../../utils/logger.js';

const log = createLogger({ module: 'sync-cli' });

/**
 * CLI Options for sync command
 */
interface SyncCliOptions extends BaseWeekOptions {
  'dry-run'?: boolean;
  'auto-update'?: boolean;
  file?: string;
  help?: boolean;
}

/**
 * Parse command line arguments
 */
function parseCliArgs(): SyncCliOptions {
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
        'auto-update': {
          type: 'boolean',
          short: 'y',
        },
        file: {
          type: 'string',
          short: 'f',
        },
        help: {
          type: 'boolean',
          short: 'h',
        },
      },
      allowPositionals: false,
    });

    return values as SyncCliOptions;
  } catch (error) {
    if (error instanceof Error) {
      log.error(`Error parsing arguments: ${error.message}`);
    }
    showHelp();
    process.exit(1);
  }
}

/**
 * Display help message
 */
function showHelp(): void {
  console.log(`
TrainingPeaks to intervals.icu Sync

Syncs planned workouts from TrainingPeaks JSON files to intervals.icu calendar.

Usage:
  npm run intervals:sync [options]

Options:
  -d, --date <YYYY-MM-DD>   Real local calendar date (selects its Monday–Sunday week)
  -w, --week <last|current|N> Nonnegative whole weeks ago (0 = current; default: current)
  -f, --file <path>         Path to trainer plan JSON file
  --dry-run                 Preview changes without syncing
  -y, --auto-update         Auto-update all conflicts (no prompts)
  -h, --help                Show this help

Examples:
  # Sync current week (dry run first to preview)
  npm run intervals:sync -- --dry-run
  npm run intervals:sync

  # Sync specific week
  npm run intervals:sync -- --date 2026-01-13

  # Sync from specific file
  npm run intervals:sync -- --file data/training/plans/trainer-plan-2026-01-13.json

  # Sync last week
  npm run intervals:sync -- --week last

Workflow:
  1. Scrape TrainingPeaks: npm run scrape -- --date 2026-01-13
  2. Preview sync:         npm run intervals:sync -- --date 2026-01-13 --dry-run
  3. Execute sync:         npm run intervals:sync -- --date 2026-01-13

Note: This command only syncs. Use 'npm run tp:import-and-sync' for combined scraping + syncing.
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

    log.info('═'.repeat(60));
    log.info('TrainingPeaks to intervals.icu Sync');
    log.info('═'.repeat(60));
    log.info(`Week: ${monday}`);
    log.info(`Dry Run: ${options['dry-run'] ? 'Yes' : 'No'}`);
    if (options.file) {
      log.info(`File: ${options.file}`);
    }
    log.info('═'.repeat(60) + '\n');

    // Create intervals.icu client
    const client = await createClientFromConfig();

    // Run sync
    const result = await syncWeek(client, {
      weekStartDate: monday,
      isDryRun: options['dry-run'],
      autoUpdate: options['auto-update'],
      filePath: options.file,
    });

    // Exit with error code if there were failures
    if (result.failed.length > 0) {
      log.error(`\nSync completed with ${result.failed.length} failures`);
      process.exit(1);
    }

    log.info('\n✓ Sync completed successfully!');
    process.exit(0);
  } catch (error) {
    if (error instanceof IntervalsApiError) {
      log.error(`\nintervals.icu API Error:`);
      log.error(`  Status: ${error.status}`);
      log.error(`  Message: ${error.message}`);

      if (error.isUnauthorized()) {
        log.error(`\nPlease check your intervals.icu credentials in config/intervals.json`);
      }
    } else if (error instanceof Error) {
      log.error(`\nSync failed: ${error.message}`);
    } else {
      log.error('Unexpected error', { error: String(error) });
    }

    process.exit(1);
  }
}

// Run main function
void main();

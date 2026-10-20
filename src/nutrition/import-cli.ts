#!/usr/bin/env tsx
/**
 * Fitatu CSV Import CLI
 *
 * Imports nutrition data from Fitatu CSV exports.
 *
 * Usage:
 *   npm run fitatu:import -- --file path/to/fitatu-export.csv
 *   npm run fitatu:import -- --file export.csv --date 2026-01-20
 *   npm run fitatu:import -- --file export.csv --week current
 */

import { parseArgs } from 'node:util';
import { readFileSync, existsSync } from 'fs';
import { parseFitatuCsv, createWeeklyNutrition, groupByWeek } from './fitatu-parser.js';
import { FileSystemNutritionRepository } from './nutrition-repository.js';
import { calculateMondayFromOptions, type BaseWeekOptions } from '../utils/cli-helpers.js';
import { formatDate, addDays } from '../utils/date-helpers.js';
import { TIME } from '../utils/constants.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger({ module: 'fitatu-import' });

/**
 * CLI Options for import command
 */
interface ImportCliOptions extends BaseWeekOptions {
  file?: string;
  help?: boolean;
}

/**
 * Parse command line arguments
 */
function parseCliArgs(): ImportCliOptions {
  try {
    const { values } = parseArgs({
      options: {
        file: {
          type: 'string',
          short: 'f',
        },
        date: {
          type: 'string',
          short: 'd',
        },
        week: {
          type: 'string',
          short: 'w',
        },
        help: {
          type: 'boolean',
          short: 'h',
        },
      },
      allowPositionals: false,
    });

    return values as ImportCliOptions;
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
Fitatu CSV Import

Imports nutrition data from Fitatu CSV exports into the health assistant.

Usage:
  npm run fitatu:import -- --file <path> [options]

Options:
  -f, --file <path>         Path to Fitatu CSV export file (required)
  -d, --date <YYYY-MM-DD>   Real local calendar date (selects its Monday–Sunday week)
  -w, --week <last|current|N> Nonnegative whole weeks ago (0 = current)
  -h, --help                Show this help

Dates and relative weeks use the process local timezone (TZ).
Without a selector, imports every represented week.

Examples:
  # Import from CSV file (imports every represented week)
  npm run fitatu:import -- --file ~/Downloads/fitatu-export.csv

  # Import for specific week
  npm run fitatu:import -- --file export.csv --date 2026-01-20

  # Import for current week
  npm run fitatu:import -- --file export.csv --week current

  # Import for last week
  npm run fitatu:import -- --file export.csv --week last

CSV Format:
  Fitatu exports use semicolon delimiter and Polish column names:
  Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
  27.01.2026;Śniadanie;Owsianka;450;15;65;12;8

Output:
  Data is saved to: data/nutrition/logs/<weekStart>_nutrition.json
`);
}

/**
 * Format macro totals for display
 */
function formatMacros(totals: {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g?: number;
}): string {
  const parts = [
    `${totals.calories} kcal`,
    `P: ${totals.protein_g}g`,
    `C: ${totals.carbs_g}g`,
    `F: ${totals.fat_g}g`,
  ];
  if (totals.fiber_g !== undefined) {
    parts.push(`Fiber: ${totals.fiber_g}g`);
  }
  return parts.join(' | ');
}

/**
 * Main execution function
 */
function main(): void {
  const options = parseCliArgs();

  // Show help if requested
  if (options.help) {
    showHelp();
    process.exit(0);
  }

  // Validate file option
  if (!options.file) {
    log.error('Error: --file option is required');
    showHelp();
    process.exit(1);
  }

  // Check file exists
  if (!existsSync(options.file)) {
    log.error(`Error: File not found: ${options.file}`);
    process.exit(1);
  }

  try {
    log.info('═'.repeat(60));
    log.info('Fitatu CSV Import');
    log.info('═'.repeat(60));
    log.info(`File: ${options.file}`);
    log.info('');

    // Read CSV file
    const csvContent = readFileSync(options.file, 'utf-8');
    log.info(`Read ${csvContent.length} bytes from file`);

    // Parse CSV
    const parseResult = parseFitatuCsv(csvContent);

    log.info('');
    log.info('Parse Results:');
    log.info(`  Entries parsed: ${parseResult.parsed}`);
    log.info(`  Entries skipped: ${parseResult.skipped}`);

    if (parseResult.errors.length > 0) {
      log.warn('  Warnings:');
      for (const error of parseResult.errors.slice(0, 5)) {
        log.warn(`    - ${error}`);
      }
      if (parseResult.errors.length > 5) {
        log.warn(`    ... and ${parseResult.errors.length - 5} more`);
      }
    }

    if (parseResult.parsed === 0) {
      log.error('\nNo valid entries found in CSV file');
      process.exit(1);
    }

    const hasExplicitWeekSelection = options.date !== undefined || options.week !== undefined;
    const repository = new FileSystemNutritionRepository();

    if (hasExplicitWeekSelection) {
      const mondayDate = calculateMondayFromOptions(options);
      const weekStart = formatDate(mondayDate);
      const weekEnd = formatDate(addDays(mondayDate, TIME.SUNDAY_OFFSET));

      const selectedEntries = parseResult.entries.filter(
        (entry) => entry.date >= weekStart && entry.date <= weekEnd
      );
      const excludedEntries = parseResult.entries.filter(
        (entry) => entry.date < weekStart || entry.date > weekEnd
      );

      log.info('');
      log.info(`Week: ${weekStart} to ${weekEnd}`);
      if (excludedEntries.length > 0) {
        log.info(
          `Excluded by selection: ${excludedEntries.length} valid entries outside ${weekStart} to ${weekEnd}`
        );
      }

      const weeklyNutrition = createWeeklyNutrition(selectedEntries, weekStart, weekEnd);

      if (weeklyNutrition.totalMeals === 0) {
        log.error(
          `No valid entries for selected week ${weekStart} to ${weekEnd}. Check --date/--week or export that week. Existing intake was not changed.`
        );
        process.exit(1);
      }

      log.info('');
      log.info('Weekly Summary:');
      log.info(`  Days with data: ${weeklyNutrition.days.length}`);
      log.info(`  Total meals: ${weeklyNutrition.totalMeals}`);
      log.info(`  Daily averages: ${formatMacros(weeklyNutrition.averages)}`);

      if (weeklyNutrition.days.length > 0) {
        log.info('');
        log.info('Daily Breakdown:');
        for (const day of weeklyNutrition.days) {
          log.info(`  ${day.date}: ${day.mealCount} meals | ${formatMacros(day.totals)}`);
        }
      }

      if (repository.exists(weekStart)) {
        log.warn(`\nExisting data found for week ${weekStart}, will be overwritten`);
      }

      const savedPath = repository.save(weeklyNutrition);

      log.info('');
      log.info('═'.repeat(60));
      log.info(`✓ Import complete! Data saved to: ${savedPath}`);
      log.info('═'.repeat(60));

      process.exit(0);
    }

    // Default mode: import every represented week from CSV
    if (parseResult.dateRange) {
      log.info(
        `  Date range in CSV: ${parseResult.dateRange.oldest} to ${parseResult.dateRange.newest}`
      );
    }

    const weekGroups = Array.from(groupByWeek(parseResult.entries).values()).sort((a, b) =>
      a.weekStart.localeCompare(b.weekStart)
    );

    log.info(`  Represented weeks: ${weekGroups.length}`);

    const savedPaths: string[] = [];

    for (const group of weekGroups) {
      const weeklyNutrition = createWeeklyNutrition(group.entries, group.weekStart, group.weekEnd);

      log.info('');
      log.info(`Week: ${weeklyNutrition.weekStart} to ${weeklyNutrition.weekEnd}`);
      log.info('Weekly Summary:');
      log.info(`  Days with data: ${weeklyNutrition.days.length}`);
      log.info(`  Total meals: ${weeklyNutrition.totalMeals}`);
      log.info(`  Daily averages: ${formatMacros(weeklyNutrition.averages)}`);

      if (weeklyNutrition.days.length > 0) {
        log.info('');
        log.info('Daily Breakdown:');
        for (const day of weeklyNutrition.days) {
          log.info(`  ${day.date}: ${day.mealCount} meals | ${formatMacros(day.totals)}`);
        }
      }

      if (repository.exists(weeklyNutrition.weekStart)) {
        log.warn(
          `\nExisting data found for week ${weeklyNutrition.weekStart}, will be overwritten`
        );
      }

      const savedPath = repository.save(weeklyNutrition);
      savedPaths.push(savedPath);
    }

    log.info('');
    log.info('═'.repeat(60));
    if (savedPaths.length === 1) {
      log.info(`✓ Import complete! Data saved to: ${savedPaths[0]}`);
    } else {
      log.info(`✓ Import complete! Saved ${savedPaths.length} represented weeks:`);
      for (const savedPath of savedPaths) {
        log.info(`  - ${savedPath}`);
      }
    }
    log.info('═'.repeat(60));

    process.exit(0);
  } catch (error) {
    if (error instanceof Error) {
      log.error(`\nImport failed: ${error.message}`);
    } else {
      log.error('Unexpected error', { error: String(error) });
    }
    process.exit(1);
  }
}

// Run main function
main();

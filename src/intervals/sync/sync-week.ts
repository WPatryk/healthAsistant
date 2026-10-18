/**
 * TrainingPeaks to intervals.icu Weekly Sync Engine
 *
 * Orchestrates the synchronization of planned workouts from TrainingPeaks
 * to intervals.icu calendar.
 *
 * Features:
 * - Forward-looking sync (current week, primarily upcoming days)
 * - Idempotent (safe to re-run without creating duplicates)
 * - Interactive conflict resolution
 * - Preserves user edits in intervals.icu
 * - Skips completed workouts automatically
 * - Continues on error (partial success)
 */

import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { IntervalsApiClient } from '../../clients/intervals-client.js';
import {
  TrainingPeaksWorkout,
  SyncOptions,
  SyncResult,
  EventData,
} from '../../types/intervals-types.js';
import { PATHS } from '../../utils/config.js';
import { getWeekDates, formatDate } from '../../utils/date-helpers.js';
import { mapTrainingPeaksToIntervals, generateExternalId, MANAGED_TAGS } from './mapper.js';
import { findMatchingEvent, isCompletedWorkout, areEventsIdentical } from './conflict-resolver.js';
import { askUserForConflictResolution } from './interactive.js';
import { logger } from '../../utils/logger.js';

/**
 * Trainer plan data structure (from TrainingPeaks scraper)
 */
interface TrainerPlan {
  source: string;
  week_start_date: string;
  week_end_date: string;
  workouts: TrainingPeaksWorkout[];
  note?: string;
}

/**
 * Load trainer plan from JSON file
 *
 * Looks for file in data/training/plans/ directory with format:
 * trainer-plan-{YYYY-MM-DD}.json
 *
 * @param mondayDate Monday date (YYYY-MM-DD) or custom file path
 * @returns Trainer plan data
 * @throws Error if file not found or invalid JSON
 *
 * @example
 * const plan = loadTrainerPlan("2026-01-13");
 * // Loads data/training/plans/trainer-plan-2026-01-13.json
 */
function loadTrainerPlan(mondayDateOrPath: string): TrainerPlan {
  let filePath: string;

  // Check if it's a custom file path or a date
  if (mondayDateOrPath.includes('/') || mondayDateOrPath.includes('\\')) {
    filePath = mondayDateOrPath;
  } else {
    filePath = resolve(PATHS.TRAINING_PLANS_DIR, `trainer-plan-${mondayDateOrPath}.json`);
  }

  if (!existsSync(filePath)) {
    throw new Error(
      `Trainer plan file not found: ${filePath}\n\n` +
        `Please run the TrainingPeaks scraper first:\n` +
        `npm run scrape -- --date ${mondayDateOrPath}`
    );
  }

  try {
    const fileContent = readFileSync(filePath, 'utf-8');
    const plan = JSON.parse(fileContent) as TrainerPlan;

    // Validate basic structure
    if (!plan.workouts || !Array.isArray(plan.workouts)) {
      throw new Error(`Invalid trainer plan file: missing 'workouts' array`);
    }

    return plan;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Invalid JSON in trainer plan file: ${filePath}`);
    }
    throw error;
  }
}

/**
 * Sync TrainingPeaks week to intervals.icu
 *
 * Main orchestration function that:
 * 1. Loads trainer plan from JSON
 * 2. Fetches existing events from intervals.icu
 * 3. Processes each workout with conflict detection
 * 4. Creates/updates/skips events based on strategy
 * 5. Returns detailed sync results
 *
 * @param client intervals.icu API client
 * @param options Sync configuration options
 * @returns Sync results summary
 *
 * @example
 * const client = new IntervalsApiClient(config);
 * const result = await syncWeek(client, {
 *   weekStartDate: "2026-01-13",
 *   isDryRun: false
 * });
 * console.log(`Created: ${result.created.length}, Skipped: ${result.skipped.length}`);
 */
export async function syncWeek(
  client: IntervalsApiClient,
  options: SyncOptions
): Promise<SyncResult> {
  const { weekStartDate, isDryRun = false, autoSkipCompleted = true, autoUpdate = false } = options;

  logger.info(`\nSyncing week: ${weekStartDate}`);
  if (isDryRun) {
    logger.info('DRY RUN - No changes will be made\n');
  }

  // Calculate week range (Monday-Sunday)
  const weekDates = getWeekDates(weekStartDate);
  const monday = formatDate(weekDates[0]);
  const sunday = formatDate(weekDates[6]);

  // Load TrainingPeaks plan
  logger.info(`Loading trainer plan for week ${monday}...`);
  const trainerPlan = loadTrainerPlan(options.filePath || monday);

  if (!trainerPlan || trainerPlan.workouts.length === 0) {
    throw new Error(`No trainer plan found for week ${monday}`);
  }

  logger.info(`Found ${trainerPlan.workouts.length} workouts in trainer plan`);

  // Fetch existing events from intervals.icu
  logger.info(`Fetching existing events from intervals.icu...`);
  const existingEvents = await client.getEvents(monday, sunday);
  logger.info(`Found ${existingEvents.length} existing events\n`);

  // Initialize result
  const result: SyncResult = {
    week_start: monday,
    week_end: sunday,
    created: [],
    updated: [],
    skipped: [],
    failed: [],
    conflicts: [],
  };

  // Group workouts by date for proper ordering
  const workoutsByDate = new Map<string, TrainingPeaksWorkout[]>();
  for (const workout of trainerPlan.workouts) {
    if (!workoutsByDate.has(workout.date)) {
      workoutsByDate.set(workout.date, []);
    }
    workoutsByDate.get(workout.date)!.push(workout);
  }

  // Process each day's workouts
  for (const [, workouts] of workoutsByDate.entries()) {
    for (let i = 0; i < workouts.length; i++) {
      const workout = workouts[i];

      try {
        await processWorkout(
          client,
          workout,
          i,
          existingEvents,
          result,
          isDryRun,
          autoSkipCompleted,
          autoUpdate
        );
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        result.failed.push({
          workout,
          error: errorMessage,
        });
        logger.error(`Failed to sync ${workout.date} ${workout.description}: ${errorMessage}`);
      }
    }
  }

  // Print summary
  printSyncSummary(result, isDryRun);

  return result;
}

/**
 * Process a single workout
 *
 * Handles the full workflow for one workout:
 * - Generate external_id
 * - Find matching event (if exists)
 * - Skip if completed
 * - Check if identical
 * - Resolve conflicts interactively
 * - Create/update/skip as appropriate
 *
 * @param client intervals.icu API client
 * @param workout Workout to process
 * @param index Workout index for the day
 * @param existingEvents All existing events in date range
 * @param result Result accumulator (mutated)
 * @param isDryRun Whether this is a dry run
 * @param autoSkipCompleted Whether to auto-skip completed workouts
 * @param autoUpdate Whether to auto-update conflicts without prompting
 *
 * @private
 */
async function processWorkout(
  client: IntervalsApiClient,
  workout: TrainingPeaksWorkout,
  index: number,
  existingEvents: EventData[],
  result: SyncResult,
  isDryRun: boolean,
  autoSkipCompleted: boolean,
  autoUpdate: boolean
): Promise<void> {
  // Generate external_id for tracking
  const externalId = generateExternalId(workout.date, index);

  // Find matching event
  const matchingEvent = findMatchingEvent(workout, existingEvents, externalId);

  // Skip completed workouts
  if (matchingEvent && autoSkipCompleted && isCompletedWorkout(matchingEvent)) {
    result.skipped.push({
      workout,
      reason: 'Already completed (has activity data)',
    });
    logger.info(`⊘ ${workout.date}: ${workout.description} (completed - skipping)`);
    return;
  }

  // Map workout to intervals.icu format
  const eventRequest = mapTrainingPeaksToIntervals(workout, index);

  // No matching event - CREATE
  if (!matchingEvent) {
    if (isDryRun) {
      logger.info(
        `✓ Would CREATE: ${workout.date} - ${eventRequest.name} (${workout.duration_minutes} min)`
      );
      // Add placeholder to result for accurate counting in dry run
      result.created.push({
        id: 'dry-run',
        athlete_id: 'dry-run',
        start_date_local: eventRequest.start_date_local,
        category: 'WORKOUT',
        type: eventRequest.type,
        name: eventRequest.name,
      } as EventData);
    } else {
      const created = await client.createEvent(eventRequest);
      result.created.push(created);
      logger.info(`✓ Created: ${workout.date} - ${eventRequest.name}`);
    }
    return;
  }

  // Matching event found - check if identical (including name and type)
  if (areEventsIdentical(eventRequest, matchingEvent)) {
    result.skipped.push({
      workout,
      reason: 'Identical to existing event',
    });
    logger.info(`⊘ ${workout.date}: ${workout.description} (already exists - identical)`);
    return;
  }

  // Conflict detected - ask user (unless dry run or auto-update)
  if (!isDryRun) {
    const resolution = autoUpdate
      ? 'update'
      : await askUserForConflictResolution(workout, matchingEvent);

    if (resolution === 'keep_existing') {
      result.skipped.push({
        workout,
        reason: 'User chose to keep existing event',
      });
      logger.info(`⊘ ${workout.date}: Keeping existing event`);
    } else if (resolution === 'update') {
      const updated = await client.updateEvent(matchingEvent.id, {
        ...eventRequest,
        description: eventRequest.description ?? '',
        tags: [
          ...(eventRequest.tags ?? []),
          ...(matchingEvent.tags?.filter((tag) => !MANAGED_TAGS.includes(tag)) ?? []),
        ],
      });
      result.updated.push(updated);
      logger.info(`✓ Updated: ${workout.date} - ${eventRequest.name}`);
    } else if (resolution === 'create_new') {
      const created = await client.createEvent(eventRequest);
      result.created.push(created);
      logger.info(`✓ Created new: ${workout.date} - ${eventRequest.name}`);
    }
  } else {
    logger.warn(`? Would ASK: ${workout.date} - Conflict with "${matchingEvent.name}"`);
    // In dry run, we can't predict user choice, so count as potential conflict
    result.conflicts.push({
      workout,
      existingEvent: matchingEvent,
      userChoice: 'pending',
    });
  }
}

/**
 * Print sync summary
 *
 * Displays a formatted summary of sync results including:
 * - Counts of created/updated/skipped/failed events
 * - Details of any failures
 *
 * @param result Sync results
 * @param isDryRun Whether this was a dry run
 *
 * @private
 */
function printSyncSummary(result: SyncResult, isDryRun: boolean): void {
  const prefix = isDryRun ? 'Would have' : 'Completed';

  console.log('\n' + '═'.repeat(60));
  console.log(`Sync Summary (${result.week_start} to ${result.week_end})`);
  console.log('═'.repeat(60));
  console.log(`${prefix} created:  ${result.created.length} events`);
  console.log(`${prefix} updated:  ${result.updated.length} events`);
  console.log(`Skipped:           ${result.skipped.length} events`);
  if (isDryRun && result.conflicts.length > 0) {
    console.log(`Conflicts:         ${result.conflicts.length} events (would require user input)`);
  }
  console.log(`Failed:            ${result.failed.length} events`);
  console.log('═'.repeat(60) + '\n');

  if (result.failed.length > 0) {
    console.log('Failures:');
    for (const failure of result.failed) {
      console.log(`  ✗ ${failure.workout.date} ${failure.workout.description}: ${failure.error}`);
    }
    console.log();
  }
}

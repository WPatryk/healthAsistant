/**
 * Interactive Conflict Resolution
 *
 * Provides user prompts for resolving conflicts when syncing workouts
 * from TrainingPeaks to intervals.icu.
 *
 * Conflicts occur when:
 * - An event already exists on the same date with similar name
 * - User may have manually created the event
 * - Existing event may contain user modifications
 */

import readline from 'readline';
import { TrainingPeaksWorkout, EventData } from '../../types/intervals-types.js';

/**
 * Ask user how to resolve a conflict between TrainingPeaks workout
 * and existing intervals.icu event
 *
 * Displays:
 * - Both versions side-by-side (TrainingPeaks vs intervals.icu)
 * - Key differences (name, duration, type)
 * - Three resolution options
 *
 * User choices:
 * 1. Keep existing event - Skip syncing this workout, preserve user's version
 * 2. Update existing event - Overwrite with TrainingPeaks data
 * 3. Create new event - Keep both (results in duplicate events on same day)
 *
 * @param workout TrainingPeaks workout that caused the conflict
 * @param existingEvent intervals.icu event that already exists
 * @returns User's choice: 'keep_existing' | 'update' | 'create_new'
 *
 * @example
 * const choice = await askUserForConflictResolution(workout, event);
 * if (choice === 'keep_existing') {
 *   console.log("Skipping sync for this workout");
 * }
 */
export async function askUserForConflictResolution(
  workout: TrainingPeaksWorkout,
  existingEvent: EventData
): Promise<'keep_existing' | 'update' | 'create_new'> {
  console.log('\n' + '─'.repeat(60));
  console.log('⚠️  CONFLICT DETECTED');
  console.log('─'.repeat(60));
  console.log(`Date: ${workout.date} (${workout.day})`);
  console.log();

  // Display TrainingPeaks workout
  console.log('TrainingPeaks Workout:');
  console.log(`  Name: ${workout.description?.split('\n')[0] || 'N/A'}`);
  console.log(`  Duration: ${workout.duration_minutes || 'N/A'} min`);
  console.log(`  Type: ${workout.discipline || 'N/A'}`);

  console.log();

  // Display existing intervals.icu event
  console.log('Existing intervals.icu Event:');
  console.log(`  Name: ${existingEvent.name || 'N/A'}`);
  const existingDuration = existingEvent.moving_time
    ? Math.round(existingEvent.moving_time / 60)
    : 'N/A';
  console.log(`  Duration: ${existingDuration} min`);
  console.log(`  Type: ${existingEvent.type || 'N/A'}`);

  console.log('─'.repeat(60));
  console.log();

  // Display options
  console.log('What would you like to do?');
  console.log('  1) Keep existing event (skip this sync)');
  console.log('  2) Update existing event with TrainingPeaks data');
  console.log('  3) Create new event (keep both)');
  console.log();

  // Get user input
  const answer = await askQuestion('Enter choice (1/2/3): ');

  switch (answer.trim()) {
    case '1':
      return 'keep_existing';
    case '2':
      return 'update';
    case '3':
      return 'create_new';
    default:
      console.log('Invalid choice, defaulting to keep existing event');
      return 'keep_existing';
  }
}

/**
 * Helper to ask a question and get user input
 *
 * Uses readline interface to prompt user for input and wait for response.
 *
 * @param question Question to display to user
 * @returns User's input as a string
 *
 * @private
 */
function askQuestion(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

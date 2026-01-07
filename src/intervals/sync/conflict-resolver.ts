/**
 * Conflict Resolution Logic
 *
 * Handles matching TrainingPeaks workouts to existing intervals.icu events
 * and determining conflict resolution strategies.
 *
 * Matching Priority:
 * 1. external_id (highest priority - ensures idempotency)
 * 2. date + name (case-insensitive)
 * 3. date + order (for multiple workouts on same day)
 */

import { TrainingPeaksWorkout, EventData } from '../../types/intervals-types.js';

/**
 * Find matching event for a TrainingPeaks workout
 *
 * Uses multi-level matching strategy to find if this workout already exists
 * in intervals.icu calendar:
 *
 * Priority 1: Match by external_id (e.g., "tp-sync-2026-01-13-am")
 * - Most reliable - ensures idempotency
 * - If found, this workout was already synced
 *
 * Priority 2: Match by date + name (case-insensitive)
 * - Finds manually created events with same name
 * - User may have already created this workout
 *
 * Priority 3: Match by date + order (index)
 * - Fallback for when multiple workouts exist on same day
 * - Assumes workouts are in same order as TrainingPeaks
 *
 * @param workout TrainingPeaks workout to match
 * @param workoutIndex Index of this workout on its date (0 = first, 1 = second, etc.)
 * @param existingEvents All events from intervals.icu for the date range
 * @param externalId Generated external_id for this workout
 * @returns Matching EventData if found, null otherwise
 *
 * @example
 * const match = findMatchingEvent(workout, 0, existingEvents, "tp-sync-2026-01-13-am");
 * if (match) {
 *   console.log("Workout already exists:", match.id);
 * }
 */
export function findMatchingEvent(
  workout: TrainingPeaksWorkout,
  workoutIndex: number,
  existingEvents: EventData[],
  externalId: string
): EventData | null {
  // Priority 1: Match by external_id
  const byExternalId = existingEvents.find((event) => event.external_id === externalId);
  if (byExternalId) {
    return byExternalId;
  }

  // Get events for the same date
  const sameDate = existingEvents.filter((event) =>
    event.start_date_local.startsWith(workout.date)
  );

  if (sameDate.length === 0) {
    return null;
  }

  // Priority 2: Match by date + name (case-insensitive)
  const workoutName = workout.description?.split('\n')[0]?.toLowerCase() || '';
  if (workoutName) {
    const byName = sameDate.find((event) => event.name?.toLowerCase() === workoutName);
    if (byName) {
      return byName;
    }
  }

  // Priority 3: Match by date + order (if multiple workouts same day)
  if (workoutIndex < sameDate.length) {
    return sameDate[workoutIndex];
  }

  return null;
}

/**
 * Check if event is a completed workout (has actual activity data)
 *
 * Completed workouts should NOT be modified or replaced, as they contain
 * real performance data recorded during the actual training session.
 *
 * Detection logic:
 * - Category is 'ACTIVITY' (not 'WORKOUT') → completed
 * - Has actual performance data (power, heart rate, etc.) → completed
 *
 * @param event intervals.icu event to check
 * @returns true if this is a completed workout with actual data
 *
 * @example
 * if (isCompletedWorkout(event)) {
 *   console.log("Skipping - already completed");
 * }
 */
export function isCompletedWorkout(event: EventData): boolean {
  // If category is ACTIVITY, it's completed
  if (event.category === 'ACTIVITY') {
    return true;
  }

  // For MVP, rely on category only
  // Future enhancement: Check for activity-specific data
  // (actual moving_time with performance metrics, power data, etc.)
  return false;
}

/**
 * Determine if two events are identical (no need to update)
 *
 * Compares key fields between TrainingPeaks workout and intervals.icu event
 * to determine if an update is necessary.
 *
 * Current comparison:
 * - Name (first line of description)
 * - Duration (moving_time in seconds)
 * - Type/Discipline (workout sport type)
 *
 * Future enhancements could compare:
 * - Full description
 * - Zones/intensity
 *
 * @param workout TrainingPeaks workout
 * @param event intervals.icu event
 * @param expectedType The expected intervals.icu type for this workout
 * @returns true if events are identical (no update needed)
 *
 * @example
 * if (areEventsIdentical(workout, event, 'Run')) {
 *   console.log("No changes needed - events are identical");
 * }
 */
export function areEventsIdentical(
  workout: TrainingPeaksWorkout,
  event: EventData,
  expectedType: string
): boolean {
  // Extract name from workout (first line of description)
  const workoutName = workout.description?.split('\n')[0] || '';

  // Convert workout duration to seconds
  const workoutDurationSec = workout.duration_minutes ? workout.duration_minutes * 60 : 0;

  // Compare name, duration, and type
  // Note: Exact match required - even minor differences should trigger conflict resolution
  return (
    event.name === workoutName &&
    event.moving_time === workoutDurationSec &&
    event.type === expectedType
  );
}

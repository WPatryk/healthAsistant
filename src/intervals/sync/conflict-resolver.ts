/**
 * Conflict Resolution Logic
 *
 * Handles matching TrainingPeaks workouts to existing intervals.icu events
 * and determining conflict resolution strategies.
 *
 * Matching Priority:
 * 1. external_id (highest priority - ensures idempotency)
 * 2. date + name (case-insensitive)
 */

import {
  TrainingPeaksWorkout,
  EventData,
  CreateEventRequest,
} from '../../types/intervals-types.js';
import { MANAGED_TAGS } from './mapper.js';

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
 * @param workout TrainingPeaks workout to match
 * @param existingEvents All events from intervals.icu for the date range
 * @param externalId Generated external_id for this workout
 * @returns Matching EventData if found, null otherwise
 *
 * @example
 * const match = findMatchingEvent(workout, existingEvents, "tp-sync-2026-01-13-am");
 * if (match) {
 *   console.log("Workout already exists:", match.id);
 * }
 */
export function findMatchingEvent(
  workout: TrainingPeaksWorkout,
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

/** Compare mapper-owned fields; personal tags and calendar metadata do not affect equality. */
export function areEventsIdentical(expected: CreateEventRequest, event: EventData): boolean {
  const managedTags = new Set(event.tags?.filter((tag) => MANAGED_TAGS.includes(tag)));
  const expectedTags = new Set(expected.tags);

  return (
    event.start_date_local === expected.start_date_local &&
    event.category === expected.category &&
    event.external_id === expected.external_id &&
    event.name === expected.name &&
    (event.moving_time ?? 0) === (expected.moving_time ?? 0) &&
    event.type === expected.type &&
    (event.description ?? '') === (expected.description ?? '') &&
    managedTags.size === expectedTags.size &&
    [...expectedTags].every((tag) => managedTags.has(tag))
  );
}

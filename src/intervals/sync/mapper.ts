/**
 * Data Transformation Layer: TrainingPeaks to intervals.icu Mapping
 *
 * Converts TrainingPeaks workout data to intervals.icu event format.
 * Handles discipline mapping, external ID generation, and field transformations.
 */

import { TrainingPeaksWorkout, CreateEventRequest } from '../../types/intervals-types.js';

/**
 * Discipline mapping from TrainingPeaks to intervals.icu
 *
 * Maps various TrainingPeaks discipline names (including user-specific terminology)
 * to standardized intervals.icu activity types.
 */
const DISCIPLINE_MAP: Record<string, string> = {
  // Standard mappings
  Run: 'Run',
  Running: 'Run',
  Bike: 'Ride',
  Cycling: 'Ride',
  'Indoor Cycling': 'Ride',
  Swim: 'Swim',
  'Lap Swimming': 'Swim',
  Swimming: 'Swim',
  Strength: 'WeightTraining',
  'Weight Training': 'WeightTraining',
  Yoga: 'Yoga',
  'Cross Training': 'Other',
  Rest: 'Rest',

  // User-specific (Polish coach terminology)
  Breathing: 'Other', // Breathing exercises
  'Teamowo 19:00 Agrykola/rozpiska': 'Run', // Team running
  Wolne: 'Other', // Polish: Free/Easy (generic)

  // Workout-specific titles (inferred from content)
  'Over-Unders': 'Ride', // Cycling workout
  '16x100 NN, RR, ćw': 'Swim', // Swimming workout
  'Las Bielański 8:00 lub urozmaicony teren samegu': 'Run', // Running location

  // Catch-all
  Other: 'Other',
};

/**
 * Generate external_id for tracking TrainingPeaks sync
 *
 * Format: tp-sync-{date}-{time-of-day}
 * - date: YYYY-MM-DD
 * - time-of-day: am (first workout), pm (second), workout-N (third+)
 *
 * This external_id is used for idempotency - events with the same external_id
 * will be detected and skipped on re-runs.
 *
 * @param date YYYY-MM-DD format
 * @param index Workout index for the day (0 = first workout, 1 = second, etc.)
 * @returns External ID string
 *
 * @example
 * generateExternalId('2026-01-13', 0) // "tp-sync-2026-01-13-am"
 * generateExternalId('2026-01-13', 1) // "tp-sync-2026-01-13-pm"
 * generateExternalId('2026-01-13', 2) // "tp-sync-2026-01-13-workout-2"
 */
export function generateExternalId(date: string, index: number): string {
  const timeOfDay = index === 0 ? 'am' : index === 1 ? 'pm' : `workout-${index}`;
  return `tp-sync-${date}-${timeOfDay}`;
}

/**
 * Generic/untitled workout patterns to detect
 * When the first line matches these, use second line as name instead
 */
const GENERIC_TITLE_PATTERNS = [/^untitled\s*workout$/i, /^workout$/i, /^new\s*workout$/i];

/**
 * Extract meaningful workout name from description
 *
 * If the first line is a generic title (e.g., "Untitled Workout"),
 * uses the second line as the name instead. This handles cases where
 * TrainingPeaks workouts have no title but have a useful description.
 *
 * @param description Full workout description (may contain newlines)
 * @param fallbackType Activity type to use if no name can be extracted
 * @returns Meaningful workout name
 *
 * @example
 * extractWorkoutName("Untitled Workout\n30' spokojnie", "Run")
 * // Returns "30' spokojnie"
 *
 * extractWorkoutName("Easy Run\n40 minutes", "Run")
 * // Returns "Easy Run"
 */
function extractWorkoutName(description: string | undefined, fallbackType: string): string {
  if (!description) {
    return `${fallbackType} Workout`;
  }

  const lines = description.split('\n').filter((line) => line.trim() !== '');

  if (lines.length === 0) {
    return `${fallbackType} Workout`;
  }

  const firstLine = lines[0].trim();

  // Check if first line is a generic title
  const isGenericTitle = GENERIC_TITLE_PATTERNS.some((pattern) => pattern.test(firstLine));

  if (isGenericTitle && lines.length > 1) {
    // Use second line as name
    return lines[1].trim();
  }

  return firstLine;
}

const ACTIVITY_TYPE_TAGS: Record<string, string> = {
  Run: 'run',
  Ride: 'bike',
  Swim: 'swim',
  WeightTraining: 'gym',
  Yoga: 'yoga',
  Rest: 'rest',
  Other: 'other',
};

export const MANAGED_TAGS = ['tp-sync', 'tt-coach-plan', ...Object.values(ACTIVITY_TYPE_TAGS)];

/**
 * Map intervals.icu activity type to simple tag format
 *
 * Converts intervals.icu types to lowercase simple tags for easy filtering.
 *
 * @param type intervals.icu activity type (e.g., "Run", "Ride", "WeightTraining")
 * @returns Simple lowercase tag (e.g., "run", "bike", "gym")
 */
function mapActivityTypeToTag(type: string): string {
  return ACTIVITY_TYPE_TAGS[type] || 'other';
}

/**
 * Map TrainingPeaks workout to intervals.icu event format
 *
 * Transforms a TrainingPeaks workout into the format required by intervals.icu API.
 * Handles:
 * - Discipline mapping
 * - Name extraction from description
 * - Duration conversion (minutes → seconds)
 * - Description assembly (main description + coach notes + zones)
 * - External ID generation for tracking
 * - Tag addition for identification
 *
 * @param workout TrainingPeaks workout data
 * @param index Workout index for the day (for external_id generation)
 * @returns intervals.icu event creation request
 *
 * @example
 * const workout = {
 *   day: "Monday",
 *   date: "2026-01-13",
 *   discipline: "Running",
 *   description: "Easy Run\n40 minutes at easy pace",
 *   duration_minutes: 40,
 *   trainer_notes: "Focus on form",
 *   zones: "Zone 2"
 * };
 * const event = mapTrainingPeaksToIntervals(workout, 0);
 * // Returns CreateEventRequest with type: "Run", moving_time: 2400, etc.
 */
export function mapTrainingPeaksToIntervals(
  workout: TrainingPeaksWorkout,
  index: number
): CreateEventRequest {
  // Map discipline to intervals.icu type
  const discipline = workout.discipline || 'Other';
  const type = DISCIPLINE_MAP[discipline] || 'Other';

  // Generate name from description
  const name = extractWorkoutName(workout.description, type);

  // Build description (combine all available info)
  const descriptionParts: string[] = [];

  if (workout.description) {
    descriptionParts.push(workout.description);
  }

  if (workout.trainer_notes) {
    descriptionParts.push(`\n**Coach Notes:**\n${workout.trainer_notes}`);
  }

  if (workout.zones) {
    descriptionParts.push(`\n**Zones:** ${workout.zones}`);
  }

  // Convert duration from minutes to seconds
  const moving_time = workout.duration_minutes ? workout.duration_minutes * 60 : undefined;

  // Format start_date_local (intervals.icu expects ISO format with time)
  // Default to midnight (00:00:00) for planned workouts
  const start_date_local = `${workout.date}T00:00:00`;

  // Generate external_id for tracking
  const external_id = generateExternalId(workout.date, index);

  // Build tags array
  const tags: string[] = ['tp-sync'];

  // Add coach-plan tag if workout has trainer notes
  if (workout.trainer_notes) {
    tags.push('tt-coach-plan');
  }

  // Add activity type tag
  tags.push(mapActivityTypeToTag(type));

  return {
    start_date_local,
    category: 'WORKOUT',
    type,
    name,
    description: descriptionParts.join('\n').trim() || undefined,
    moving_time,
    external_id,
    tags,
  };
}

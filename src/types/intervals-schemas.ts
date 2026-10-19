/**
 * Zod Validation Schemas for intervals.icu API
 *
 * Runtime validation schemas corresponding to TypeScript interfaces.
 * Provides type safety at runtime and validation of API responses.
 */

import { z } from 'zod';

/**
 * Configuration schema
 */
export const IntervalsConfigSchema = z.object({
  api_key: z.string().min(1, 'API key is required'),
  athlete_id: z.string().min(1, 'Athlete ID is required'),
  base_url: z.string().url('Base URL must be a valid URL'),
});

/**
 * Wellness data schema
 */
export const WellnessDataSchema = z
  .object({
    id: z.string(),
    athlete_id: z.string().optional(), // Not always returned by API
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
      .optional(), // Not always returned by API

    // Sleep metrics
    sleepSecs: z.number().nullable().optional(), // API can return null
    sleepScore: z.number().min(0).max(100).nullable().optional(),
    sleepQuality: z.number().nullable().optional(),
    avgSleepingHR: z.number().nullable().optional(),

    // Heart Rate Variability
    hrv: z.number().nullable().optional(),
    hrvRMSSD: z.number().nullable().optional(),
    hrvSDNN: z.number().nullable().optional(),

    // Heart Rate
    restingHR: z.number().nullable().optional(),

    // Readiness & Recovery
    readiness: z.number().nullable().optional(),

    // Body Metrics
    weight: z.number().nullable().optional(),
    spO2: z.number().min(0).max(100).nullable().optional(),
    systolicBP: z.number().nullable().optional(),
    diastolicBP: z.number().nullable().optional(),

    // Nutrition
    kcalConsumed: z.number().nullable().optional(),
    hydration: z.number().nullable().optional(),
    hydrationVolume: z.number().nullable().optional(),
    bloodGlucose: z.number().nullable().optional(),

    // Subjective Metrics
    soreness: z.number().nullable().optional(),
    fatigue: z.number().nullable().optional(),
    stress: z.number().nullable().optional(),
    mood: z.number().nullable().optional(),
    motivation: z.number().nullable().optional(),

    // Menstrual Cycle
    menstrualPhase: z.string().nullable().optional(), // API can return null
    menstrualPhasePredicted: z.string().nullable().optional(),

    // Lifestyle Context
    context_flags: z
      .object({
        alcohol: z.boolean().optional(),
        social_event: z.boolean().optional(),
        work_stress: z.boolean().optional(),
        illness_symptoms: z.boolean().optional(),
        travel: z.boolean().optional(),
        caffeine_late: z.boolean().optional(),
        poor_nutrition: z.boolean().optional(),
        environmental: z.boolean().optional(),
        medication: z.boolean().optional(),
        injury_pain: z.boolean().optional(),
      })
      .optional(),
    context_notes: z.string().optional(),

    // Custom fields
    customFields: z.record(z.union([z.string(), z.number(), z.boolean(), z.null()])).optional(),
  })
  .passthrough();

/**
 * Activity data schema (simplified - includes most common fields)
 */
export const ActivityDataSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform((val) => String(val)),
    athlete_id: z.string().optional(), // Not always returned by API
    start_date_local: z.string(),

    // Basic Info
    type: z.string(),
    name: z.string().optional(),
    description: z.string().nullable().optional(), // API can return null

    // Duration & Distance
    moving_time: z.number().nullable().optional(),
    elapsed_time: z.number().nullable().optional(),
    coasting_time: z.number().nullable().optional(), // API can return null
    distance: z.number().nullable().optional(), // API can return null

    // Power Metrics
    avg_watts: z.number().nullable().optional(),
    weighted_avg_watts: z.number().nullable().optional(),
    np: z.number().nullable().optional(),
    intensity: z.number().nullable().optional(),
    variability_index: z.number().nullable().optional(),
    efficiency_factor: z.number().nullable().optional(),

    // Heart Rate Metrics
    avg_hr: z.number().nullable().optional(),
    max_hr: z.number().nullable().optional(),
    hrr: z.number().nullable().optional(),

    // Training Load
    icu_training_load: z.number().nullable().optional(),
    trimp: z.number().nullable().optional(),
    atl: z.number().nullable().optional(),
    ctl: z.number().nullable().optional(),
    tsb: z.number().nullable().optional(),

    // Pace/Speed
    average_speed: z.number().nullable().optional(), // API can return null
    pace: z.number().nullable().optional(), // API can return null
    gap: z.number().nullable().optional(), // API can return null
    ngp: z.number().nullable().optional(), // API can return null

    // Cadence
    avg_cadence: z.number().nullable().optional(),

    // Elevation
    total_elevation_gain: z.number().nullable().optional(), // API can return null

    // Zones & Distribution
    pace_zone_distribution: z.array(z.number()).optional(),
    hr_zone_distribution: z.array(z.number()).optional(),
    power_zone_distribution: z.array(z.number()).optional(),

    // Streams
    stream_types: z.array(z.string()).optional(),
  })
  .passthrough();

/**
 * Event data schema
 */
export const EventDataSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform((val) => String(val)), // API can return number
    athlete_id: z.string(),
    start_date_local: z.string(),
    category: z.string(),
    type: z.string().nullable().optional(), // Run, Ride, Swim, WeightTraining, etc.
    name: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    load: z.number().nullable().optional(),
    distance: z.number().nullable().optional(),
    duration: z.number().nullable().optional(),
    moving_time: z.number().nullable().optional(), // Duration in seconds
    external_id: z.string().nullable().optional(), // For tracking TrainingPeaks sync
    tags: z.array(z.string()).nullable().optional(), // Event tags
    color: z.string().nullable().optional(), // Color (various formats from API)
    load_target: z.number().nullable().optional(), // Target TSS/load
  })
  .passthrough();

/**
 * Athlete data schema
 */
export const AthleteDataSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    email: z.string().email().optional(),
    created: z.string().optional(), // Not always returned by API
    premium: z.boolean().optional(),
    power_zones: z.array(z.number()).optional(),
    hr_zones: z.array(z.number()).optional(),
    pace_zones: z.array(z.number()).optional(),
    ftp: z.number().nullable().optional(),
    fthr: z.number().nullable().optional(),
    threshold_pace: z.number().nullable().optional(),
    weight: z.number().nullable().optional(), // API can return null
    max_hr: z.number().nullable().optional(),
    resting_hr: z.number().nullable().optional(),
    ctl: z.number().nullable().optional(),
    atl: z.number().nullable().optional(),
    tsb: z.number().nullable().optional(),
  })
  .passthrough();

// ============================================================================
// Event Creation & Sync Schemas
// ============================================================================

/**
 * Schema for creating a new event/planned workout
 */
export const CreateEventRequestSchema = z.object({
  start_date_local: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/),
  category: z.literal('WORKOUT'),
  type: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  moving_time: z.number().int().positive().optional(),
  distance: z.number().positive().optional(),
  load_target: z.number().positive().optional(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
  external_id: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

/**
 * Schema for updating an existing event
 */
export const UpdateEventRequestSchema = CreateEventRequestSchema.partial().extend({
  id: z.union([z.string(), z.number()]).transform((val) => String(val)), // API returns number
});

/**
 * Schema for sync options
 */
export const SyncOptionsSchema = z.object({
  weekStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  isDryRun: z.boolean().optional(),
  autoSkipCompleted: z.boolean().optional(),
  filePath: z.string().optional(),
});

/**
 * Schema for TrainingPeaks workout structure
 */
export const TrainingPeaksWorkoutSchema = z.object({
  day: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  discipline: z.string().optional(),
  type: z.string().optional(),
  duration_minutes: z.number().optional(),
  description: z.string().optional(),
  intensity: z.string().optional(),
  zones: z.string().nullable().optional(),
  trainer_notes: z.string().nullable().optional(),
});

/**
 * Export type inference from schemas
 */
export type IntervalsConfigValidated = z.infer<typeof IntervalsConfigSchema>;
export type WellnessDataValidated = z.infer<typeof WellnessDataSchema>;
export type ActivityDataValidated = z.infer<typeof ActivityDataSchema>;
export type EventDataValidated = z.infer<typeof EventDataSchema>;
export type AthleteDataValidated = z.infer<typeof AthleteDataSchema>;
export type CreateEventRequestValidated = z.infer<typeof CreateEventRequestSchema>;
export type UpdateEventRequestValidated = z.infer<typeof UpdateEventRequestSchema>;
export type SyncOptionsValidated = z.infer<typeof SyncOptionsSchema>;
export type TrainingPeaksWorkoutValidated = z.infer<typeof TrainingPeaksWorkoutSchema>;

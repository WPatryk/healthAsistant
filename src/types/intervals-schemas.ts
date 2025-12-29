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
export const WellnessDataSchema = z.object({
  id: z.string(),
  athlete_id: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),

  // Sleep metrics
  sleepSecs: z.number().optional(),
  sleepScore: z.number().min(0).max(100).optional(),
  sleepQuality: z.number().optional(),
  avgSleepingHR: z.number().optional(),

  // Heart Rate Variability
  hrv: z.number().optional(),
  hrvRMSSD: z.number().optional(),
  hrvSDNN: z.number().optional(),

  // Heart Rate
  restingHR: z.number().optional(),

  // Readiness & Recovery
  readiness: z.number().optional(),

  // Body Metrics
  weight: z.number().optional(),
  spO2: z.number().min(0).max(100).optional(),
  systolicBP: z.number().optional(),
  diastolicBP: z.number().optional(),

  // Nutrition
  kcalConsumed: z.number().optional(),
  hydration: z.number().optional(),
  hydrationVolume: z.number().optional(),
  bloodGlucose: z.number().optional(),

  // Subjective Metrics
  soreness: z.number().optional(),
  fatigue: z.number().optional(),
  stress: z.number().optional(),
  mood: z.number().optional(),
  motivation: z.number().optional(),

  // Menstrual Cycle
  menstrualPhase: z.string().optional(),
  menstrualPhasePredicted: z.string().optional(),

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
});

/**
 * Activity data schema (simplified - includes most common fields)
 */
export const ActivityDataSchema = z.object({
  id: z.string(),
  athlete_id: z.string(),
  start_date_local: z.string(),

  // Basic Info
  type: z.string(),
  name: z.string().optional(),
  description: z.string().optional(),

  // Duration & Distance
  moving_time: z.number().optional(),
  elapsed_time: z.number().optional(),
  coasting_time: z.number().optional(),
  distance: z.number().optional(),

  // Power Metrics
  avg_watts: z.number().optional(),
  weighted_avg_watts: z.number().optional(),
  np: z.number().optional(),
  intensity: z.number().optional(),
  variability_index: z.number().optional(),
  efficiency_factor: z.number().optional(),

  // Heart Rate Metrics
  avg_hr: z.number().optional(),
  max_hr: z.number().optional(),
  hrr: z.number().optional(),

  // Training Load
  icu_training_load: z.number().optional(),
  trimp: z.number().optional(),
  atl: z.number().optional(),
  ctl: z.number().optional(),
  tsb: z.number().optional(),

  // Pace/Speed
  average_speed: z.number().optional(),
  pace: z.number().optional(),
  gap: z.number().optional(),
  ngp: z.number().optional(),

  // Cadence
  avg_cadence: z.number().optional(),

  // Elevation
  total_elevation_gain: z.number().optional(),

  // Zones & Distribution
  pace_zone_distribution: z.array(z.number()).optional(),
  hr_zone_distribution: z.array(z.number()).optional(),
  power_zone_distribution: z.array(z.number()).optional(),

  // Streams
  stream_types: z.array(z.string()).optional(),
});

/**
 * Event data schema
 */
export const EventDataSchema = z.object({
  id: z.string(),
  athlete_id: z.string(),
  start_date_local: z.string(),
  category: z.string(),
  name: z.string().optional(),
  description: z.string().optional(),
  load: z.number().optional(),
  distance: z.number().optional(),
  duration: z.number().optional(),
});

/**
 * Athlete data schema
 */
export const AthleteDataSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email().optional(),
  created: z.string(),
  premium: z.boolean().optional(),
  power_zones: z.array(z.number()).optional(),
  hr_zones: z.array(z.number()).optional(),
  pace_zones: z.array(z.number()).optional(),
  ftp: z.number().optional(),
  fthr: z.number().optional(),
  threshold_pace: z.number().optional(),
  weight: z.number().optional(),
  max_hr: z.number().optional(),
  resting_hr: z.number().optional(),
  ctl: z.number().optional(),
  atl: z.number().optional(),
  tsb: z.number().optional(),
});

/**
 * Export type inference from schemas
 */
export type IntervalsConfigValidated = z.infer<typeof IntervalsConfigSchema>;
export type WellnessDataValidated = z.infer<typeof WellnessDataSchema>;
export type ActivityDataValidated = z.infer<typeof ActivityDataSchema>;
export type EventDataValidated = z.infer<typeof EventDataSchema>;
export type AthleteDataValidated = z.infer<typeof AthleteDataSchema>;

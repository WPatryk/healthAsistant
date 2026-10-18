/**
 * intervals.icu API TypeScript Interfaces
 *
 * Comprehensive type definitions for intervals.icu API integration
 * including wellness data, activity data, and weekly analysis aggregations.
 */

// ============================================================================
// Configuration Types
// ============================================================================

export interface IntervalsConfig {
  api_key: string;
  athlete_id: string;
  base_url: string;
}

// ============================================================================
// Wellness Data Types
// ============================================================================

export interface WellnessData {
  id: string;
  athlete_id?: string; // Not always returned by API
  date?: string; // YYYY-MM-DD format - Not always returned by API

  // Sleep metrics
  sleepSecs?: number | null; // Sleep duration in seconds - API can return null
  sleepScore?: number | null; // Sleep score (0-100)
  sleepQuality?: number | null; // Sleep quality rating
  avgSleepingHR?: number | null; // Average heart rate during sleep

  // Heart Rate Variability
  hrv?: number | null; // Legacy HRV field (rMSSD)
  hrvRMSSD?: number | null; // HRV rMSSD (root mean square of successive differences)
  hrvSDNN?: number | null; // HRV SDNN (standard deviation of NN intervals)

  // Heart Rate
  restingHR?: number | null; // Resting heart rate

  // Readiness & Recovery
  readiness?: number | null; // Overall readiness score

  // Body Metrics
  weight?: number | null; // Weight in kg - API can return null
  spO2?: number | null; // Blood oxygen saturation
  systolicBP?: number | null; // Systolic blood pressure
  diastolicBP?: number | null; // Diastolic blood pressure

  // Nutrition
  kcalConsumed?: number | null; // Calories consumed
  hydration?: number | null; // Hydration rating
  hydrationVolume?: number | null; // Hydration volume in liters
  bloodGlucose?: number | null; // Blood glucose level

  // Subjective Metrics (typically 1-10 scale)
  soreness?: number | null;
  fatigue?: number | null;
  stress?: number | null;
  mood?: number | null;
  motivation?: number | null;

  // Menstrual Cycle
  menstrualPhase?: string | null; // API can return null
  menstrualPhasePredicted?: string | null;

  // Lifestyle Context (for accurate recovery analysis)
  context_flags?: {
    alcohol?: boolean; // Alcohol consumption
    social_event?: boolean; // Late night / party / social activity
    work_stress?: boolean; // Elevated work or personal stress
    illness_symptoms?: boolean; // Cold, flu, or other illness symptoms
    travel?: boolean; // Travel, jet lag, time zone changes
    caffeine_late?: boolean; // Caffeine consumption after 2 PM
    poor_nutrition?: boolean; // Significantly off nutrition plan
    environmental?: boolean; // Extreme heat, cold, altitude, pollution
    medication?: boolean; // New medication or changes
    injury_pain?: boolean; // Non-training related pain or injury
  };
  context_notes?: string; // Free-form notes about context (e.g., "Wedding, 3 drinks, bed at 2am")

  // Custom fields (user-defined wellness metrics)
  // Using Record type for better type safety than 'any'
  customFields?: Record<string, string | number | boolean | null>;
}

// ============================================================================
// Activity Data Types
// ============================================================================

export interface ActivityData {
  id: string;
  athlete_id?: string; // Not always returned by API
  start_date_local: string; // ISO 8601 format

  // Basic Info
  type: string; // Ride, Run, Swim, WeightTraining, etc.
  name?: string;
  description?: string | null; // API can return null

  // Duration & Distance
  moving_time?: number | null; // Moving time in seconds
  elapsed_time?: number | null; // Total elapsed time in seconds
  coasting_time?: number | null; // Coasting time in seconds - API can return null
  distance?: number | null; // Distance in meters - API can return null

  // Power Metrics (cycling)
  avg_watts?: number | null; // Average power (includes zeros)
  weighted_avg_watts?: number | null; // Weighted average power
  np?: number | null; // Normalized Power (NP)
  intensity?: number | null; // Intensity Factor (IF) = NP/FTP
  variability_index?: number | null; // VI = NP / avg watts
  efficiency_factor?: number | null; // EF = NP / avg HR

  // Heart Rate Metrics
  avg_hr?: number | null; // Average heart rate
  max_hr?: number | null; // Maximum heart rate
  hrr?: number | null; // Heart rate reserve percentage

  // Training Load
  icu_training_load?: number | null; // intervals.icu training load (TSS equivalent)
  trimp?: number | null; // Training Impulse
  atl?: number | null; // Acute Training Load (Fatigue)
  ctl?: number | null; // Chronic Training Load (Fitness)
  tsb?: number | null; // Training Stress Balance (Form)

  // Pace/Speed (running/swimming)
  average_speed?: number | null; // m/s - API can return null
  pace?: number | null; // seconds per km - API can return null
  gap?: number | null; // Grade Adjusted Pace - API can return null
  ngp?: number | null; // Normalized Graded Pace - API can return null

  // Cadence
  avg_cadence?: number | null;

  // Elevation (outdoor activities)
  total_elevation_gain?: number | null; // meters - API can return null

  // Zones & Distribution
  pace_zone_distribution?: number[]; // Time in each pace zone
  hr_zone_distribution?: number[]; // Time in each HR zone
  power_zone_distribution?: number[]; // Time in each power zone

  // Intervals & Laps
  intervals?: ActivityInterval[];
  laps?: ActivityLap[];

  // Streams (second-by-second data)
  stream_types?: string[]; // Available streams: watts, heartrate, cadence, etc.
  streams?: ActivityStreams;

  // Other
  calories?: number;
  average_temp?: number;
  trainer?: boolean; // Indoor trainer
  commute?: boolean;
  flagged?: boolean;

  // Custom fields (user-defined activity metrics)
  // Using Record type for better type safety than 'any'
  customFields?: Record<string, string | number | boolean | null>;
}

export interface ActivityInterval {
  id: string;
  type: string;
  start_index: number;
  end_index: number;
  average_watts?: number;
  average_hr?: number;
  average_cadence?: number;
  average_speed?: number;
}

export interface ActivityLap {
  start_index: number;
  end_index: number;
  moving_time: number;
  distance?: number;
  average_watts?: number;
  average_hr?: number;
  average_speed?: number;
}

export interface ActivityStreams {
  time?: number[]; // seconds
  watts?: number[];
  heartrate?: number[];
  cadence?: number[];
  velocity_smooth?: number[]; // m/s
  altitude?: number[];
  distance?: number[];
  lat_lng?: [number, number][];
  temp?: number[];

  // Allow additional stream types with number arrays
  [key: string]: number[] | [number, number][] | undefined;
}

// ============================================================================
// Event and Athlete Types
// ============================================================================

export interface EventData {
  id: string;
  athlete_id: string;
  start_date_local: string;
  category: string;
  type?: string | null; // Run, Ride, Swim, WeightTraining, etc.
  name?: string | null;
  description?: string | null;
  workout_doc?: WorkoutDoc;
  load?: number | null;
  distance?: number | null;
  duration?: number | null;
  moving_time?: number | null; // Duration in seconds
  external_id?: string | null; // For tracking TrainingPeaks sync
  tags?: string[] | null; // Event tags (e.g., "tp-sync", "tt-coach-plan", "run")
  color?: string | null; // Hex color code (e.g., "#4CAF50")
  load_target?: number | null; // Target TSS/load
}

export interface WorkoutDoc {
  steps?: WorkoutStep[];
  description?: string;
}

export interface WorkoutStep {
  text?: string;
  duration?: number;
  distance?: number;
  power?: number;
  pace?: number;
  hr?: number;
}

export interface AthleteData {
  id: string;
  name: string;
  email?: string;
  created?: string; // Not always returned by API
  premium?: boolean;
  power_zones?: number[];
  hr_zones?: number[];
  pace_zones?: number[];
  ftp?: number | null;
  fthr?: number | null;
  threshold_pace?: number | null;
  weight?: number | null; // API can return null
  max_hr?: number | null;
  resting_hr?: number | null;
  ctl?: number | null;
  atl?: number | null;
  tsb?: number | null;
}

// ============================================================================
// Event Creation & Sync Types
// ============================================================================

export interface CreateEventRequest {
  start_date_local: string; // YYYY-MM-DDTHH:mm:ss (e.g., "2026-01-13T00:00:00")
  category: 'WORKOUT';
  type: string; // Run, Ride, Swim, WeightTraining, etc.
  name: string;
  description?: string;
  moving_time?: number; // Duration in seconds
  distance?: number; // Distance in meters
  load_target?: number; // Target TSS/load
  color?: string; // Hex color code (e.g., "#4CAF50")
  external_id?: string; // For tracking TP sync (e.g., "tp-sync-2026-01-13-mon-am")
  tags?: string[]; // Include "tp-sync", "tt-coach-plan" (if trainer notes), and activity type (run/bike/swim/gym)
}

export interface UpdateEventRequest extends Partial<CreateEventRequest> {
  id: string; // Event ID to update
}

export interface SyncResult {
  week_start: string;
  week_end: string;
  created: EventData[];
  updated: EventData[];
  skipped: Array<{ workout: TrainingPeaksWorkout; reason: string }>;
  failed: Array<{ workout: TrainingPeaksWorkout; error: string }>;
  conflicts: ConflictResolution[];
}

export interface ConflictResolution {
  workout: TrainingPeaksWorkout;
  existingEvent: EventData;
  userChoice: 'keep_existing' | 'update' | 'create_new' | 'pending';
}

export interface SyncOptions {
  weekStartDate: string; // Monday YYYY-MM-DD
  isDryRun?: boolean;
  autoSkipCompleted?: boolean; // Default: true
  autoUpdate?: boolean; // Auto-update conflicts without prompting
  filePath?: string; // Optional: path to trainer-plan JSON file
}

/**
 * TrainingPeaks Workout structure (from scraper)
 * Defines the format of workouts imported from TrainingPeaks
 */
export interface TrainingPeaksWorkout {
  day: string;
  date: string;
  discipline?: string;
  type?: string;
  duration_minutes?: number;
  description?: string;
  intensity?: string;
  zones?: string | null;
  trainer_notes?: string | null;
}

// ============================================================================
// Aggregated Analysis Types
// ============================================================================

export interface WellnessSummary {
  // HRV metrics
  avg_hrv_rmssd?: number;
  avg_hrv_sdnn?: number;
  hrv_trend?: 'increasing' | 'stable' | 'decreasing';
  hrv_coefficient_variation?: number; // CV = (SD / mean) * 100

  // Heart Rate
  avg_resting_hr?: number;
  avg_sleeping_hr?: number;
  resting_hr_trend?: 'increasing' | 'stable' | 'decreasing';

  // Sleep
  avg_sleep_hours?: number;
  avg_sleep_score?: number;
  total_sleep_hours?: number;

  // Readiness
  avg_readiness?: number;

  // Subjective metrics
  avg_soreness?: number;
  avg_fatigue?: number;
  avg_stress?: number;
  avg_mood?: number;
  avg_motivation?: number;

  // Body metrics
  avg_weight?: number;
  weight_change?: number; // Change from start to end of week

  // Data quality
  days_with_data: number;
  missing_days: string[]; // Dates with no wellness data

  // Trends and insights
  wellness_trends?: {
    [metric: string]: 'improving' | 'stable' | 'declining';
  };
}

export interface TrainingSummary {
  // Overview
  total_load_tss: number;
  total_hours: number;
  total_hours_formatted?: string; // HH:MM format
  total_distance_km?: number;
  activities_count: number;

  // Recovery activities tracking
  breathing_exercises_count?: number; // Count of breathing/recovery exercises
  breathing_hours?: number; // Hours spent on breathing exercises
  breathing_hours_formatted?: string; // HH:MM format
  training_activities_count?: number; // Count of actual training activities (excludes breathing)

  // By discipline
  by_discipline: {
    [discipline: string]: DisciplineStats;
  };

  // Intensity distribution
  intensity_distribution: {
    low_intensity_hours: number; // Zone 1-2
    moderate_intensity_hours: number; // Zone 3
    high_intensity_hours: number; // Zone 4-5+
    low_intensity_percent: number;
    moderate_intensity_percent: number;
    high_intensity_percent: number;
  };

  // Power metrics (cycling)
  power_metrics?: {
    avg_avg_watts?: number;
    avg_np?: number;
    avg_intensity?: number; // IF
    total_kj?: number;
  };

  // Heart rate metrics
  hr_metrics?: {
    avg_avg_hr?: number;
    avg_max_hr?: number;
    avg_hrr_percent?: number;
  };

  // Pace metrics (running)
  pace_metrics?: {
    avg_pace_min_per_km?: number;
    avg_speed_kmh?: number;
  };

  // Training load progression
  ctl?: number; // Fitness
  atl?: number; // Fatigue
  tsb?: number; // Form
  load_change_from_previous_week?: number | null;
  previous_week_load?: number | null;

  // Rest and recovery
  rest_days: number;
  easy_days: number;
  hard_days: number;
}

export interface DisciplineStats {
  count: number;
  hours: number;
  hours_formatted?: string; // HH:MM format
  distance_km?: number;
  load_tss: number;
  avg_intensity?: number;
}

export interface RecoveryAnalysis {
  overall_status: 'well_recovered' | 'recovering' | 'fatigued' | 'at_risk';

  // Key indicators
  hrv_status: 'good' | 'moderate' | 'low';
  sleep_status: 'good' | 'moderate' | 'poor';
  readiness_status: 'high' | 'moderate' | 'low';

  // Correlations
  hrv_vs_load_correlation?: number;
  sleep_vs_performance_correlation?: number;

  // Red flags
  red_flags: string[];

  // Recommendations
  recommendations: string[];

  // Detailed insights
  insights: {
    hrv_insight?: string;
    sleep_insight?: string;
    load_insight?: string;
    subjective_insight?: string;
  };
}

export interface ComparisonWithPlan {
  planned_vs_actual: {
    planned_hours: number;
    actual_hours: number;
    compliance_percent: number;
  };

  // By discipline comparison
  by_discipline: {
    [discipline: string]: {
      planned_hours: number;
      actual_hours: number;
      variance_hours: number;
      variance_percent: number;
    };
  };

  // Intensity comparison
  intensity_match: 'on_target' | 'too_easy' | 'too_hard';

  // Notable deviations
  deviations: {
    missed_sessions: string[];
    extra_sessions: string[];
    modified_sessions: string[];
  };

  // Overall assessment
  overall_assessment: string;
}

export interface WeeklyAnalysis {
  // Metadata
  source: 'intervals.icu';
  week_start_date: string; // Monday YYYY-MM-DD
  week_end_date: string; // Sunday YYYY-MM-DD
  athlete_id: string;
  generated_at: string; // ISO 8601 timestamp

  // Summaries
  wellness_summary: WellnessSummary;
  training_summary: TrainingSummary;

  // Detailed data
  daily_wellness: WellnessData[];
  activities: ActivityData[];

  // Analysis
  recovery_analysis: RecoveryAnalysis;
  comparison_with_plan?: ComparisonWithPlan;

  // Notes and context
  notes?: string;
  tags?: string[];
}

// ============================================================================
// API Response Types
// ============================================================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

export interface ApiError {
  code: string;
  message: string;
  status?: number;
  details?: unknown;
}

// ============================================================================
// Helper Types
// ============================================================================

export type DateString = string; // YYYY-MM-DD format
export type ISODateString = string; // ISO 8601 format

export interface DateRange {
  oldest: DateString;
  newest: DateString;
}

export interface WeekRange {
  monday: DateString;
  sunday: DateString;
}

// ============================================================================
// Utility Functions Type Definitions
// ============================================================================

export type WellnessMetricKey = keyof Pick<
  WellnessData,
  | 'hrvRMSSD'
  | 'hrvSDNN'
  | 'restingHR'
  | 'sleepSecs'
  | 'sleepQuality'
  | 'sleepScore'
  | 'readiness'
  | 'soreness'
  | 'fatigue'
  | 'stress'
  | 'mood'
  | 'motivation'
>;

export type ActivityMetricKey = keyof Pick<
  ActivityData,
  'icu_training_load' | 'avg_watts' | 'np' | 'intensity' | 'avg_hr' | 'average_speed' | 'pace'
>;

// ============================================================================
// All types are exported above with individual export statements
// ============================================================================

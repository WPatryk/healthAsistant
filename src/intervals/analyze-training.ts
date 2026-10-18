/**
 * Training Data Analyzer
 *
 * Analyzes activity data to calculate training summaries, intensity distribution,
 * and performance metrics.
 */

import type { ActivityData, TrainingSummary } from '../types/intervals-types.js';
import { formatDate, getWeekRange, formatHoursAsTime } from '../utils/date-helpers.js';

/**
 * Discipline statistics
 */
interface DisciplineStats {
  count: number;
  hours: number;
  hours_formatted?: string; // HH:MM format
  distance_km: number;
  load_tss: number;
  avg_intensity: number;
}

/**
 * Calculate average of non-null values
 */
function calculateAverage(values: (number | null | undefined)[]): number {
  const validValues = values.filter((v): v is number => v != null && !isNaN(v));
  if (validValues.length === 0) return 0;
  return validValues.reduce((sum, v) => sum + v, 0) / validValues.length;
}

/**
 * Normalize activity type names
 */
function normalizeActivityType(type: string): string {
  const normalized = type.toLowerCase().trim();

  // Map common variations
  const typeMap: Record<string, string> = {
    ride: 'Ride',
    bike: 'Ride',
    cycling: 'Ride',
    run: 'Run',
    running: 'Run',
    swim: 'Swim',
    swimming: 'Swim',
    weighttraining: 'WeightTraining',
    weights: 'WeightTraining',
    strength: 'WeightTraining',
    gym: 'WeightTraining',
  };

  return typeMap[normalized] || type;
}

/**
 * Detect if an activity is a breathing exercise
 * Breathing exercises help with recovery and sleep quality
 */
export function isBreathingExercise(activity: ActivityData): boolean {
  const name = (activity.name || '').toLowerCase();
  const type = activity.type.toLowerCase();

  // Check for breathing-related keywords in name or type
  const breathingKeywords = ['relax', 'focus', 'breath', 'breathing', 'meditation', 'mindfulness'];

  return breathingKeywords.some((keyword) => name.includes(keyword) || type.includes(keyword));
}

/**
 * Calculate intensity distribution based on intensity factor or HR
 * Low: IF < 0.75, Moderate: 0.75-0.95, High: > 0.95
 */
function calculateIntensityDistribution(activities: ActivityData[]) {
  let lowHours = 0;
  let moderateHours = 0;
  let highHours = 0;

  for (const activity of activities) {
    const hours = (activity.moving_time || 0) / 3600;
    const intensity = activity.intensity || 0;

    if (intensity === 0) {
      // If no intensity data, consider it low intensity
      lowHours += hours;
    } else if (intensity < 0.75) {
      lowHours += hours;
    } else if (intensity < 0.95) {
      moderateHours += hours;
    } else {
      highHours += hours;
    }
  }

  const totalHours = lowHours + moderateHours + highHours;
  const lowPercent = totalHours > 0 ? (lowHours / totalHours) * 100 : 0;
  const moderatePercent = totalHours > 0 ? (moderateHours / totalHours) * 100 : 0;
  const highPercent = totalHours > 0 ? (highHours / totalHours) * 100 : 0;

  return {
    low_intensity_hours: Math.round(lowHours * 10) / 10,
    moderate_intensity_hours: Math.round(moderateHours * 10) / 10,
    high_intensity_hours: Math.round(highHours * 10) / 10,
    low_intensity_percent: Math.round(lowPercent * 10) / 10,
    moderate_intensity_percent: Math.round(moderatePercent * 10) / 10,
    high_intensity_percent: Math.round(highPercent * 10) / 10,
  };
}

/**
 * Calculate statistics by discipline
 */
function calculateByDiscipline(activities: ActivityData[]): Record<string, DisciplineStats> {
  const disciplines = ['Ride', 'Run', 'Swim', 'WeightTraining'];
  const stats: Record<string, DisciplineStats> = {};

  for (const discipline of disciplines) {
    const disciplineActivities = activities.filter(
      (a) => normalizeActivityType(a.type) === discipline
    );

    const count = disciplineActivities.length;
    const hours = disciplineActivities.reduce((sum, a) => sum + (a.moving_time || 0) / 3600, 0);
    const distance = disciplineActivities.reduce((sum, a) => sum + (a.distance || 0) / 1000, 0);
    const load = disciplineActivities.reduce((sum, a) => sum + (a.icu_training_load || 0), 0);
    const avgIntensity = calculateAverage(disciplineActivities.map((a) => a.intensity));

    const roundedHours = Math.round(hours * 10) / 10;
    stats[discipline] = {
      count,
      hours: roundedHours,
      hours_formatted: formatHoursAsTime(roundedHours),
      distance_km: Math.round(distance * 10) / 10,
      load_tss: Math.round(load),
      avg_intensity: Math.round(avgIntensity * 100) / 100,
    };
  }

  return stats;
}

/**
 * Count rest, easy, and hard days
 */
function countDayTypes(activities: ActivityData[], mondayDate: string) {
  const { monday } = getWeekRange(mondayDate);
  const daysMap = new Map<string, ActivityData[]>();

  // Group activities by day
  for (const activity of activities) {
    const day = activity.start_date_local.split('T')[0];
    if (!daysMap.has(day)) {
      daysMap.set(day, []);
    }
    daysMap.get(day)!.push(activity);
  }

  // Generate all days of the week
  const allDays: string[] = [];
  const mondayDateObj = new Date(monday);
  for (let i = 0; i < 7; i++) {
    const currentDate = new Date(mondayDateObj);
    currentDate.setDate(currentDate.getDate() + i);
    allDays.push(formatDate(currentDate));
  }

  let restDays = 0;
  let easyDays = 0;
  let hardDays = 0;

  for (const day of allDays) {
    const dayActivities = daysMap.get(day) || [];

    if (dayActivities.length === 0) {
      restDays++;
      continue;
    }

    // Exclude breathing exercises from training load calculation
    const trainingActivities = dayActivities.filter((a) => !isBreathingExercise(a));
    const dayLoad = trainingActivities.reduce((sum, a) => sum + (a.icu_training_load || 0), 0);

    // If only breathing exercises on this day, treat as rest/recovery day
    if (trainingActivities.length === 0) {
      restDays++;
      continue;
    }

    // Classify based on training load
    if (dayLoad < 50) {
      easyDays++;
    } else {
      hardDays++;
    }
  }

  return { rest_days: restDays, easy_days: easyDays, hard_days: hardDays };
}

/**
 * Analyze training data for a week
 */
export function analyzeTraining(
  activities: ActivityData[],
  mondayDate: string,
  ctl: number = 0,
  atl: number = 0,
  previousWeekLoad: number | null = null
): TrainingSummary {
  // Separate breathing exercises from training activities
  const breathingExercises = activities.filter(isBreathingExercise);
  const trainingActivities = activities.filter((a) => !isBreathingExercise(a));

  // Calculate totals (excluding breathing exercises from training load)
  const totalLoad = trainingActivities.reduce((sum, a) => sum + (a.icu_training_load || 0), 0);
  const totalHours = activities.reduce((sum, a) => sum + (a.moving_time || 0), 0) / 3600;
  const totalDistance = trainingActivities.reduce((sum, a) => sum + (a.distance || 0), 0) / 1000;

  // Calculate by discipline (using only training activities)
  const byDiscipline = calculateByDiscipline(trainingActivities);

  // Calculate intensity distribution (excluding breathing exercises)
  const intensityDistribution = calculateIntensityDistribution(trainingActivities);

  // Calculate power metrics (excluding breathing exercises)
  const activitiesWithPower = trainingActivities.filter((a) => a.avg_watts && a.avg_watts > 0);
  const avgAvgWatts = calculateAverage(activitiesWithPower.map((a) => a.avg_watts));
  const avgNP = calculateAverage(activitiesWithPower.map((a) => a.np));
  const avgIntensity = calculateAverage(trainingActivities.map((a) => a.intensity));
  const totalKJ = activitiesWithPower.reduce(
    (sum, a) => sum + ((a.avg_watts || 0) * (a.moving_time || 0)) / 1000,
    0
  );

  // Calculate HR metrics (excluding breathing exercises)
  const activitiesWithHR = trainingActivities.filter((a) => a.avg_hr && a.avg_hr > 0);
  const avgAvgHR = calculateAverage(activitiesWithHR.map((a) => a.avg_hr));
  const avgMaxHR = calculateAverage(activitiesWithHR.map((a) => a.max_hr));
  const avgHRRPercent = calculateAverage(trainingActivities.map((a) => a.hrr));

  // Calculate pace metrics (excluding breathing exercises)
  const runActivities = trainingActivities.filter(
    (a) => normalizeActivityType(a.type) === 'Run' && a.distance && a.distance > 0
  );
  const avgPaceMinPerKm =
    runActivities.length > 0
      ? calculateAverage(
          runActivities.map((a) => {
            const hours = (a.moving_time || 0) / 3600;
            const km = (a.distance || 0) / 1000;
            return km > 0 ? (hours * 60) / km : null;
          })
        )
      : 0;
  const avgSpeedKmh = avgPaceMinPerKm > 0 ? 60 / avgPaceMinPerKm : 0;

  // Count day types (excluding breathing exercises from load calculation)
  const { rest_days, easy_days, hard_days } = countDayTypes(activities, mondayDate);

  // Calculate TSB (Training Stress Balance)
  const tsb = ctl - atl;

  // Calculate load change from previous week
  const hasPreviousWeek = previousWeekLoad !== null && previousWeekLoad !== undefined;
  const loadChange = hasPreviousWeek
    ? previousWeekLoad > 0
      ? Math.round(((totalLoad - previousWeekLoad) / previousWeekLoad) * 100 * 10) / 10
      : 0
    : null;

  // Calculate breathing exercise stats
  const breathingHours =
    breathingExercises.reduce((sum, a) => sum + (a.moving_time || 0), 0) / 3600;
  const roundedTotalHours = Math.round(totalHours * 10) / 10;
  const roundedBreathingHours = Math.round(breathingHours * 10) / 10;

  return {
    total_load_tss: Math.round(totalLoad),
    total_hours: roundedTotalHours,
    total_hours_formatted: formatHoursAsTime(roundedTotalHours),
    total_distance_km: Math.round(totalDistance * 10) / 10,
    activities_count: activities.length,
    breathing_exercises_count: breathingExercises.length,
    breathing_hours: roundedBreathingHours,
    breathing_hours_formatted: formatHoursAsTime(roundedBreathingHours),
    training_activities_count: trainingActivities.length,
    by_discipline: byDiscipline,
    intensity_distribution: intensityDistribution,
    power_metrics: {
      avg_avg_watts: Math.round(avgAvgWatts),
      avg_np: Math.round(avgNP),
      avg_intensity: Math.round(avgIntensity * 100) / 100,
      total_kj: Math.round(totalKJ),
    },
    hr_metrics: {
      avg_avg_hr: Math.round(avgAvgHR),
      avg_max_hr: Math.round(avgMaxHR),
      avg_hrr_percent: Math.round(avgHRRPercent * 10) / 10,
    },
    pace_metrics: {
      avg_pace_min_per_km: Math.round(avgPaceMinPerKm * 10) / 10,
      avg_speed_kmh: Math.round(avgSpeedKmh * 10) / 10,
    },
    ctl,
    atl,
    tsb,
    load_change_from_previous_week: loadChange,
    previous_week_load: hasPreviousWeek ? previousWeekLoad : null,
    rest_days,
    easy_days,
    hard_days,
  };
}

/**
 * Load activities data from file
 */
export async function loadActivitiesData(filePath: string): Promise<ActivityData[]> {
  const { readFileSync } = await import('fs');
  const data = JSON.parse(readFileSync(filePath, 'utf-8')) as { activities?: ActivityData[] };
  return data.activities || [];
}

/**
 * Wellness Data Analyzer
 *
 * Analyzes wellness data to calculate summaries, trends, and insights.
 */

import type { WellnessData, WellnessSummary } from '../types/intervals-types.js';
import { formatDate, getWeekRange } from '../utils/date-helpers.js';

/**
 * Trend direction based on data analysis
 */
export type TrendDirection = 'increasing' | 'stable' | 'decreasing';
export type QualitativeTrend = 'improving' | 'stable' | 'declining';

/**
 * Map quantitative trend to qualitative trend based on whether higher is better
 */
function mapToQualitativeTrend(trend: TrendDirection, higherIsBetter: boolean): QualitativeTrend {
  if (trend === 'stable') return 'stable';

  const isPositive = trend === 'increasing';
  const isGood = higherIsBetter ? isPositive : !isPositive;

  return isGood ? 'improving' : 'declining';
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
 * Calculate coefficient of variation (CV)
 * CV = (standard deviation / mean) * 100
 */
function calculateCV(values: (number | null | undefined)[]): number {
  const validValues = values.filter((v): v is number => v != null && !isNaN(v));
  if (validValues.length < 2) return 0;

  const mean = validValues.reduce((sum, v) => sum + v, 0) / validValues.length;
  const variance =
    validValues.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / validValues.length;
  const stdDev = Math.sqrt(variance);

  return mean === 0 ? 0 : (stdDev / mean) * 100;
}

/**
 * Detect trend direction using linear regression
 * Returns 'increasing', 'stable', or 'decreasing' based on slope analysis
 */
function detectTrend(values: (number | null | undefined)[]): TrendDirection {
  const validValues = values.filter((v): v is number => v != null && !isNaN(v));
  if (validValues.length < 3) return 'stable';

  // Simple linear regression
  const n = validValues.length;
  const xValues = Array.from({ length: n }, (_, i) => i);
  const yValues = validValues;

  const sumX = xValues.reduce((sum, x) => sum + x, 0);
  const sumY = yValues.reduce((sum, y) => sum + y, 0);
  const sumXY = xValues.reduce((sum, x, i) => sum + x * yValues[i], 0);
  const sumXX = xValues.reduce((sum, x) => sum + x * x, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);

  // Determine threshold based on coefficient of variation
  const cv = calculateCV(validValues);
  const threshold = cv > 10 ? 0.5 : 0.3; // More lenient threshold for high variability

  if (Math.abs(slope) < threshold) return 'stable';

  return slope > 0 ? 'increasing' : 'decreasing';
}

/**
 * Get missing days in a week
 */
function getMissingDays(wellnessData: WellnessData[], mondayDate: string): string[] {
  const { monday } = getWeekRange(mondayDate);
  const existingDates = new Set(wellnessData.map((w) => w.id));

  const missingDays: string[] = [];
  const mondayDateObj = new Date(monday);

  for (let i = 0; i < 7; i++) {
    const currentDate = new Date(mondayDateObj);
    currentDate.setDate(currentDate.getDate() + i);
    const dateStr = formatDate(currentDate);

    if (!existingDates.has(dateStr)) {
      missingDays.push(dateStr);
    }
  }

  return missingDays;
}

/**
 * Analyze wellness data for a week
 */
export function analyzeWellness(wellnessData: WellnessData[], mondayDate: string): WellnessSummary {
  // Sort by date to ensure chronological order
  const sortedData = [...wellnessData].sort((a, b) => a.id.localeCompare(b.id));

  // Extract values for calculations
  const hrvRmssd = sortedData.map((w) => w.hrvRMSSD ?? w.hrv);
  const hrvSdnn = sortedData.map((w) => w.hrvSDNN);
  const restingHR = sortedData.map((w) => w.restingHR);
  const sleepingHR = sortedData.map((w) => w.avgSleepingHR);
  const sleepSecs = sortedData.map((w) => w.sleepSecs);
  const sleepQuality = sortedData.map((w) => w.sleepQuality);
  const sleepScore = sortedData.map((w) => w.sleepScore);
  const readiness = sortedData.map((w) => w.readiness);
  const soreness = sortedData.map((w) => w.soreness);
  const fatigue = sortedData.map((w) => w.fatigue);
  const stress = sortedData.map((w) => w.stress);
  const mood = sortedData.map((w) => w.mood);
  const motivation = sortedData.map((w) => w.motivation);
  const weight = sortedData.map((w) => w.weight);

  // Calculate averages
  const avgHrvRmssd = calculateAverage(hrvRmssd);
  const avgHrvSdnn = calculateAverage(hrvSdnn);
  const avgRestingHR = calculateAverage(restingHR);
  const avgSleepingHR = calculateAverage(sleepingHR);
  const avgSleepHours = calculateAverage(sleepSecs.map((s) => (s ? s / 3600 : null)));
  const avgSleepQuality = calculateAverage(sleepQuality);
  const avgSleepScore = calculateAverage(sleepScore);
  const avgReadiness = calculateAverage(readiness);
  const avgSoreness = calculateAverage(soreness);
  const avgFatigue = calculateAverage(fatigue);
  const avgStress = calculateAverage(stress);
  const avgMood = calculateAverage(mood);
  const avgMotivation = calculateAverage(motivation);
  const avgWeight = calculateAverage(weight);

  // Calculate total sleep hours
  const totalSleepHours =
    sleepSecs.filter((s): s is number => s != null).reduce((sum, s) => sum + s, 0) / 3600;

  // Calculate weight change
  const validWeights = weight.filter((w): w is number => w != null);
  const weightChange =
    validWeights.length >= 2 ? validWeights[validWeights.length - 1] - validWeights[0] : 0;

  // Calculate HRV coefficient of variation
  const hrvCV = calculateCV(hrvRmssd);

  // Detect trends
  const hrvTrend = detectTrend(hrvRmssd);
  const restingHRTrend = detectTrend(restingHR);
  const sleepTrend = detectTrend(sleepSecs);
  const readinessTrend = detectTrend(readiness);

  // Get missing days
  const missingDays = getMissingDays(sortedData, mondayDate);

  return {
    avg_hrv_rmssd: Math.round(avgHrvRmssd * 10) / 10,
    avg_hrv_sdnn: Math.round(avgHrvSdnn * 10) / 10,
    hrv_trend: hrvTrend,
    hrv_coefficient_variation: Math.round(hrvCV * 10) / 10,
    avg_resting_hr: Math.round(avgRestingHR * 10) / 10,
    avg_sleeping_hr: Math.round(avgSleepingHR * 10) / 10,
    resting_hr_trend: restingHRTrend,
    avg_sleep_hours: Math.round(avgSleepHours * 10) / 10,
    avg_sleep_quality: Math.round(avgSleepQuality * 10) / 10,
    avg_sleep_score: Math.round(avgSleepScore * 10) / 10,
    total_sleep_hours: Math.round(totalSleepHours * 10) / 10,
    avg_readiness: Math.round(avgReadiness * 10) / 10,
    avg_soreness: Math.round(avgSoreness * 10) / 10,
    avg_fatigue: Math.round(avgFatigue * 10) / 10,
    avg_stress: Math.round(avgStress * 10) / 10,
    avg_mood: Math.round(avgMood * 10) / 10,
    avg_motivation: Math.round(avgMotivation * 10) / 10,
    avg_weight: Math.round(avgWeight * 100) / 100,
    weight_change: Math.round(weightChange * 100) / 100,
    days_with_data: sortedData.length,
    missing_days: missingDays,
    wellness_trends: {
      hrv: mapToQualitativeTrend(hrvTrend, true),
      resting_hr: mapToQualitativeTrend(restingHRTrend, false),
      sleep: mapToQualitativeTrend(sleepTrend, true),
      readiness: mapToQualitativeTrend(readinessTrend, true),
    },
  };
}

/**
 * Load wellness data from file
 */
export async function loadWellnessData(filePath: string): Promise<WellnessData[]> {
  const { readFileSync } = await import('fs');
  const data = JSON.parse(readFileSync(filePath, 'utf-8')) as { wellness?: WellnessData[] };
  return data.wellness || [];
}

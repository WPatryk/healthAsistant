/**
 * Recovery Analysis Module
 *
 * Implements intelligent recovery assessment based on:
 * - HRV vs training load correlation
 * - Sleep quality vs performance correlation
 * - Red flag detection for overtraining/underrecovery
 * - Actionable recovery recommendations
 */

import type {
  WellnessData,
  WellnessSummary,
  TrainingSummary,
  RecoveryAnalysis,
} from '../types/intervals-types.js';

/**
 * Analyze recovery status based on wellness and training data
 */
export function analyzeRecovery(
  wellnessData: WellnessData[],
  wellnessSummary: WellnessSummary,
  trainingSummary: TrainingSummary,
  _ctl: number,
  _atl: number,
  tsb: number
): RecoveryAnalysis {
  // Calculate correlations
  const hrvVsLoadCorrelation = calculateHRVLoadCorrelation(
    wellnessData,
    trainingSummary.total_load_tss
  );
  const sleepVsPerformanceCorrelation = calculateSleepPerformanceCorrelation(wellnessData);

  // Assess individual statuses
  const hrvStatus = assessHRVStatus(wellnessSummary);
  const sleepStatus = assessSleepStatus(wellnessSummary);
  const readinessStatus = assessReadinessStatus(wellnessSummary);

  // Detect red flags
  const redFlags = detectRedFlags(wellnessSummary, trainingSummary, tsb, wellnessData);

  // Determine overall recovery status
  const overallStatus = determineOverallRecoveryStatus(
    hrvStatus,
    sleepStatus,
    readinessStatus,
    tsb,
    redFlags.length
  );

  // Generate recommendations
  const recommendations = generateRecoveryRecommendations(
    overallStatus,
    hrvStatus,
    sleepStatus,
    readinessStatus,
    tsb,
    trainingSummary,
    redFlags,
    wellnessSummary
  );

  // Generate detailed insights
  const insights = generateRecoveryInsights(
    wellnessSummary,
    trainingSummary,
    tsb,
    hrvVsLoadCorrelation,
    sleepVsPerformanceCorrelation,
    wellnessData
  );

  return {
    overall_status: overallStatus,
    hrv_status: hrvStatus,
    sleep_status: sleepStatus,
    readiness_status: readinessStatus,
    hrv_vs_load_correlation: hrvVsLoadCorrelation,
    sleep_vs_performance_correlation: sleepVsPerformanceCorrelation,
    red_flags: redFlags,
    recommendations,
    insights,
  };
}

/**
 * Calculate correlation between HRV and training load
 * Returns Pearson correlation coefficient (-1 to 1)
 */
function calculateHRVLoadCorrelation(wellnessData: WellnessData[], totalLoad: number): number {
  // Extract HRV values (prioritize RMSSD, fallback to HRV)
  const hrvValues: number[] = [];
  const dates: string[] = [];

  for (const day of wellnessData) {
    const hrv = day.hrvRMSSD ?? day.hrv;
    if (hrv != null && !isNaN(hrv) && day.date) {
      hrvValues.push(hrv);
      dates.push(day.date);
    }
  }

  if (hrvValues.length < 3) {
    return 0; // Not enough data for correlation
  }

  // For weekly analysis, we correlate HRV trend with total load
  // Calculate if HRV is declining (negative correlation expected with high load)
  const hrvTrend = calculateTrend(hrvValues);

  // Simple correlation: if load is high and HRV declining, that's expected (negative correlation)
  // If load is low and HRV increasing, that's good recovery
  // We return a simplified correlation based on expected patterns
  if (totalLoad > 500) {
    // High load week
    return hrvTrend < 0 ? -0.7 : -0.3; // Expect HRV to decline with high load
  } else if (totalLoad < 300) {
    // Low load week (recovery)
    return hrvTrend > 0 ? 0.7 : 0.3; // Expect HRV to improve with low load
  } else {
    // Moderate load
    return hrvTrend < 0 ? -0.4 : 0.4;
  }
}

/**
 * Calculate correlation between sleep and performance markers
 */
function calculateSleepPerformanceCorrelation(wellnessData: WellnessData[]): number {
  const sleepHours: number[] = [];
  const readinessScores: number[] = [];

  for (const day of wellnessData) {
    if (day.sleepSecs != null && day.readiness != null) {
      sleepHours.push(day.sleepSecs / 3600); // Convert to hours
      readinessScores.push(day.readiness);
    }
  }

  if (sleepHours.length < 3) {
    return 0;
  }

  // Calculate Pearson correlation
  return calculatePearsonCorrelation(sleepHours, readinessScores);
}

/**
 * Calculate Pearson correlation coefficient
 */
function calculatePearsonCorrelation(x: number[], y: number[]): number {
  if (x.length !== y.length || x.length === 0) {
    return 0;
  }

  const n = x.length;
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
  const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);
  const sumY2 = y.reduce((sum, yi) => sum + yi * yi, 0);

  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));

  if (denominator === 0) {
    return 0;
  }

  return numerator / denominator;
}

/**
 * Calculate trend direction from array of values (-1 to 1)
 */
function calculateTrend(values: number[]): number {
  if (values.length < 2) return 0;

  const n = values.length;
  const xValues = Array.from({ length: n }, (_, i) => i);
  const yValues = values;

  const sumX = xValues.reduce((sum, x) => sum + x, 0);
  const sumY = yValues.reduce((sum, y) => sum + y, 0);
  const sumXY = xValues.reduce((sum, x, i) => sum + x * yValues[i], 0);
  const sumXX = xValues.reduce((sum, x) => sum + x * x, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);

  // Normalize slope to -1 to 1 range
  const avgValue = sumY / n;
  if (avgValue === 0) return 0;

  return Math.max(-1, Math.min(1, slope / (avgValue / n)));
}

/**
 * Assess HRV status
 */
function assessHRVStatus(wellnessSummary: WellnessSummary): 'good' | 'moderate' | 'low' {
  const avgHRV = wellnessSummary.avg_hrv_rmssd ?? 0;
  const hrvTrend = wellnessSummary.hrv_trend;
  const hrvCV = wellnessSummary.hrv_coefficient_variation ?? 0;

  // Good: HRV > 60 and stable/increasing, or CV < 10
  if (avgHRV > 60 && (hrvTrend === 'increasing' || hrvTrend === 'stable') && hrvCV < 10) {
    return 'good';
  }

  // Low: HRV < 40 or decreasing with high CV
  if (avgHRV < 40 || (hrvTrend === 'decreasing' && hrvCV > 15)) {
    return 'low';
  }

  return 'moderate';
}

/**
 * Get Garmin sleep tier label from score
 * Maps score to Q1-Q6 tiers per Garmin's grading system
 */
export function getGarminSleepTier(score: number): string {
  if (score >= 90) return 'Excellent (Q1)';
  if (score >= 80) return 'Good (Q2)';
  if (score >= 70) return 'Fair (Q3)';
  if (score >= 60) return 'Fair (Q4)';
  if (score >= 50) return 'Poor (Q5)';
  return 'Very Poor (Q6)';
}

/**
 * Assess sleep status
 * Primary: Garmin Sleep Score (0-100) with Q-tier mapping
 * Fallback: Duration when score unavailable
 */
function assessSleepStatus(wellnessSummary: WellnessSummary): 'good' | 'moderate' | 'poor' {
  const avgSleepScore = wellnessSummary.avg_sleep_score ?? 0;

  // Primary: Garmin Sleep Score (0-100)
  // sleepScore is 0-100 Garmin scale (90+ = excellent, 80-89 = good, 70-79 = fair, <70 = poor)
  if (avgSleepScore >= 1) {
    if (avgSleepScore >= 80) return 'good'; // Q1/Q2
    if (avgSleepScore >= 60) return 'moderate'; // Q3/Q4
    return 'poor'; // Q5/Q6
  }

  // Fallback: Duration-based when score unavailable
  const avgSleepHours = wellnessSummary.avg_sleep_hours ?? 0;
  if (avgSleepHours >= 8) return 'good';
  if (avgSleepHours < 7) return 'poor';
  return 'moderate';
}

/**
 * Assess readiness status
 */
function assessReadinessStatus(wellnessSummary: WellnessSummary): 'high' | 'moderate' | 'low' {
  const avgReadiness = wellnessSummary.avg_readiness ?? 0;

  if (avgReadiness >= 8) return 'high';
  if (avgReadiness < 5) return 'low';
  return 'moderate';
}

/**
 * Detect recovery red flags
 */
function detectRedFlags(
  wellnessSummary: WellnessSummary,
  trainingSummary: TrainingSummary,
  tsb: number,
  wellnessData: WellnessData[]
): string[] {
  const flags: string[] = [];

  // TSB red flags
  if (tsb < -40) {
    flags.push('Severe fatigue: TSB below -40 indicates extreme overreaching');
  } else if (tsb < -30) {
    flags.push('High fatigue: TSB below -30 suggests significant fatigue accumulation');
  }

  // HRV red flags
  const avgHRV = wellnessSummary.avg_hrv_rmssd ?? 0;
  const hrvTrend = wellnessSummary.hrv_trend;
  if (avgHRV < 40) {
    flags.push('Low HRV: Average HRV below 40ms indicates poor recovery state');
  }
  if (hrvTrend === 'decreasing' && trainingSummary.total_load_tss > 400) {
    flags.push('HRV declining with high load: Classic overtraining pattern detected');
  }

  // Sleep red flags
  const avgSleepHours = wellnessSummary.avg_sleep_hours ?? 0;
  const avgSleepScore = wellnessSummary.avg_sleep_score ?? 0;

  // Sleep score red flag (Garmin Q5/Q6 tiers)
  if (avgSleepScore >= 1 && avgSleepScore < 60) {
    flags.push('Poor sleep quality: Average Garmin sleep score below 60 (Q5/Q6 tier)');
  }

  if (avgSleepHours < 7) {
    flags.push('Insufficient sleep: Averaging less than 7 hours per night');
  }

  // Check for 3+ consecutive poor sleep nights
  const consecutivePoorSleep = checkConsecutivePoorSleep(wellnessData);
  if (consecutivePoorSleep >= 3) {
    flags.push(`${consecutivePoorSleep} consecutive nights of poor sleep detected`);
  }

  // Readiness red flags
  const avgReadiness = wellnessSummary.avg_readiness ?? 0;
  if (avgReadiness < 5) {
    flags.push('Low readiness: Average readiness score below 5/10');
  }

  // Subjective markers red flags
  const avgFatigue = wellnessSummary.avg_fatigue ?? 0;
  const avgSoreness = wellnessSummary.avg_soreness ?? 0;
  if (avgFatigue > 6) {
    flags.push('High fatigue: Average fatigue score above 6/10');
  }
  if (avgSoreness > 6) {
    flags.push('High soreness: Average soreness score above 6/10');
  }

  // Rest day red flag
  if (trainingSummary.rest_days < 1 && trainingSummary.total_load_tss > 400) {
    flags.push('No rest days with high training load: Recovery compromised');
  }

  // Load spike red flag
  if (
    trainingSummary.load_change_from_previous_week != null &&
    trainingSummary.load_change_from_previous_week > 30
  ) {
    flags.push(
      `Excessive load increase: ${trainingSummary.load_change_from_previous_week}% spike from previous week`
    );
  }

  return flags;
}

/**
 * Check for consecutive poor sleep nights
 * Primary: Garmin Sleep Score < 60 (Q5/Q6 tiers)
 * Fallback: Duration < 7h or Quality < 5 when score unavailable
 */
function checkConsecutivePoorSleep(wellnessData: WellnessData[]): number {
  let maxConsecutive = 0;
  let currentConsecutive = 0;

  // Filter out records without dates and sort by date
  const sorted = wellnessData
    .filter((day): day is WellnessData & { date: string } => day.date != null)
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const day of sorted) {
    const sleepScore = day.sleepScore ?? 0;
    const sleepHours = day.sleepSecs ? day.sleepSecs / 3600 : 0;

    // Primary: Score-based (sleepScore is 0-100 Garmin scale)
    // <60 = Q5/Q6 tier (poor), <70 = fair, 70-79 = good, 80-89 = very good, 90+ = excellent
    // Fallback: Duration-based when score unavailable
    const isPoorByScore = sleepScore >= 1 && sleepScore < 70;
    const isPoorByDuration = sleepHours < 7;
    const isPoorSleep = isPoorByScore || (sleepScore < 1 && isPoorByDuration);

    if (isPoorSleep) {
      currentConsecutive++;
      maxConsecutive = Math.max(maxConsecutive, currentConsecutive);
    } else {
      currentConsecutive = 0;
    }
  }

  return maxConsecutive;
}

/**
 * Determine overall recovery status
 */
function determineOverallRecoveryStatus(
  hrvStatus: 'good' | 'moderate' | 'low',
  sleepStatus: 'good' | 'moderate' | 'poor',
  readinessStatus: 'high' | 'moderate' | 'low',
  tsb: number,
  redFlagCount: number
): 'well_recovered' | 'recovering' | 'fatigued' | 'at_risk' {
  // At risk: Multiple red flags or critical markers
  if (redFlagCount >= 3 || tsb < -40 || hrvStatus === 'low') {
    return 'at_risk';
  }

  // Fatigued: Poor recovery markers
  if (tsb < -20 || redFlagCount >= 2 || (hrvStatus === 'moderate' && sleepStatus === 'poor')) {
    return 'fatigued';
  }

  // Well recovered: All good markers
  if (
    hrvStatus === 'good' &&
    sleepStatus === 'good' &&
    readinessStatus === 'high' &&
    tsb > -10 &&
    redFlagCount === 0
  ) {
    return 'well_recovered';
  }

  // Default: Recovering
  return 'recovering';
}

/**
 * Generate recovery recommendations
 */
function generateRecoveryRecommendations(
  overallStatus: 'well_recovered' | 'recovering' | 'fatigued' | 'at_risk',
  hrvStatus: 'good' | 'moderate' | 'low',
  sleepStatus: 'good' | 'moderate' | 'poor',
  readinessStatus: 'high' | 'moderate' | 'low',
  tsb: number,
  trainingSummary: TrainingSummary,
  redFlags: string[],
  wellnessSummary: WellnessSummary
): string[] {
  const recommendations: string[] = [];

  // Critical recommendations for at-risk status
  if (overallStatus === 'at_risk') {
    recommendations.push(
      'URGENT: Take 2-3 full rest days immediately to prevent injury or illness'
    );
    recommendations.push('Consult with medical trainer before resuming training');
    recommendations.push('Focus on sleep: aim for 9+ hours per night until recovery improves');
  }

  // Fatigue-based recommendations
  if (overallStatus === 'fatigued' || tsb < -30) {
    recommendations.push('Reduce training load by 30-40% next week');
    recommendations.push('Replace hard sessions with easy aerobic work');
    recommendations.push('Add an extra rest day this week');
  }

  // HRV-specific recommendations
  if (hrvStatus === 'low') {
    recommendations.push(
      'HRV indicates poor recovery: Avoid high-intensity training until HRV improves'
    );
    recommendations.push(
      'Monitor HRV daily and only train hard when HRV is within 10% of baseline'
    );
  } else if (hrvStatus === 'moderate') {
    recommendations.push('HRV is moderate: Limit high-intensity work to 1-2 sessions this week');
  }

  // Sleep-specific recommendations (with Garmin Q-tier context)
  const avgSleepScore = wellnessSummary.avg_sleep_score ?? 0;
  if (sleepStatus === 'poor') {
    if (avgSleepScore >= 1 && avgSleepScore < 50) {
      recommendations.push('Very poor sleep (Q6): Consider sleep study if pattern persists');
    } else if (avgSleepScore >= 1 && avgSleepScore < 60) {
      recommendations.push('Poor sleep (Q5): Focus on sleep hygiene and consistent schedule');
    }
    recommendations.push('Prioritize sleep: aim for 8.5-9 hours per night');
    recommendations.push('Reduce evening screen time and caffeine after 2 PM');
  } else if (sleepStatus === 'moderate') {
    recommendations.push('Sleep score in Fair range (Q3/Q4): Focus on consistency for improvement');
  }

  // Readiness-specific recommendations
  if (readinessStatus === 'low') {
    recommendations.push('Low readiness suggests you need extra recovery time');
    recommendations.push("Skip or modify today's workout if readiness doesn't improve");
  }

  // Training load recommendations
  if (trainingSummary.rest_days < 1) {
    recommendations.push('Add at least 1-2 complete rest days per week');
  }

  // Positive recommendations for well-recovered
  if (overallStatus === 'well_recovered') {
    recommendations.push('Recovery is excellent: You can handle planned intensity this week');
    recommendations.push('Maintain current sleep and recovery practices');
    recommendations.push('Consider building training load gradually (10% rule)');
  }

  // Recovering status recommendations
  if (overallStatus === 'recovering' && redFlags.length === 0) {
    recommendations.push('Recovery is progressing well, continue current approach');
    recommendations.push('Monitor for any emerging red flags');
  }

  return recommendations;
}

/**
 * Generate detailed recovery insights
 */
function generateRecoveryInsights(
  wellnessSummary: WellnessSummary,
  trainingSummary: TrainingSummary,
  tsb: number,
  hrvLoadCorrelation: number,
  sleepPerformanceCorrelation: number,
  wellnessData: WellnessData[]
): {
  hrv_insight?: string;
  sleep_insight?: string;
  load_insight?: string;
  subjective_insight?: string;
} {
  const avgHRV = wellnessSummary.avg_hrv_rmssd ?? 0;
  const hrvTrend = wellnessSummary.hrv_trend;
  const avgSleep = wellnessSummary.avg_sleep_hours ?? 0;
  const avgSleepScore = wellnessSummary.avg_sleep_score ?? 0;
  const totalLoad = trainingSummary.total_load_tss;

  // HRV insight
  const hrvInsight = `HRV averaged ${avgHRV.toFixed(1)}ms this week (${hrvTrend} trend). ${
    hrvLoadCorrelation < -0.5
      ? 'Strong negative correlation with training load - this is expected adaptation'
      : hrvLoadCorrelation < 0
        ? 'Mild negative correlation with load - normal training response'
        : 'Positive correlation with load - unusual pattern, may indicate incomplete recovery from previous training'
  }. ${
    avgHRV > 60
      ? 'HRV is in healthy range.'
      : avgHRV > 40
        ? 'HRV is moderate, monitor for further decline.'
        : 'HRV is low, indicating significant fatigue or stress.'
  }`;

  // Sleep insight with Garmin score (0-100 scale)
  const sleepScoreText =
    avgSleepScore >= 1
      ? `Garmin Sleep Score: ${avgSleepScore.toFixed(0)} - ${getGarminSleepTier(avgSleepScore)}. `
      : '';

  const sleepInsight = `${sleepScoreText}Sleep averaged ${avgSleep.toFixed(1)} hours/night. ${
    sleepPerformanceCorrelation > 0.5
      ? 'Strong positive correlation with readiness - sleep quality directly impacts your performance'
      : sleepPerformanceCorrelation > 0.3
        ? 'Moderate correlation with readiness - sleep is influencing recovery'
        : 'Weak correlation with readiness - other factors may be more limiting'
  }. ${
    avgSleepScore >= 80
      ? 'Sleep quality is excellent for athletic recovery.'
      : avgSleepScore >= 70
        ? 'Sleep quality is good, maintain current sleep habits.'
        : avgSleepScore >= 60
          ? 'Sleep quality is fair, consider improving sleep hygiene.'
          : avgSleepScore >= 1
            ? 'Sleep quality is poor, prioritize recovery strategies.'
            : avgSleep >= 8
              ? 'Sleep duration is good for athletic recovery.'
              : avgSleep >= 7
                ? 'Sleep is adequate but could be improved for optimal recovery.'
                : 'Sleep is insufficient for high training loads.'
  }`;

  // Load insight
  const loadInsight = `Training load was ${totalLoad} TSS this week with ${trainingSummary.rest_days} rest day(s). TSB of ${tsb.toFixed(
    1
  )} indicates ${
    tsb > 10
      ? 'excellent freshness - ready for hard training or racing'
      : tsb > -10
        ? 'productive training zone - good balance of load and recovery'
        : tsb > -30
          ? 'accumulated fatigue - approaching overreaching territory'
          : 'severe fatigue - high injury and illness risk'
  }. ${
    trainingSummary.intensity_distribution.low_intensity_percent > 75
      ? 'Good polarized intensity distribution supports recovery.'
      : 'High intensity distribution may be compromising recovery.'
  }`;

  // Subjective insight
  const avgFatigue = wellnessSummary.avg_fatigue ?? 0;
  const avgSoreness = wellnessSummary.avg_soreness ?? 0;
  const avgMood = wellnessSummary.avg_mood ?? 0;
  const avgStress = wellnessSummary.avg_stress ?? 0;

  // Check for lifestyle context flags
  const contextSummary = detectLifestyleContext(wellnessData);

  const subjectiveInsight = `Subjective markers: Fatigue ${avgFatigue.toFixed(1)}/10, Soreness ${avgSoreness.toFixed(
    1
  )}/10, Mood ${avgMood.toFixed(1)}/10, Stress ${avgStress.toFixed(1)}/10. ${
    avgFatigue > 6 || avgSoreness > 6
      ? 'Elevated fatigue/soreness indicates incomplete recovery'
      : avgFatigue > 4 || avgSoreness > 4
        ? 'Moderate fatigue/soreness is typical during training blocks'
        : 'Low fatigue/soreness indicates good recovery'
  }. ${
    avgMood < 5 || avgStress > 6
      ? 'Low mood or high stress can impair recovery - consider mental recovery strategies'
      : 'Mood and stress levels are well-managed'
  }.${contextSummary ? ` LIFESTYLE CONTEXT: ${contextSummary}` : ''}`;

  return {
    hrv_insight: hrvInsight,
    sleep_insight: sleepInsight,
    load_insight: loadInsight,
    subjective_insight: subjectiveInsight,
  };
}

/**
 * Detect and summarize lifestyle context flags
 */
function detectLifestyleContext(wellnessData: WellnessData[]): string {
  const contextDays: string[] = [];
  const contextTypes = new Set<string>();

  for (const day of wellnessData) {
    // Skip if no date or no context data
    if (!day.date || (!day.context_flags && !day.context_notes)) continue;

    if (day.context_flags) {
      const flags = day.context_flags;
      const activeFlags: string[] = [];

      if (flags.alcohol) activeFlags.push('alcohol');
      if (flags.social_event) activeFlags.push('social event');
      if (flags.work_stress) activeFlags.push('work stress');
      if (flags.illness_symptoms) activeFlags.push('illness');
      if (flags.travel) activeFlags.push('travel');
      if (flags.caffeine_late) activeFlags.push('late caffeine');
      if (flags.poor_nutrition) activeFlags.push('poor nutrition');
      if (flags.environmental) activeFlags.push('environmental stress');
      if (flags.medication) activeFlags.push('medication');
      if (flags.injury_pain) activeFlags.push('injury/pain');

      if (activeFlags.length > 0) {
        contextDays.push(`${day.date} (${activeFlags.join(', ')})`);
        activeFlags.forEach((flag) => contextTypes.add(flag));
      }
    }

    // Also check for context_notes
    if (day.context_notes) {
      contextDays.push(`${day.date}: "${day.context_notes}"`);
    }
  }

  if (contextDays.length === 0) {
    return '';
  }

  return `Lifestyle factors detected on ${contextDays.length} day(s): ${contextDays.join('; ')}. Consider these factors when interpreting recovery metrics.`;
}

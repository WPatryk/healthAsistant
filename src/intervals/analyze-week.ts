#!/usr/bin/env tsx
/**
 * Weekly Analysis Generator
 *
 * Analyzes a week of training and wellness data from intervals.icu
 * and generates comprehensive weekly analysis reports.
 *
 * Usage:
 *   npm run intervals:analyze                        # Current week
 *   npm run intervals:analyze -- --date 2025-11-18   # Specific week
 *   npm run intervals:analyze -- --week last         # Last week
 *   npm run intervals:analyze -- --compare 4         # Compare last 4 weeks
 *   npm run intervals:analyze -- --compare 4 --date 2025-11-18  # Compare 4 weeks ending at date
 */

import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { parseArgs } from 'node:util';
import { formatDate, getWeekRange, addDays } from '../utils/date-helpers.js';
import { calculateMondayFromOptions, type BaseWeekOptions } from '../utils/cli-helpers.js';
import { analyzeWellness } from './analyze-wellness.js';
import { analyzeTraining, isBreathingExercise } from './analyze-training.js';
import { calculateFitnessWithHistory } from './calculate-fitness.js';
import { analyzeRecovery } from './analyze-recovery.js';
import { generateRecoverySummary } from './generate-recovery-summary.js';
import { generatePlanComparisonSummary } from './generate-plan-comparison-summary.js';
import { comparePlanVsActual } from './plan-comparison/index.js';
import type { ActivityData, EventData, WeeklyAnalysis } from '../types/intervals-types.js';
import { readFileSync } from 'fs';
import {
  getWeekDataPaths,
  loadWellnessData,
  loadActivitiesData,
  loadEventsData,
  assertWeekPublication,
} from '../repositories/weekly-storage.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger({ module: 'analyze-week' });

const FITNESS_LOOKBACK_WEEKS = 6;
const DAYS_PER_WEEK = 7;

/**
 * Weekly comparison data structure
 */
interface WeeklyComparisonData {
  week_start: string;
  week_end: string;
  ctl: number;
  atl: number;
  tsb: number;
  total_tss: number;
  total_hours: number;
  activities_count: number;
  avg_hrv: number | null;
  avg_sleep_hours: number | null;
  avg_resting_hr: number | null;
  rest_days: number;
  recovery_status: string;
}

/**
 * CLI Options (extends shared BaseWeekOptions)
 */
interface AnalyzeOptions extends BaseWeekOptions {
  output?: string; // Custom output directory
  compare?: string; // Number of weeks to compare (e.g., '4' for last 4 weeks)
}

/**
 * Parse command line arguments
 */
function parseCliArgs(): AnalyzeOptions {
  try {
    const { values } = parseArgs({
      options: {
        date: {
          type: 'string',
          short: 'd',
        },
        week: {
          type: 'string',
          short: 'w',
        },
        output: {
          type: 'string',
          short: 'o',
        },
        compare: {
          type: 'string',
          short: 'c',
        },
      },
      allowPositionals: false,
    });

    return values as AnalyzeOptions;
  } catch (error) {
    console.error('Error parsing arguments:', error);
    process.exit(1);
  }
}

/**
 * Main analyze function
 */
async function analyzeWeek(cliOptions?: AnalyzeOptions): Promise<WeeklyAnalysis | void> {
  console.log('📊 intervals.icu Weekly Analysis Generator\n');

  const options = cliOptions ?? parseCliArgs();

  try {
    const monday = calculateMondayFromOptions(options);
    const mondayStr = formatDate(monday);
    const { monday: weekStart, sunday: weekEnd } = getWeekRange(monday);

    console.log(`📅 Analyzing week: ${weekStart} to ${weekEnd}\n`);

    assertWeekPublication(mondayStr, options.output);
    // Load wellness data
    const {
      wellness: wellnessPath,
      activities: activitiesPath,
      events: eventsPath,
    } = getWeekDataPaths(mondayStr, options.output);

    console.log(`📥 Loading wellness data from ${wellnessPath}...`);
    const wellnessData = await loadWellnessData(wellnessPath);
    console.log(`✓ Loaded ${wellnessData.length} wellness records\n`);

    // Load activities data
    const dataDir = options.output || 'data/training/analysis';
    const reportsTrainingDir = options.output
      ? join(options.output, 'reports')
      : 'reports/training';

    console.log(`📥 Loading activities data from ${activitiesPath}...`);
    const activitiesData = await loadActivitiesData(activitiesPath);
    console.log(`✓ Loaded ${activitiesData.length} activities\n`);

    // Load historical activities for fitness metrics (42-day / 6-week window) and previous-week load
    const historicalActivities: ActivityData[] = [];
    let previousWeekLoad: number | null = null;

    for (let offsetWeek = 1; offsetWeek <= FITNESS_LOOKBACK_WEEKS; offsetWeek++) {
      const priorMonday = addDays(monday, -DAYS_PER_WEEK * offsetWeek);
      const priorMondayStr = formatDate(priorMonday);
      const priorActivitiesPath = getWeekDataPaths(priorMondayStr, options.output).activities;

      if (existsSync(priorActivitiesPath)) {
        try {
          assertWeekPublication(priorMondayStr, options.output);
          const priorActivities = await loadActivitiesData(priorActivitiesPath);
          historicalActivities.push(...priorActivities);

          if (offsetWeek === 1) {
            const priorTrainingActivities = priorActivities.filter((a) => !isBreathingExercise(a));
            previousWeekLoad = Math.round(
              priorTrainingActivities.reduce((sum, a) => sum + (a.icu_training_load || 0), 0)
            );
          }
        } catch (error) {
          log.warn('Could not load historical activities', {
            path: priorActivitiesPath,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }
    }

    // Load events data (planned workouts)
    let eventsData: EventData[] = [];
    let hasPlanData = false;

    if (existsSync(eventsPath)) {
      console.log(`📥 Loading planned workouts from ${eventsPath}...`);
      eventsData = await loadEventsData(eventsPath);
      hasPlanData = true;
      console.log(`✓ Loaded ${eventsData.length} planned workouts\n`);
    } else {
      console.log(`ℹ️  No planned workouts file found (${eventsPath})`);
      console.log('   Plan vs Actual comparison will be skipped.\n');
    }

    // Analyze wellness
    console.log('🏥 Analyzing wellness data...');
    const wellnessSummary = analyzeWellness(wellnessData, mondayStr);
    console.log(`✓ Wellness analysis complete`);
    console.log(`  • Avg HRV: ${wellnessSummary.avg_hrv_rmssd} ms`);
    console.log(`  • Avg Resting HR: ${wellnessSummary.avg_resting_hr} bpm`);
    console.log(`  • Avg Sleep: ${wellnessSummary.avg_sleep_hours} hours`);
    console.log(`  • HRV Trend: ${wellnessSummary.hrv_trend}\n`);

    // Calculate fitness metrics
    console.log('💪 Calculating fitness metrics...');
    const { ctl, atl, tsb } = calculateFitnessWithHistory(
      [...historicalActivities, ...activitiesData],
      monday
    );
    console.log(`✓ Fitness metrics calculated`);
    console.log(`  • CTL (Fitness): ${ctl}`);
    console.log(`  • ATL (Fatigue): ${atl}`);
    console.log(`  • TSB (Form): ${tsb}\n`);

    // Analyze training
    console.log('🏋️  Analyzing training data...');
    const trainingSummary = analyzeTraining(activitiesData, mondayStr, ctl, atl, previousWeekLoad);
    console.log(`✓ Training analysis complete`);
    console.log(`  • Total Load: ${trainingSummary.total_load_tss} TSS`);
    console.log(`  • Total Hours: ${trainingSummary.total_hours}h`);
    console.log(`  • Activities: ${trainingSummary.activities_count}`);
    console.log(`  • Rest Days: ${trainingSummary.rest_days}\n`);

    // Analyze recovery
    console.log('⚡ Analyzing recovery status...');
    const recoveryAnalysis = analyzeRecovery(
      wellnessData,
      wellnessSummary,
      trainingSummary,
      ctl,
      atl,
      tsb
    );
    console.log(`✓ Recovery analysis complete`);
    console.log(`  • Overall Status: ${recoveryAnalysis.overall_status}`);
    console.log(`  • HRV Status: ${recoveryAnalysis.hrv_status}`);
    console.log(`  • Sleep Status: ${recoveryAnalysis.sleep_status}`);
    console.log(`  • Red Flags: ${recoveryAnalysis.red_flags.length}\n`);

    // Compare plan vs actual (if plan data available)
    let planComparison = null;
    if (hasPlanData && eventsData.length > 0) {
      console.log('📋 Comparing plan vs actual...');
      planComparison = comparePlanVsActual(eventsData, activitiesData, monday);
      console.log(`✓ Plan comparison complete`);
      console.log(`  • Adherence Rate: ${planComparison.adherence_summary.adherence_rate}%`);
      console.log(
        `  • Matched Workouts: ${planComparison.adherence_summary.matched}/${planComparison.adherence_summary.total_planned}`
      );
      console.log(`  • Missed Workouts: ${planComparison.adherence_summary.missed}`);
      console.log(`  • Unplanned Workouts: ${planComparison.adherence_summary.unplanned}\n`);

      // Generate plan comparison summary
      console.log('📄 Generating plan comparison summary...');
      const planSummaryPath = generatePlanComparisonSummary(planComparison, {
        weekStart: mondayStr,
        outputDir: reportsTrainingDir,
      });
      console.log(`✓ Saved to: ${planSummaryPath}\n`);
    }

    // Determine athlete ID
    const athleteId =
      wellnessData[0]?.athlete_id ||
      activitiesData[0]?.athlete_id ||
      eventsData[0]?.athlete_id ||
      'unknown';

    // Create weekly analysis
    const weeklyAnalysis = {
      source: 'intervals.icu' as const,
      week_start_date: weekStart,
      week_end_date: weekEnd,
      athlete_id: athleteId,
      generated_at: new Date().toISOString(),
      wellness_summary: wellnessSummary,
      training_summary: trainingSummary,
      daily_wellness: wellnessData,
      activities: activitiesData,
      recovery_analysis: recoveryAnalysis,
      plan_comparison: planComparison,
      tags: [`week-${mondayStr}`],
    };

    // Save analysis
    const analysisPath = join(dataDir, `${mondayStr}_weekly-analysis.json`);
    mkdirSync(dirname(analysisPath), { recursive: true });

    console.log('💾 Saving weekly analysis...');
    writeFileSync(analysisPath, JSON.stringify(weeklyAnalysis, null, 2), 'utf-8');
    console.log(`✓ Saved to: ${analysisPath}\n`);

    // Generate recovery summary
    console.log('📄 Generating recovery summary...');
    const recoverySummaryPath = generateRecoverySummary(
      recoveryAnalysis,
      wellnessSummary,
      trainingSummary,
      ctl,
      atl,
      tsb,
      { weekStart: mondayStr, outputDir: reportsTrainingDir }
    );
    console.log(`✓ Saved to: ${recoverySummaryPath}\n`);

    // Summary
    console.log('✅ Weekly analysis complete!\n');
    console.log('📊 Analysis Summary:');
    console.log(`   Week: ${weekStart} to ${weekEnd}`);
    console.log(`   Wellness Days: ${wellnessSummary.days_with_data}/7`);
    console.log(`   Activities: ${trainingSummary.activities_count}`);
    console.log(`   Training Load: ${trainingSummary.total_load_tss} TSS`);
    console.log(`   Fitness (CTL): ${ctl}`);
    console.log(`   Form (TSB): ${tsb}`);
    console.log('');
    return weeklyAnalysis;
  } catch (error) {
    log.error('Error analyzing week', {
      error: error instanceof Error ? error.message : String(error),
    });
    console.error('\n❌ Error analyzing week:\n');

    if (error instanceof Error) {
      console.error(`   ${error.message}`);
    } else {
      console.error(`   ${String(error)}`);
    }

    console.error('');
    process.exit(1);
  }
}

// Run if called directly
const currentFile = resolve(fileURLToPath(import.meta.url));
const argvFile = process.argv[1] ? resolve(process.argv[1]) : null;
const isMainModule = argvFile && currentFile === argvFile;

if (isMainModule) {
  const options = parseCliArgs();

  // Handle --compare flag
  if (options.compare !== undefined) {
    const minimumComparisonWeeks = 2;
    const numWeeks = Number(options.compare);
    let endMonday: Date;
    try {
      endMonday = calculateMondayFromOptions(options);
    } catch (error) {
      console.error(`❌ ${error instanceof Error ? error.message : String(error)}`);
      process.exit(1);
    }
    const oldestMonday = addDays(endMonday, -DAYS_PER_WEEK * (numWeeks - 1));
    if (
      !/^\d+$/.test(options.compare) ||
      !Number.isSafeInteger(numWeeks) ||
      numWeeks < minimumComparisonWeeks ||
      isNaN(oldestMonday.getTime()) ||
      oldestMonday.getFullYear() < 0
    ) {
      console.error('❌ --compare requires a whole number >= 2 (e.g., --compare 4)');
      process.exit(1);
    }

    const dataDir = options.output || 'data/training/analysis';

    try {
      runComparison(numWeeks, endMonday, dataDir);
    } catch (error) {
      console.error('Unhandled error:', error);
      process.exit(1);
    }
  } else {
    // Regular single-week analysis
    analyzeWeek().catch((error) => {
      console.error('Unhandled error:', error);
      process.exit(1);
    });
  }
}

/**
 * Load weekly analysis file for a specific Monday date
 */
function loadWeeklyAnalysis(mondayStr: string, dataDir: string): WeeklyAnalysis | null {
  const analysisPath = join(dataDir, `${mondayStr}_weekly-analysis.json`);

  if (!existsSync(analysisPath)) {
    return null;
  }

  try {
    const content = readFileSync(analysisPath, 'utf-8');
    return JSON.parse(content) as WeeklyAnalysis;
  } catch {
    console.warn(`⚠️  Could not parse analysis file: ${analysisPath}`);
    return null;
  }
}

/**
 * Extract comparison data from weekly analysis
 */
function extractComparisonData(analysis: WeeklyAnalysis): WeeklyComparisonData {
  const { wellness_summary, training_summary, recovery_analysis } = analysis;

  return {
    week_start: analysis.week_start_date,
    week_end: analysis.week_end_date,
    ctl: training_summary.ctl ?? 0,
    atl: training_summary.atl ?? 0,
    tsb: training_summary.tsb ?? 0,
    total_tss: training_summary.total_load_tss,
    total_hours: training_summary.total_hours,
    activities_count: training_summary.activities_count,
    avg_hrv: wellness_summary.avg_hrv_rmssd ?? null,
    avg_sleep_hours: wellness_summary.avg_sleep_hours ?? null,
    avg_resting_hr: wellness_summary.avg_resting_hr ?? null,
    rest_days: training_summary.rest_days,
    recovery_status: recovery_analysis.overall_status,
  };
}

/**
 * Calculate trend indicator
 */
function getTrendIndicator(current: number | null, previous: number | null): string {
  if (current === null || previous === null) return '—';
  const diff = current - previous;
  const pct = previous !== 0 ? Math.round((diff / Math.abs(previous)) * 100) : 0;

  if (Math.abs(pct) < 3) return '→';
  return diff > 0 ? `↑ +${pct}%` : `↓ ${pct}%`;
}

/**
 * Generate multi-week comparison report
 */
function generateComparisonReport(weeks: WeeklyComparisonData[]): string {
  const reportsDir = 'reports/training';
  mkdirSync(reportsDir, { recursive: true });

  const newestWeek = weeks[0];
  const oldestWeek = weeks[weeks.length - 1];
  const outputPath = join(reportsDir, `${newestWeek.week_start}_comparison-${weeks.length}w.md`);

  // Calculate trends (newest vs oldest)
  const ctlTrend = getTrendIndicator(newestWeek.ctl, oldestWeek.ctl);
  const tsbTrend = getTrendIndicator(newestWeek.tsb, oldestWeek.tsb);
  const loadTrend = getTrendIndicator(newestWeek.total_tss, oldestWeek.total_tss);
  const hrvTrend = getTrendIndicator(newestWeek.avg_hrv, oldestWeek.avg_hrv);

  // Calculate averages
  const avgTss = Math.round(weeks.reduce((sum, w) => sum + w.total_tss, 0) / weeks.length);
  const avgHours = (weeks.reduce((sum, w) => sum + w.total_hours, 0) / weeks.length).toFixed(1);
  const avgActivities = Math.round(
    weeks.reduce((sum, w) => sum + w.activities_count, 0) / weeks.length
  );

  // Build report
  const lines: string[] = [
    `# ${weeks.length}-Week Training Comparison`,
    '',
    `**Period**: ${oldestWeek.week_start} to ${newestWeek.week_end}`,
    `**Generated**: ${new Date().toISOString()}`,
    '',
    '---',
    '',
    '## 📈 Trends Overview',
    '',
    '| Metric | Oldest Week | Newest Week | Trend |',
    '|--------|-------------|-------------|-------|',
    `| CTL (Fitness) | ${oldestWeek.ctl} | ${newestWeek.ctl} | ${ctlTrend} |`,
    `| TSB (Form) | ${oldestWeek.tsb} | ${newestWeek.tsb} | ${tsbTrend} |`,
    `| Weekly Load (TSS) | ${oldestWeek.total_tss} | ${newestWeek.total_tss} | ${loadTrend} |`,
    `| Avg HRV | ${oldestWeek.avg_hrv ?? 'N/A'} | ${newestWeek.avg_hrv ?? 'N/A'} | ${hrvTrend} |`,
    '',
    '## 📊 Weekly Breakdown',
    '',
    '| Week | TSS | Hours | Activities | CTL | ATL | TSB | HRV | Sleep | Recovery |',
    '|------|-----|-------|------------|-----|-----|-----|-----|-------|----------|',
  ];

  // Add each week (newest first)
  for (const week of weeks) {
    const hrvStr = week.avg_hrv !== null ? `${week.avg_hrv}` : 'N/A';
    const sleepStr = week.avg_sleep_hours !== null ? `${week.avg_sleep_hours}h` : 'N/A';
    lines.push(
      `| ${week.week_start} | ${week.total_tss} | ${week.total_hours}h | ${week.activities_count} | ${week.ctl} | ${week.atl} | ${week.tsb} | ${hrvStr} | ${sleepStr} | ${week.recovery_status} |`
    );
  }

  lines.push(
    '',
    '## 📉 Period Averages',
    '',
    `- **Avg Weekly TSS**: ${avgTss}`,
    `- **Avg Weekly Hours**: ${avgHours}h`,
    `- **Avg Activities/Week**: ${avgActivities}`,
    '',
    '## 💡 Fitness Trajectory',
    ''
  );

  // Fitness trajectory assessment
  const ctlChange = newestWeek.ctl - oldestWeek.ctl;
  if (ctlChange > 5) {
    lines.push('✅ **Building**: CTL increasing steadily. Fitness is improving.');
  } else if (ctlChange > 0) {
    lines.push('→ **Maintaining**: CTL relatively stable. Consider progressive overload.');
  } else if (ctlChange > -5) {
    lines.push('⚠️ **Slight Decline**: CTL slightly decreasing. May need to increase volume.');
  } else {
    lines.push('🔴 **Declining**: CTL dropping significantly. Review training consistency.');
  }

  // TSB assessment
  lines.push('');
  if (newestWeek.tsb > 15) {
    lines.push('💤 **Form**: Well-rested. Good for race or key workout.');
  } else if (newestWeek.tsb > 0) {
    lines.push('⚡ **Form**: Fresh. Ready for normal training.');
  } else if (newestWeek.tsb > -20) {
    lines.push('💪 **Form**: Productive fatigue. Normal training adaptation.');
  } else if (newestWeek.tsb > -35) {
    lines.push('⚠️ **Form**: Fatigued. Monitor recovery closely.');
  } else {
    lines.push('🔴 **Form**: Overreaching territory. Consider recovery week.');
  }

  lines.push('', '---', '', '*Generated by intervals.icu Weekly Analysis*', '');

  const content = lines.join('\n');
  writeFileSync(outputPath, content, 'utf-8');

  return outputPath;
}

/**
 * Run multi-week comparison analysis
 */
function runComparison(numWeeks: number, endMonday: Date, dataDir: string): void {
  console.log(`📊 intervals.icu ${numWeeks}-Week Comparison\n`);

  const weeks: WeeklyComparisonData[] = [];
  const missingWeeks: string[] = [];

  // Load weeks (newest to oldest)
  for (let i = 0; i < numWeeks; i++) {
    const monday = addDays(endMonday, -7 * i);
    const mondayStr = formatDate(monday);

    const analysis = loadWeeklyAnalysis(mondayStr, dataDir);

    if (analysis) {
      weeks.push(extractComparisonData(analysis));
      console.log(`✓ Loaded week: ${mondayStr}`);
    } else {
      missingWeeks.push(mondayStr);
      console.log(`⚠️  Missing week: ${mondayStr}`);
    }
  }

  if (weeks.length === 0) {
    console.error('\n❌ No weekly analysis files found.');
    console.error('   Run: npm run intervals:analyze -- --date YYYY-MM-DD');
    console.error('   for each week you want to compare.\n');
    process.exit(1);
  }

  if (weeks.length < 2) {
    console.error('\n❌ Need at least 2 weeks for comparison.');
    console.error(`   Found ${weeks.length} week(s), missing ${missingWeeks.length}.\n`);
    process.exit(1);
  }

  console.log(`\n📈 Comparing ${weeks.length} weeks...\n`);

  // Generate comparison report
  const reportPath = generateComparisonReport(weeks);
  console.log(`✓ Comparison report saved to: ${reportPath}\n`);

  // Print summary to console
  const newest = weeks[0];
  const oldest = weeks[weeks.length - 1];

  console.log('📊 Comparison Summary:');
  console.log(`   Period: ${oldest.week_start} to ${newest.week_end}`);
  console.log(`   Weeks analyzed: ${weeks.length}`);
  console.log(
    `   CTL change: ${oldest.ctl} → ${newest.ctl} (${newest.ctl - oldest.ctl > 0 ? '+' : ''}${newest.ctl - oldest.ctl})`
  );
  console.log(`   Current TSB: ${newest.tsb}`);
  console.log(
    `   Avg Weekly TSS: ${Math.round(weeks.reduce((s, w) => s + w.total_tss, 0) / weeks.length)}`
  );

  if (missingWeeks.length > 0) {
    console.log(`\n⚠️  Missing weeks: ${missingWeeks.join(', ')}`);
    console.log('   Run intervals:fetch and intervals:analyze for these weeks to include them.');
  }

  console.log('');
}

export type { AnalyzeOptions };
export {
  analyzeWeek,
  parseCliArgs,
  runComparison,
  loadWeeklyAnalysis,
  extractComparisonData,
  getTrendIndicator,
  generateComparisonReport,
};
export { calculateMondayFromOptions } from '../utils/cli-helpers.js';

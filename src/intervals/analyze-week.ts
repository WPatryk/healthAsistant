#!/usr/bin/env tsx
/**
 * Weekly Analysis Generator
 *
 * Analyzes a week of training and wellness data from intervals.icu
 * and generates comprehensive weekly analysis reports.
 *
 * Usage:
 *   npm run intervals:analyze                     # Current week
 *   npm run intervals:analyze -- --date 2025-11-18  # Specific week
 *   npm run intervals:analyze -- --week last      # Last week
 */

import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { parseArgs } from 'node:util';
import { getMondayOfWeek, formatDate, getWeekRange, addDays } from '../utils/date-helpers.js';
import { analyzeWellness, loadWellnessData } from './analyze-wellness.js';
import { analyzeTraining, loadActivitiesData } from './analyze-training.js';
import { calculateFitnessWithHistory } from './calculate-fitness.js';
import { analyzeRecovery } from './analyze-recovery.js';
import { generateRecoverySummary } from './generate-recovery-summary.js';
import { generatePlanComparisonSummary } from './generate-plan-comparison-summary.js';
import { comparePlanVsActual } from './plan-comparison/index.js';
import type { EventData } from '../types/intervals-types.js';
import { readFileSync } from 'fs';

/**
 * CLI Options
 */
interface AnalyzeOptions {
  date?: string; // Specific date (any day in the week)
  week?: string; // 'last', 'current', or number of weeks ago
  output?: string; // Custom output directory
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
 * Calculate the Monday date based on options
 */
function calculateMondayDate(options: AnalyzeOptions): Date {
  if (options.date) {
    const date = new Date(options.date);
    if (isNaN(date.getTime())) {
      throw new Error(`Invalid date format: ${options.date}. Use YYYY-MM-DD format.`);
    }
    return getMondayOfWeek(date);
  }

  if (options.week) {
    const today = new Date();
    const currentMonday = getMondayOfWeek(today);

    if (options.week === 'current') {
      return currentMonday;
    }

    if (options.week === 'last') {
      return addDays(currentMonday, -7);
    }

    const weeksAgo = parseInt(options.week, 10);
    if (isNaN(weeksAgo) || weeksAgo < 0) {
      throw new Error(`Invalid week value: ${options.week}`);
    }

    return addDays(currentMonday, -7 * weeksAgo);
  }

  return getMondayOfWeek(new Date());
}

/**
 * Main analyze function
 */
async function analyzeWeek(): Promise<void> {
  console.log('📊 intervals.icu Weekly Analysis Generator\n');

  const options = parseCliArgs();
  const monday = calculateMondayDate(options);
  const mondayStr = formatDate(monday);
  const { monday: weekStart, sunday: weekEnd } = getWeekRange(monday);

  console.log(`📅 Analyzing week: ${weekStart} to ${weekEnd}\n`);

  try {
    // Load wellness data
    const wellnessDir = options.output || 'data/health/wellness';
    const wellnessPath = join(wellnessDir, `${mondayStr}_wellness.json`);

    if (!existsSync(wellnessPath)) {
      console.error(`❌ Wellness data not found: ${wellnessPath}`);
      console.error('   Run: npm run intervals:fetch -- --date ${mondayStr}\n');
      process.exit(1);
    }

    console.log(`📥 Loading wellness data from ${wellnessPath}...`);
    const wellnessData = await loadWellnessData(wellnessPath);
    console.log(`✓ Loaded ${wellnessData.length} wellness records\n`);

    // Load activities data
    const dataDir = options.output || 'data/training/analysis';
    const reportsTrainingDir = 'reports/training';
    const activitiesPath = join(dataDir, `${mondayStr}_activities.json`);

    if (!existsSync(activitiesPath)) {
      console.error(`❌ Activities data not found: ${activitiesPath}`);
      console.error(`   Run: npm run intervals:fetch -- --date ${mondayStr}\n`);
      process.exit(1);
    }

    console.log(`📥 Loading activities data from ${activitiesPath}...`);
    const activitiesData = await loadActivitiesData(activitiesPath);
    console.log(`✓ Loaded ${activitiesData.length} activities\n`);

    // Load events data (planned workouts)
    const eventsPath = join(dataDir, `${mondayStr}_events.json`);
    let eventsData: EventData[] = [];
    let hasPlanData = false;

    if (existsSync(eventsPath)) {
      console.log(`📥 Loading planned workouts from ${eventsPath}...`);
      const eventsFile = JSON.parse(readFileSync(eventsPath, 'utf-8')) as { events?: EventData[] };
      eventsData = eventsFile.events || [];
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
    const { ctl, atl, tsb } = calculateFitnessWithHistory(activitiesData, monday);
    console.log(`✓ Fitness metrics calculated`);
    console.log(`  • CTL (Fitness): ${ctl}`);
    console.log(`  • ATL (Fatigue): ${atl}`);
    console.log(`  • TSB (Form): ${tsb}\n`);

    // Analyze training
    console.log('🏋️  Analyzing training data...');
    const trainingSummary = analyzeTraining(activitiesData, mondayStr, ctl, atl, 0);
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
  } catch (error) {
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
  analyzeWeek().catch((error) => {
    console.error('Unhandled error:', error);
    process.exit(1);
  });
}

export { analyzeWeek, parseCliArgs, calculateMondayDate };

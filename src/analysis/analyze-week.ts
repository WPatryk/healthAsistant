import type { NutritionDataFile, NutritionPlanFile } from '../types/nutrition-types.js';
import { addDays, formatDate } from '../utils/date-helpers.js';
import { resolveWeekReference } from '../utils/cli-helpers.js';
import type { CoreOptions } from './analyze-day.js';
import { buildDay } from './build-day.js';
import { buildWeek } from './build-week.js';
import { AnalysisError } from './errors.js';
import { loadNutritionLog, loadNutritionPlan } from './sources.js';
import type { DayAnalysis, WeekAnalysis } from './types.js';

const DAYS_IN_WEEK = 7;

/**
 * Analyse one Monday-to-Sunday week: imported intake from the week's nutrition log,
 * compared with the nutrition plan's targets, and against the previous week's intake.
 * Reads only; writes nothing.
 *
 * @param weekRef - A real `YYYY-MM-DD` date (any day of the week), `current`, `last`, or a
 *   whole number of weeks ago (`0` is the current week)
 * @throws AnalysisError `invalid_input` for any other reference (before any read);
 *   `invalid_file` for an unreadable or invalid log or plan, including the previous week's log.
 */
export async function analyzeWeek(
  weekRef: string,
  options: CoreOptions = {}
): Promise<WeekAnalysis> {
  return (await analyzeWeekWithPlan(weekRef, options)).analysis;
}

/** {@link analyzeWeek} that also returns the week's plan, so training comparison reads it once. */
export async function analyzeWeekWithPlan(
  weekRef: string,
  options: CoreOptions = {}
): Promise<{ analysis: WeekAnalysis; plan: NutritionPlanFile | null }> {
  let monday: Date;
  try {
    monday = resolveWeekReference(weekRef);
  } catch (error) {
    throw new AnalysisError(
      'invalid_input',
      error instanceof Error ? error.message : String(error)
    );
  }
  const root = options.root ?? process.cwd();
  const weekStart = formatDate(monday);
  const previousMonday = addDays(monday, -DAYS_IN_WEEK);
  const previousStart = formatDate(previousMonday);

  const log = await loadNutritionLog(root, weekStart);
  const plan = await loadNutritionPlan(root, weekStart);
  const previousLog = await loadNutritionLog(root, previousStart);

  const daysOf = (
    start: Date,
    startText: string,
    weekLog: NutritionDataFile | null,
    weekPlan: NutritionPlanFile | null
  ): DayAnalysis[] =>
    Array.from({ length: DAYS_IN_WEEK }, (_, offset) =>
      buildDay(formatDate(addDays(start, offset)), startText, weekLog, weekPlan)
    );

  const analysis = buildWeek(weekStart, daysOf(monday, weekStart, log, plan), {
    weekStart: previousStart,
    days: daysOf(previousMonday, previousStart, previousLog, null),
  });
  return { analysis, plan };
}

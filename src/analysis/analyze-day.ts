import { formatDate, getMondayOfWeek, isIsoDate, parseIsoDate } from '../utils/date-helpers.js';
import { buildDay } from './build-day.js';
import { AnalysisError } from './errors.js';
import { loadNutritionLog, loadNutritionPlan } from './sources.js';
import type { DayAnalysis } from './types.js';

/** The only option of the analysis core (ADR 0002). */
export interface CoreOptions {
  /** Data root containing `data/`; defaults to the current working directory. */
  root?: string;
}

/**
 * Analyse one local calendar day: imported intake from the week's nutrition log,
 * compared with the nutrition plan's target for that date. Reads only; writes nothing.
 *
 * @throws AnalysisError `invalid_input` for a date that is not a real YYYY-MM-DD date
 *   (before any read); `invalid_file` for an unreadable or invalid log or plan.
 */
export async function analyzeDay(date: string, options: CoreOptions = {}): Promise<DayAnalysis> {
  if (!isIsoDate(date)) {
    throw new AnalysisError(
      'invalid_input',
      `Invalid calendar date "${date}". Use a real YYYY-MM-DD date.`
    );
  }
  const root = options.root ?? process.cwd();
  const weekStart = formatDate(getMondayOfWeek(parseIsoDate(date)));

  const log = await loadNutritionLog(root, weekStart);
  const plan = await loadNutritionPlan(root, weekStart);
  return buildDay(date, weekStart, log, plan);
}

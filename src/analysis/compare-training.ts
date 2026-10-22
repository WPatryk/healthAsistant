import type { CoreOptions } from './analyze-day.js';
import { analyzeWeekWithPlan } from './analyze-week.js';
import { buildTraining } from './build-training.js';
import { loadActivities } from './sources.js';
import type { TrainingComparison } from './types.js';

/**
 * Compare a week's planned training (the nutritionist plan) with its recorded activities,
 * beside the week's nutrition analysis. Reads only; writes nothing.
 *
 * @param weekRef - As for {@link analyzeWeek}
 * @throws AnalysisError `invalid_input` for an invalid reference (before any read);
 *   `invalid_file` for an unreadable or invalid nutrition log, plan or activities file,
 *   including a pending publication marker or a hash mismatch (`fileType: 'activities'`).
 */
export async function compareTraining(
  weekRef: string,
  options: CoreOptions = {}
): Promise<TrainingComparison> {
  const { analysis, plan } = await analyzeWeekWithPlan(weekRef, options);
  const activities = await loadActivities(options.root ?? process.cwd(), analysis.weekStart);
  return buildTraining(analysis, plan, activities);
}

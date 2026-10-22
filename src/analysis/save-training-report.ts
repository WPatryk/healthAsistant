import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { writeFileAtomic } from '../utils/atomic-write.js';
import type { CoreOptions } from './analyze-day.js';
import { compareTraining } from './compare-training.js';
import { AnalysisError } from './errors.js';
import { render } from './render.js';
import { weekReportPath } from './save-week-report.js';
import type { SavedTrainingReport } from './types.js';

/**
 * Compare a week's training and save it, with the nutrition content, as the weekly markdown
 * report, replacing an existing report for the same week. A week with no logged nutrition
 * days is never saved (`saved: false`, D23), whatever the activities.
 *
 * Same path, order and error mapping as `saveWeekReport`: the comparison must succeed and the
 * markdown must be fully rendered before anything is written; the write is atomic, so a
 * failure leaves an existing report unchanged.
 *
 * @throws AnalysisError as {@link compareTraining}; `io` when the report cannot be written.
 */
export async function saveTrainingWeekReport(
  weekRef: string,
  options: CoreOptions = {}
): Promise<SavedTrainingReport> {
  const comparison = await compareTraining(weekRef, options);
  const path = weekReportPath(comparison.weekStart);
  if (comparison.nutrition.kind === 'no_logged_days') {
    return { comparison, path, replaced: false, saved: false };
  }

  const markdown = render(comparison, 'markdown');
  const target = join(options.root ?? process.cwd(), path);
  try {
    const replaced = await exists(target);
    await writeFileAtomic(target, markdown);
    return { comparison, path, replaced, saved: true };
  } catch (error) {
    throw new AnalysisError(
      'io',
      `Cannot write report ${target}: ${error instanceof Error ? error.message : String(error)}`,
      { fileType: 'report', path: target }
    );
  }
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') {
      return false;
    }
    throw error;
  }
}

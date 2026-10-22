import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { writeFileAtomic } from '../utils/atomic-write.js';
import type { CoreOptions } from './analyze-day.js';
import { analyzeWeek } from './analyze-week.js';
import { AnalysisError } from './errors.js';
import { render } from './render.js';
import type { SavedReport } from './types.js';

/** Data-root-relative path of the saved report for the week starting `weekStart` (CONTRACTS §4). */
export const weekReportPath = (weekStart: string): string =>
  `reports/nutrition/${weekStart}_nutrition-week-report.md`;

/**
 * Analyse a week and save it as a markdown report, replacing an existing report for the
 * same week. A week with no logged days is never saved (`saved: false`, D23).
 *
 * The analysis must succeed and the markdown must be fully rendered before anything is
 * written; the write itself is atomic, so a failure leaves an existing report unchanged.
 *
 * @throws AnalysisError `invalid_input` / `invalid_file` as {@link analyzeWeek}; `io` when
 *   the report cannot be written.
 */
export async function saveWeekReport(
  weekRef: string,
  options: CoreOptions = {}
): Promise<SavedReport> {
  const analysis = await analyzeWeek(weekRef, options);
  const path = weekReportPath(analysis.weekStart);
  if (analysis.kind === 'no_logged_days') {
    return { analysis, path, replaced: false, saved: false };
  }

  const markdown = render(analysis, 'markdown');
  const target = join(options.root ?? process.cwd(), path);
  try {
    const replaced = await exists(target);
    await writeFileAtomic(target, markdown);
    return { analysis, path, replaced, saved: true };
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

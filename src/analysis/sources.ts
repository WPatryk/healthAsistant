/**
 * Source loaders for the analysis core. Each returns null when its file is missing
 * and throws `AnalysisError{code:'invalid_file'}` naming the file and the first
 * failing field when the file is unreadable, not JSON or invalid. Nothing is written.
 *
 * Deliberately avoids the shared logger: importing it creates a `logs/` directory
 * in the working directory, and analysis must write nothing.
 */

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  validateNutritionDataFile,
  validateNutritionPlanFile,
  type FileValidation,
  type NutritionDataFile,
  type NutritionPlanFile,
} from '../types/nutrition-types.js';
import { assertWeekPublication } from '../repositories/weekly-storage.js';
import { validateActivitiesFile, type Activity } from './activities.js';
import { AnalysisError } from './errors.js';

/** Data-root-relative paths, also used by `render` to name the source files. */
export const nutritionLogPath = (weekStart: string): string =>
  `data/nutrition/logs/${weekStart}_nutrition.json`;
export const nutritionPlanPath = (weekStart: string): string =>
  `data/nutrition/plans/week-${weekStart}.json`;

export const activitiesPath = (weekStart: string): string =>
  `data/training/analysis/${weekStart}_activities.json`;

type SourceFileType = 'nutrition_log' | 'nutrition_plan' | 'activities';

const LABELS: Record<SourceFileType, string> = {
  nutrition_log: 'nutrition log',
  nutrition_plan: 'nutrition plan',
  activities: 'activities file',
};

async function loadJsonFile<T>(
  path: string,
  fileType: SourceFileType,
  validate: (data: unknown) => FileValidation<T>
): Promise<T | null> {
  const fail = (detail: string): AnalysisError =>
    new AnalysisError('invalid_file', `Invalid ${LABELS[fileType]} ${path}: ${detail}`, {
      fileType,
      path,
    });

  let content: string;
  try {
    content = await readFile(path, 'utf-8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null;
    }
    throw fail(`cannot be read (${error instanceof Error ? error.message : String(error)})`);
  }

  let data: unknown;
  try {
    data = JSON.parse(content);
  } catch (error) {
    throw fail(`not valid JSON (${error instanceof Error ? error.message : String(error)})`);
  }

  const validation = validate(data);
  if (!validation.ok) {
    throw fail(`${validation.issue.field}: ${validation.issue.message}`);
  }
  return validation.data;
}

/** Load the imported weekly nutrition log for the week starting `weekStart`. */
export function loadNutritionLog(
  root: string,
  weekStart: string
): Promise<NutritionDataFile | null> {
  return loadJsonFile(join(root, nutritionLogPath(weekStart)), 'nutrition_log', (data) =>
    validateNutritionDataFile(data, weekStart)
  );
}

/** Load the nutritionist's plan for the week starting `weekStart`. */
export function loadNutritionPlan(
  root: string,
  weekStart: string
): Promise<NutritionPlanFile | null> {
  return loadJsonFile(join(root, nutritionPlanPath(weekStart)), 'nutrition_plan', (data) =>
    validateNutritionPlanFile(data, weekStart)
  );
}

/**
 * Load the stored activities for the week starting `weekStart`. Returns null when there is
 * no file and no publication marker. A pending marker, a hash mismatch or a marker without
 * its file raise `invalid_file` (CONTRACTS §1.4); an unmarked legacy file is read normally.
 */
export async function loadActivities(root: string, weekStart: string): Promise<Activity[] | null> {
  const path = join(root, activitiesPath(weekStart));
  try {
    assertWeekPublication(weekStart, undefined, { root });
  } catch (error) {
    throw new AnalysisError(
      'invalid_file',
      `Invalid ${LABELS.activities} ${path}: ${error instanceof Error ? error.message : String(error)}`,
      { fileType: 'activities', path }
    );
  }
  return loadJsonFile(path, 'activities', (data) => validateActivitiesFile(data, weekStart));
}

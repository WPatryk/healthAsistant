/**
 * Analysis core: the single public module shared by every consumer (ADR 0002).
 * Code outside `src/analysis/` imports only from here.
 *
 * Expected outcomes (not logged, no target set) are returned as values; invalid
 * input, broken files and I/O failures throw `AnalysisError`.
 */

export { analyzeDay } from './analyze-day.js';
export { analyzeWeek } from './analyze-week.js';
export { compareTraining } from './compare-training.js';
export { saveWeekReport } from './save-week-report.js';
export { saveTrainingWeekReport } from './save-training-report.js';
export { render } from './render.js';
export { AnalysisError, exitCodeFor, httpStatusFor } from './errors.js';

export type { RenderOptions } from './render.js';
export type { CoreOptions } from './analyze-day.js';
export type { AnalysisErrorCode, AnalysisFileType } from './errors.js';
export type {
  DayAnalysis,
  Fiber,
  MacroEnergyShare,
  Nutrient,
  NutrientComparison,
  Coverage,
  Observation,
  PlannedTraining,
  PreviousWeek,
  RecordedTraining,
  SavedReport,
  SavedTrainingReport,
  StatusCount,
  TargetState,
  TrainingComparison,
  TrainingDay,
  TrainingMismatch,
  Warning,
  WeekAnalysis,
} from './types.js';

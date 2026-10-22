/**
 * Analysis core: the single public module shared by every consumer (ADR 0002).
 * Code outside `src/analysis/` imports only from here.
 *
 * Expected outcomes (not logged, no target set) are returned as values; invalid
 * input, broken files and I/O failures throw `AnalysisError`.
 */

export { analyzeDay } from './analyze-day.js';
export { render } from './render.js';
export { AnalysisError, exitCodeFor, httpStatusFor } from './errors.js';

export type { CoreOptions } from './analyze-day.js';
export type { AnalysisErrorCode, AnalysisFileType } from './errors.js';
export type {
  DayAnalysis,
  Fiber,
  MacroEnergyShare,
  Nutrient,
  NutrientComparison,
  TargetState,
  Warning,
} from './types.js';

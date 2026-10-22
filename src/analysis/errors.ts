/**
 * Errors thrown by the analysis core. Expected outcomes (not logged, no target set)
 * are returned as values; only invalid input, broken files and I/O failures throw.
 */

export type AnalysisErrorCode = 'invalid_input' | 'invalid_file' | 'io';

export type AnalysisFileType =
  | 'nutrition_log'
  | 'nutrition_plan'
  | 'activities'
  | 'wellness'
  | 'training_analysis'
  | 'report';

export class AnalysisError extends Error {
  readonly code: AnalysisErrorCode;
  readonly fileType?: AnalysisFileType;
  /** The CLI may print it; HTTP responses must not send it. */
  readonly path?: string;

  constructor(
    code: AnalysisErrorCode,
    message: string,
    details: { fileType?: AnalysisFileType; path?: string } = {}
  ) {
    super(message);
    this.name = 'AnalysisError';
    this.code = code;
    this.fileType = details.fileType;
    this.path = details.path;
  }
}

/** Exit code for a thrown error: 2 for invalid input, 1 for everything else. */
export function exitCodeFor(error: unknown): 1 | 2 {
  return error instanceof AnalysisError && error.code === 'invalid_input' ? 2 : 1;
}

/** HTTP status for a thrown error: 400 for invalid input, 500 for everything else. */
export function httpStatusFor(error: unknown): 400 | 500 {
  return error instanceof AnalysisError && error.code === 'invalid_input' ? 400 : 500;
}

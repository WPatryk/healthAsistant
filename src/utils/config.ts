/**
 * Project Configuration & Path Resolution
 *
 * Centralized location for project paths and configuration file locations.
 * Uses ESM-compatible path resolution.
 */
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Project root directory (2 levels up from src/utils)
 */
export const PROJECT_ROOT = resolve(__dirname, '../..');

/**
 * Core project directory paths
 */
export const PATHS = {
  /** Project root directory */
  ROOT: PROJECT_ROOT,

  /** Configuration files directory */
  CONFIG_DIR: resolve(PROJECT_ROOT, 'config'),

  /** Data storage root directory */
  DATA_DIR: resolve(PROJECT_ROOT, 'data'),

  /** Training plans data directory */
  TRAINING_PLANS_DIR: resolve(PROJECT_ROOT, 'data/training/plans'),

  /** Screenshots directory for debugging */
  SCREENSHOTS_DIR: resolve(PROJECT_ROOT, 'data/screenshots'),

  /** AI insights output directory */
  AI_INSIGHTS_DIR: resolve(PROJECT_ROOT, 'data/ai-insights'),

  /** Source code directory */
  SRC_DIR: resolve(PROJECT_ROOT, 'src'),

  /** Scrapers source directory */
  SCRAPERS_DIR: resolve(PROJECT_ROOT, 'src/scrapers'),

  /** Tests directory */
  TESTS_DIR: resolve(PROJECT_ROOT, 'tests'),
} as const;

/**
 * Configuration file paths
 */
export const CONFIG_FILES = {
  /** TrainingPeaks credentials and URLs */
  TRAININGPEAKS: resolve(PATHS.CONFIG_DIR, 'trainingpeaks.json'),
} as const;

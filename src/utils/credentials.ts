/**
 * Credentials Management
 *
 * Centralized loading and validation of credentials.
 * Priority: Environment variables > JSON config file
 */
import { existsSync, readFileSync } from 'fs';
import { config as loadEnv } from 'dotenv';
import { CONFIG_FILES, PROJECT_ROOT } from './config.js';
import {
  TrainingPeaksCredentials,
  TrainingPeaksCredentialsSchema,
} from '../types/trainingpeaks-types.js';
import { logger } from './logger.js';
import { resolve } from 'path';

// Load .env file from project root
loadEnv({ path: resolve(PROJECT_ROOT, '.env') });

/**
 * Default TrainingPeaks URLs when not specified in config
 */
const TRAININGPEAKS_DEFAULTS = {
  base_url: 'https://app.trainingpeaks.com',
  calendar_url: 'https://app.trainingpeaks.com/#calendar',
} as const;

/**
 * Loads TrainingPeaks credentials from environment variables or JSON config file.
 *
 * Priority order:
 * 1. Environment variables (TRAININGPEAKS_USERNAME, TRAININGPEAKS_PASSWORD, etc.)
 * 2. JSON config file (config/trainingpeaks.json)
 *
 * @returns Validated TrainingPeaks credentials
 * @throws Error if credentials are missing or invalid
 */
export function loadTrainingPeaksCredentials(): TrainingPeaksCredentials {
  // Try environment variables first
  const envCredentials = loadFromEnvironment();
  if (envCredentials) {
    logger.debug('Loaded TrainingPeaks credentials from environment variables');
    return envCredentials;
  }

  // Fall back to JSON config file
  const fileCredentials = loadFromConfigFile();
  if (fileCredentials) {
    logger.debug('Loaded TrainingPeaks credentials from config file');
    return fileCredentials;
  }

  throw new Error(
    'TrainingPeaks credentials not found. ' +
      'Set TRAININGPEAKS_USERNAME and TRAININGPEAKS_PASSWORD environment variables, ' +
      `or create config file at: ${CONFIG_FILES.TRAININGPEAKS}`
  );
}

/**
 * Attempts to load credentials from environment variables
 */
function loadFromEnvironment(): TrainingPeaksCredentials | null {
  const username = process.env.TRAININGPEAKS_USERNAME;
  const password = process.env.TRAININGPEAKS_PASSWORD;

  if (!username || !password) {
    return null;
  }

  const credentials = {
    username,
    password,
    base_url: process.env.TRAININGPEAKS_BASE_URL || TRAININGPEAKS_DEFAULTS.base_url,
    calendar_url: process.env.TRAININGPEAKS_CALENDAR_URL || TRAININGPEAKS_DEFAULTS.calendar_url,
  };

  return validateCredentials(credentials);
}

/**
 * Attempts to load credentials from JSON config file
 */
function loadFromConfigFile(): TrainingPeaksCredentials | null {
  if (!existsSync(CONFIG_FILES.TRAININGPEAKS)) {
    logger.debug(`Config file not found: ${CONFIG_FILES.TRAININGPEAKS}`);
    return null;
  }

  try {
    const data = readFileSync(CONFIG_FILES.TRAININGPEAKS, 'utf-8');
    const parsed = JSON.parse(data);
    return validateCredentials(parsed);
  } catch (error) {
    throw new Error(
      `Failed to parse credentials file: ${(error as Error).message}`
    );
  }
}

/**
 * Validates credentials against the schema
 */
function validateCredentials(data: unknown): TrainingPeaksCredentials {
  const result = TrainingPeaksCredentialsSchema.safeParse(data);

  if (!result.success) {
    const errors = result.error.errors
      .map((e) => `${e.path.join('.')}: ${e.message}`)
      .join(', ');
    throw new Error(`Invalid credentials: ${errors}`);
  }

  return result.data;
}

/**
 * Checks if TrainingPeaks credentials are available (without loading them)
 */
export function hasTrainingPeaksCredentials(): boolean {
  // Check environment variables
  if (process.env.TRAININGPEAKS_USERNAME && process.env.TRAININGPEAKS_PASSWORD) {
    return true;
  }

  // Check config file
  return existsSync(CONFIG_FILES.TRAININGPEAKS);
}

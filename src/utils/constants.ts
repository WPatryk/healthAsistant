/**
 * Application Constants
 *
 * Centralized location for magic numbers and configuration values.
 */

/**
 * Time-related constants
 */
export const TIME = {
  /** Number of days in a week */
  DAYS_IN_WEEK: 7,
  /** Sunday is the last day of the week (offset from Monday) */
  SUNDAY_OFFSET: 6,
  /** Milliseconds in a second */
  MS_PER_SECOND: 1000,
  /** Seconds in a minute */
  SECONDS_PER_MINUTE: 60,
  /** Minutes in an hour */
  MINUTES_PER_HOUR: 60,
  /** Hours in a day */
  HOURS_PER_DAY: 24,
} as const;

/**
 * API retry configuration
 */
export const RETRY = {
  /** Maximum number of retry attempts */
  MAX_ATTEMPTS: parseInt(process.env.RETRY_MAX_ATTEMPTS || '3', 10),
  /** Initial delay between retries in milliseconds */
  DELAY_MS: parseInt(process.env.RETRY_DELAY_MS || '2000', 10),
  /** Wait time for rate limiting (429 status) in milliseconds */
  RATE_LIMIT_WAIT_MS: 60_000,
} as const;

export const REQUEST = {
  /** Per-attempt deadline, including response-body consumption, in milliseconds */
  DEADLINE_MS: 30_000,
} as const;

/**
 * Cache configuration
 */
export const CACHE = {
  /** Default cache TTL in milliseconds (5 minutes) */
  DEFAULT_TTL_MS: parseInt(process.env.CACHE_TTL_MS || '300000', 10),
} as const;

/**
 * HTTP status codes
 */
export const HTTP_STATUS = {
  OK: 200,
  NOT_FOUND: 404,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  RATE_LIMITED: 429,
  SERVER_ERROR: 500,
} as const;

/**
 * File size limits
 */
export const FILE = {
  /** Minimum expected file size (empty JSON is ~20 bytes) */
  MIN_SIZE_BYTES: 20,
} as const;

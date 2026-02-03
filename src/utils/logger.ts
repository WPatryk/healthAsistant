/**
 * Logging Utility
 *
 * Provides centralized logging with:
 * - Winston for structured logging
 * - Daily rotating file transport
 * - Module-specific loggers
 * - Console output with colors
 */

import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';

/**
 * Log levels in ascending order of severity
 */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  SILENT = 4,
}

/**
 * Parse log level from string
 */
function parseLogLevel(level: string): LogLevel {
  const normalized = level.toLowerCase();
  switch (normalized) {
    case 'debug':
      return LogLevel.DEBUG;
    case 'info':
      return LogLevel.INFO;
    case 'warn':
    case 'warning':
      return LogLevel.WARN;
    case 'error':
      return LogLevel.ERROR;
    case 'silent':
    case 'none':
      return LogLevel.SILENT;
    default:
      return LogLevel.INFO;
  }
}

/**
 * Convert LogLevel enum to Winston level string
 */
function logLevelToWinston(level: LogLevel): string {
  switch (level) {
    case LogLevel.DEBUG:
      return 'debug';
    case LogLevel.INFO:
      return 'info';
    case LogLevel.WARN:
      return 'warn';
    case LogLevel.ERROR:
      return 'error';
    case LogLevel.SILENT:
      return 'error'; // Winston doesn't have silent, use error as minimum
    default:
      return 'info';
  }
}

/**
 * Get logs directory path
 */
function getLogsDir(): string {
  // Use project root /logs directory
  return path.resolve(process.cwd(), 'logs');
}

/**
 * Check if running in test environment
 */
function isTestEnv(): boolean {
  return process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';
}

/**
 * Check if running in CI environment
 */
function isCIEnv(): boolean {
  return process.env.CI === 'true';
}

/**
 * Custom format for console output
 */
const consoleFormat = winston.format.combine(
  winston.format.colorize({ all: true }),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, module, ...meta }) => {
    const moduleStr = module ? `[${module as string}]` : '';
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${String(timestamp)} ${moduleStr} ${level}: ${String(message)}${metaStr}`;
  })
);

/**
 * Custom format for file output
 */
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, module, ...meta }) => {
    const moduleStr = module ? `[${module as string}]` : '';
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${String(timestamp)} ${moduleStr} ${level.toUpperCase()}: ${String(message)}${metaStr}`;
  })
);

/**
 * Create Winston transports based on environment
 */
function createTransports(level: string): winston.transport[] {
  const transports: winston.transport[] = [];

  // Console transport - silent in test, enabled otherwise
  transports.push(
    new winston.transports.Console({
      format: consoleFormat,
      silent: isTestEnv(),
    })
  );

  // File transport - skip in test/CI environments
  if (!isTestEnv() && !isCIEnv()) {
    transports.push(
      new DailyRotateFile({
        dirname: getLogsDir(),
        filename: 'app-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        maxFiles: '7d',
        maxSize: '10m',
        format: fileFormat,
        level: level,
      })
    );

    // Separate error log file
    transports.push(
      new DailyRotateFile({
        dirname: getLogsDir(),
        filename: 'error-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        maxFiles: '14d',
        maxSize: '10m',
        format: fileFormat,
        level: 'error',
      })
    );
  }

  return transports;
}

/**
 * Options for creating a module-specific logger
 */
export interface CreateLoggerOptions {
  /** Module name for identification in logs */
  module: string;
  /** Override default log level */
  level?: 'debug' | 'info' | 'warn' | 'error';
}

/**
 * Module-specific logger interface
 */
export interface ModuleLogger {
  debug(message: string, meta?: Record<string, unknown>): void;
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}

/**
 * Create a module-specific logger
 *
 * @example
 * ```typescript
 * import { createLogger } from './utils/logger';
 *
 * const log = createLogger({ module: 'intervals-client' });
 * log.info('Fetching data', { date: '2026-01-26' });
 * // Output: 14:30:00 [intervals-client] info: Fetching data {"date":"2026-01-26"}
 * ```
 */
export function createLogger(options: CreateLoggerOptions): ModuleLogger {
  const { module } = options;
  const envLevel = process.env.LOG_LEVEL || 'info';
  const level = options.level || envLevel;

  const winstonLogger = winston.createLogger({
    level,
    transports: createTransports(level),
    defaultMeta: { module },
  });

  return {
    debug(message: string, meta?: Record<string, unknown>): void {
      winstonLogger.debug(message, meta);
    },
    info(message: string, meta?: Record<string, unknown>): void {
      winstonLogger.info(message, meta);
    },
    warn(message: string, meta?: Record<string, unknown>): void {
      winstonLogger.warn(message, meta);
    },
    error(message: string, meta?: Record<string, unknown>): void {
      winstonLogger.error(message, meta);
    },
  };
}

/**
 * Legacy Logger class for backward compatibility
 * @deprecated Use createLogger() instead for new code
 */
class Logger {
  private level: LogLevel;
  private winstonLogger: winston.Logger;

  constructor() {
    const envLevel = process.env.LOG_LEVEL || 'info';
    this.level = parseLogLevel(envLevel);

    this.winstonLogger = winston.createLogger({
      level: logLevelToWinston(this.level),
      transports: createTransports(logLevelToWinston(this.level)),
    });
  }

  setLevel(level: LogLevel): void {
    this.level = level;
    this.winstonLogger.level = logLevelToWinston(level);
  }

  getLevel(): LogLevel {
    return this.level;
  }

  debug(...args: unknown[]): void {
    if (this.level <= LogLevel.DEBUG) {
      this.winstonLogger.debug(args.map(String).join(' '));
    }
  }

  info(...args: unknown[]): void {
    if (this.level <= LogLevel.INFO) {
      this.winstonLogger.info(args.map(String).join(' '));
    }
  }

  warn(...args: unknown[]): void {
    if (this.level <= LogLevel.WARN) {
      this.winstonLogger.warn(args.map(String).join(' '));
    }
  }

  error(...args: unknown[]): void {
    if (this.level <= LogLevel.ERROR) {
      this.winstonLogger.error(args.map(String).join(' '));
    }
  }
}

/**
 * Singleton logger instance (legacy)
 * @deprecated Use createLogger() for module-specific logging
 */
export const logger = new Logger();

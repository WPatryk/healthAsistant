/**
 * Custom API Error Classes
 *
 * Provides structured error handling for API requests and response validation.
 */

/**
 * Custom error class for API-related errors
 * Extends the built-in Error class with HTTP status and response information
 *
 * @example
 * ```typescript
 * if (!response.ok) {
 *   throw new IntervalsApiError(
 *     'Failed to fetch data',
 *     response.status,
 *     response
 *   );
 * }
 * ```
 */
export class IntervalsApiError extends Error {
  /**
   * Create a new API error
   *
   * @param message - Error message
   * @param status - HTTP status code (e.g., 404, 500)
   * @param response - Optional Response object for additional context
   * @param cause - Optional underlying error that caused this error
   * @param context - Optional contextual information for debugging
   */
  constructor(
    message: string,
    public readonly status: number,
    public readonly response?: Response,
    public readonly cause?: Error,
    public readonly context?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'IntervalsApiError';

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, IntervalsApiError);
    }
  }

  /**
   * Check if error is a 404 Not Found
   */
  isNotFound(): boolean {
    return this.status === 404;
  }

  /**
   * Check if error is a 401 Unauthorized
   */
  isUnauthorized(): boolean {
    return this.status === 401;
  }

  /**
   * Check if error is a 403 Forbidden
   */
  isForbidden(): boolean {
    return this.status === 403;
  }

  /**
   * Check if error is a 429 Too Many Requests
   */
  isRateLimited(): boolean {
    return this.status === 429;
  }

  /**
   * Check if error is a server error (5xx)
   */
  isServerError(): boolean {
    return this.status >= 500 && this.status < 600;
  }

  /**
   * Check if error is a client error (4xx)
   */
  isClientError(): boolean {
    return this.status >= 400 && this.status < 500;
  }

  /**
   * Get a user-friendly error message
   */
  getUserMessage(): string {
    if (this.isNotFound()) {
      return 'The requested resource was not found.';
    }
    if (this.isUnauthorized()) {
      return 'Authentication failed. Please check your API key.';
    }
    if (this.isForbidden()) {
      return 'Access denied. You do not have permission to access this resource.';
    }
    if (this.isRateLimited()) {
      return 'Rate limit exceeded. Please try again later.';
    }
    if (this.isServerError()) {
      return 'Server error occurred. Please try again later.';
    }
    return this.message;
  }

  /**
   * Convert error to JSON for logging
   */
  toJSON() {
    return {
      name: this.name,
      message: this.message,
      status: this.status,
      context: this.context,
      stack: this.stack,
      cause: this.cause?.message,
    };
  }
}

/**
 * Custom error class for API response validation failures
 * Thrown when remote data fails schema validation before caching or persistence
 */
export class ValidationError extends Error {
  public readonly issues?: unknown[];
  public readonly context?: Record<string, unknown>;

  constructor(
    message: string,
    public readonly cause?: Error,
    context?: Record<string, unknown>,
    issues?: unknown[]
  ) {
    super(message);
    this.name = 'ValidationError';
    this.context = context;
    this.issues = issues;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ValidationError);
    }
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      context: this.context,
      issues: this.issues,
      stack: this.stack,
      cause: this.cause?.message,
    };
  }
}

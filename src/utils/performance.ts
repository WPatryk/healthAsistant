/**
 * Performance Monitoring Utility
 *
 * Provides simple performance timing for tracking operation durations.
 */

import { logger } from './logger.js';

/**
 * Performance timer for tracking operation durations
 *
 * @example
 * ```typescript
 * const timer = new PerformanceTimer('Fetch Week Data');
 * timer.mark('API calls started');
 * await fetchData();
 * timer.mark('API calls completed');
 * await saveData();
 * timer.mark('Data saved');
 * timer.end(); // Logs all timings
 * ```
 */
export class PerformanceTimer {
  private start: number;
  private marks: Map<string, number> = new Map();

  /**
   * Create a new performance timer
   *
   * @param name - Name of the operation being timed
   */
  constructor(private name: string) {
    this.start = Date.now();
  }

  /**
   * Mark a checkpoint in the operation
   *
   * @param label - Label for this checkpoint
   */
  mark(label: string): void {
    const elapsed = Date.now() - this.start;
    this.marks.set(label, elapsed);
  }

  /**
   * End the timer and log all timings
   */
  end(): void {
    const total = Date.now() - this.start;
    logger.debug(`[Performance] ${this.name}: ${total}ms`);

    for (const [label, duration] of this.marks.entries()) {
      logger.debug(`  ${label}: ${duration}ms`);
    }
  }

  /**
   * Get the total elapsed time without ending the timer
   */
  getElapsed(): number {
    return Date.now() - this.start;
  }

  /**
   * Get all marks as a record
   */
  getMarks(): Record<string, number> {
    return Object.fromEntries(this.marks);
  }
}

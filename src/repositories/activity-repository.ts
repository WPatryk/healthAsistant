/**
 * Activity Data Repository
 *
 * Provides abstraction for activity data storage and retrieval.
 * Implements the Repository pattern for better testability and maintainability.
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import type { ActivityData } from '../types/intervals-types.js';
import { logger } from '../utils/logger.js';
import { FILE } from '../utils/constants.js';

/**
 * Activity data file structure
 */
export interface ActivityDataFile {
  fetched_at: string;
  week_start: string;
  count: number;
  activities: ActivityData[];
}

/**
 * Repository interface for activity data
 */
export interface ActivityRepository {
  /**
   * Save activity data for a week
   */
  save(activities: ActivityData[], weekStart: string): Promise<string>;

  /**
   * Load activity data for a week
   */
  load(weekStart: string): Promise<ActivityData[] | null>;

  /**
   * Check if activity data exists for a week
   */
  exists(weekStart: string): boolean;

  /**
   * Get the file path for a week's activity data
   */
  getFilePath(weekStart: string): string;
}

/**
 * File system implementation of activity repository
 */
export class FileSystemActivityRepository implements ActivityRepository {
  constructor(private basePath: string = 'data/training/analysis') {}

  /**
   * Get the file path for a week's activity data
   */
  public getFilePath(weekStart: string): string {
    return join(this.basePath, `${weekStart}_activities.json`);
  }

  /**
   * Check if activity data exists for a week
   */
  public exists(weekStart: string): boolean {
    const filePath = this.getFilePath(weekStart);
    return existsSync(filePath);
  }

  /**
   * Save activity data for a week
   *
   * @param activities - Array of activity data
   * @param weekStart - Week start date (YYYY-MM-DD format)
   * @returns Path to the saved file
   * @throws Error if validation or write fails
   */
  public async save(activities: ActivityData[], weekStart: string): Promise<string> {
    const filePath = this.getFilePath(weekStart);

    // Ensure directory exists
    mkdirSync(dirname(filePath), { recursive: true });

    const data: ActivityDataFile = {
      fetched_at: new Date().toISOString(),
      week_start: weekStart,
      count: activities.length,
      activities,
    };

    const jsonContent = JSON.stringify(data, null, 2);

    // Validate JSON is well-formed
    try {
      JSON.parse(jsonContent);
    } catch (error) {
      throw new Error(
        `Failed to serialize activity data: ${error instanceof Error ? error.message : String(error)}`
      );
    }

    // Write to file
    writeFileSync(filePath, jsonContent, 'utf-8');

    // Verify file was written correctly
    const fileSize = statSync(filePath).size;
    if (fileSize < FILE.MIN_SIZE_BYTES) {
      throw new Error(
        `Failed to write activity data to ${filePath} (file too small: ${fileSize} bytes)`
      );
    }

    logger.debug(`Saved ${fileSize} bytes to ${filePath}`);
    return filePath;
  }

  /**
   * Load activity data for a week
   *
   * @param weekStart - Week start date (YYYY-MM-DD format)
   * @returns Array of activity data, or null if file doesn't exist
   * @throws Error if file is corrupted
   */
  public async load(weekStart: string): Promise<ActivityData[] | null> {
    const filePath = this.getFilePath(weekStart);

    if (!existsSync(filePath)) {
      logger.debug(`No activity data file found for ${weekStart}`);
      return null;
    }

    try {
      const content = readFileSync(filePath, 'utf-8');
      const data: ActivityDataFile = JSON.parse(content);

      logger.debug(`Loaded ${data.count} activities from ${filePath}`);
      return data.activities;
    } catch (error) {
      throw new Error(
        `Failed to load activity data from ${filePath}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
}

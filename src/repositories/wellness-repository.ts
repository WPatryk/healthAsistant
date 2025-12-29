/**
 * Wellness Data Repository
 *
 * Provides abstraction for wellness data storage and retrieval.
 * Implements the Repository pattern for better testability and maintainability.
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import type { WellnessData } from '../types/intervals-types.js';
import { logger } from '../utils/logger.js';
import { FILE } from '../utils/constants.js';

/**
 * Wellness data file structure
 */
export interface WellnessDataFile {
  fetched_at: string;
  week_start: string;
  count: number;
  wellness: WellnessData[];
}

/**
 * Repository interface for wellness data
 */
export interface WellnessRepository {
  /**
   * Save wellness data for a week
   */
  save(wellness: WellnessData[], weekStart: string): Promise<string>;

  /**
   * Load wellness data for a week
   */
  load(weekStart: string): Promise<WellnessData[] | null>;

  /**
   * Check if wellness data exists for a week
   */
  exists(weekStart: string): boolean;

  /**
   * Get the file path for a week's wellness data
   */
  getFilePath(weekStart: string): string;
}

/**
 * File system implementation of wellness repository
 */
export class FileSystemWellnessRepository implements WellnessRepository {
  constructor(private basePath: string = 'data/health/wellness') {}

  /**
   * Get the file path for a week's wellness data
   */
  public getFilePath(weekStart: string): string {
    return join(this.basePath, `${weekStart}_wellness.json`);
  }

  /**
   * Check if wellness data exists for a week
   */
  public exists(weekStart: string): boolean {
    const filePath = this.getFilePath(weekStart);
    return existsSync(filePath);
  }

  /**
   * Save wellness data for a week
   *
   * @param wellness - Array of wellness data
   * @param weekStart - Week start date (YYYY-MM-DD format)
   * @returns Path to the saved file
   * @throws Error if validation or write fails
   */
  public async save(wellness: WellnessData[], weekStart: string): Promise<string> {
    const filePath = this.getFilePath(weekStart);

    // Ensure directory exists
    mkdirSync(dirname(filePath), { recursive: true });

    const data: WellnessDataFile = {
      fetched_at: new Date().toISOString(),
      week_start: weekStart,
      count: wellness.length,
      wellness,
    };

    const jsonContent = JSON.stringify(data, null, 2);

    // Validate JSON is well-formed
    try {
      JSON.parse(jsonContent);
    } catch (error) {
      throw new Error(
        `Failed to serialize wellness data: ${error instanceof Error ? error.message : String(error)}`
      );
    }

    // Write to file
    writeFileSync(filePath, jsonContent, 'utf-8');

    // Verify file was written correctly
    const fileSize = statSync(filePath).size;
    if (fileSize < FILE.MIN_SIZE_BYTES) {
      throw new Error(
        `Failed to write wellness data to ${filePath} (file too small: ${fileSize} bytes)`
      );
    }

    logger.debug(`Saved ${fileSize} bytes to ${filePath}`);
    return filePath;
  }

  /**
   * Load wellness data for a week
   *
   * @param weekStart - Week start date (YYYY-MM-DD format)
   * @returns Array of wellness data, or null if file doesn't exist
   * @throws Error if file is corrupted
   */
  public async load(weekStart: string): Promise<WellnessData[] | null> {
    const filePath = this.getFilePath(weekStart);

    if (!existsSync(filePath)) {
      logger.debug(`No wellness data file found for ${weekStart}`);
      return null;
    }

    try {
      const content = readFileSync(filePath, 'utf-8');
      const data: WellnessDataFile = JSON.parse(content);

      logger.debug(`Loaded ${data.count} wellness records from ${filePath}`);
      return data.wellness;
    } catch (error) {
      throw new Error(
        `Failed to load wellness data from ${filePath}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
}

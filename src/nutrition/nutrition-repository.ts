/**
 * Nutrition Data Repository
 *
 * Provides abstraction for nutrition data storage and retrieval.
 * Implements the Repository pattern for better testability and maintainability.
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import {
  validateNutritionDataFile,
  type WeeklyNutrition,
  type NutritionDataFile,
} from '../types/nutrition-types.js';
import { createLogger } from '../utils/logger.js';
import { FILE } from '../utils/constants.js';

const log = createLogger({ module: 'nutrition-repository' });

/**
 * Repository interface for nutrition data
 */
export interface NutritionRepository {
  /**
   * Save weekly nutrition data
   */
  save(nutrition: WeeklyNutrition): string;

  /**
   * Load nutrition data for a week
   */
  load(weekStart: string): WeeklyNutrition | null;

  /**
   * Check if nutrition data exists for a week
   */
  exists(weekStart: string): boolean;

  /**
   * Get the file path for a week's nutrition data
   */
  getFilePath(weekStart: string): string;
}

/**
 * File system implementation of nutrition repository
 */
export class FileSystemNutritionRepository implements NutritionRepository {
  constructor(private basePath: string = 'data/nutrition/logs') {}

  /**
   * Get the file path for a week's nutrition data
   */
  public getFilePath(weekStart: string): string {
    return join(this.basePath, `${weekStart}_nutrition.json`);
  }

  /**
   * Check if nutrition data exists for a week
   */
  public exists(weekStart: string): boolean {
    const filePath = this.getFilePath(weekStart);
    return existsSync(filePath);
  }

  /**
   * Save weekly nutrition data
   *
   * @param nutrition - Weekly nutrition data
   * @returns Path to the saved file
   * @throws Error if validation or write fails
   */
  public save(nutrition: WeeklyNutrition): string {
    const filePath = this.getFilePath(nutrition.weekStart);

    // Ensure directory exists
    mkdirSync(dirname(filePath), { recursive: true });

    const data: NutritionDataFile = {
      weekStart: nutrition.weekStart,
      weekEnd: nutrition.weekEnd,
      importedAt: new Date().toISOString(),
      source: 'fitatu-csv',
      days: nutrition.days,
      averages: nutrition.averages,
      totalMeals: nutrition.totalMeals,
    };

    const jsonContent = JSON.stringify(data, null, 2);

    // Validate JSON is well-formed
    try {
      JSON.parse(jsonContent);
    } catch (error) {
      throw new Error(
        `Failed to serialize nutrition data: ${error instanceof Error ? error.message : String(error)}`
      );
    }

    // Write to file
    writeFileSync(filePath, jsonContent, 'utf-8');

    // Verify file was written correctly
    const fileSize = statSync(filePath).size;
    if (fileSize < FILE.MIN_SIZE_BYTES) {
      throw new Error(
        `Failed to write nutrition data to ${filePath} (file too small: ${fileSize} bytes)`
      );
    }

    log.debug(`Saved ${fileSize} bytes to ${filePath}`);
    return filePath;
  }

  /**
   * Load nutrition data for a week
   *
   * @param weekStart - Week start date (YYYY-MM-DD format)
   * Validates the file on load: schema, `weekStart` matching the file name,
   * `weekEnd` = `weekStart` + 6 days, real and unique day dates inside the week,
   * and meal dates matching their day (see `validateNutritionDataFile`).
   *
   * @returns Weekly nutrition data, or null if file doesn't exist
   * @throws Error naming the file and the first failing field if the file is unreadable or invalid
   */
  public load(weekStart: string): WeeklyNutrition | null {
    const filePath = this.getFilePath(weekStart);

    if (!existsSync(filePath)) {
      log.debug(`No nutrition data file found for ${weekStart}`);
      return null;
    }

    try {
      const content = readFileSync(filePath, 'utf-8');
      const validation = validateNutritionDataFile(JSON.parse(content), weekStart);
      if (!validation.ok) {
        throw new Error(`invalid field ${validation.issue.field}: ${validation.issue.message}`);
      }
      const data: NutritionDataFile = validation.data;

      log.debug(`Loaded nutrition data from ${filePath}`);

      return {
        weekStart: data.weekStart,
        weekEnd: data.weekEnd,
        days: data.days,
        averages: data.averages,
        totalMeals: data.totalMeals,
      };
    } catch (error) {
      throw new Error(
        `Failed to load nutrition data from ${filePath}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
}

/**
 * Default repository instance
 */
export const nutritionRepository = new FileSystemNutritionRepository();

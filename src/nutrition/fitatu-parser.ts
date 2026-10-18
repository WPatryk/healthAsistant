/**
 * Fitatu CSV Parser
 *
 * Parses CSV exports from the Fitatu nutrition tracking app.
 * Handles Polish locale format (semicolon delimiter, DD.MM.YYYY dates).
 */

import { parse } from 'csv-parse/sync';
import {
  MealEntry,
  MealEntrySchema,
  MealType,
  POLISH_MEAL_MAP,
  DailyNutrition,
  WeeklyNutrition,
  NutritionTotals,
  calculateTotals,
  calculateAverages,
  FitatuParserOptions,
} from '../types/nutrition-types.js';
import { createLogger } from '../utils/logger.js';
import { getWeekRange } from '../utils/date-helpers.js';

const log = createLogger({ module: 'fitatu-parser' });

/**
 * Parse result with detailed information
 */
export interface FitatuParseResult {
  /** Successfully parsed meal entries */
  entries: MealEntry[];
  /** Number of entries successfully parsed */
  parsed: number;
  /** Number of entries that failed validation */
  skipped: number;
  /** Error messages for skipped entries */
  errors: string[];
  /** Date range of parsed entries */
  dateRange: {
    oldest: string;
    newest: string;
  } | null;
}

/**
 * Convert Polish date format (DD.MM.YYYY) to ISO format (YYYY-MM-DD)
 */
export function parsePolishDate(dateStr: string): string {
  const trimmed = dateStr.trim();

  // Handle DD.MM.YYYY format
  const match = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (match) {
    const [, day, month, year] = match;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  // Handle YYYY-MM-DD format (already ISO)
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  throw new Error(`Invalid date format: ${dateStr}. Expected DD.MM.YYYY or YYYY-MM-DD`);
}

/**
 * Map Polish meal name to MealType
 */
export function mapMealType(polishName: string, defaultType: MealType = 'snack'): MealType {
  const trimmed = polishName.trim();

  // Try exact match first
  if (POLISH_MEAL_MAP[trimmed]) {
    return POLISH_MEAL_MAP[trimmed];
  }

  // Try case-insensitive match
  const lowerName = trimmed.toLowerCase();
  for (const [polish, mealType] of Object.entries(POLISH_MEAL_MAP)) {
    if (polish.toLowerCase() === lowerName) {
      return mealType;
    }
  }

  // Log warning for unknown meal type
  log.warn('Unknown meal type, using default', { polishName, defaultType });
  return defaultType;
}

/**
 * Parse a complete nonnegative decimal, handling comma decimals.
 */
export function parseNumber(value: string | undefined | null): number {
  const normalized = value?.trim().replace(',', '.') ?? '';
  if (!/^\+?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) {
    throw new Error(
      `Invalid numeric value: ${JSON.stringify(value)}. Expected a nonnegative decimal`
    );
  }

  const decimalScale = 10;
  const rounded = Math.round(Number(normalized) * decimalScale) / decimalScale;
  if (!Number.isFinite(rounded)) {
    throw new Error(`Numeric value is too large: ${value}`);
  }
  return rounded;
}

/**
 * Remove BOM (Byte Order Mark) from string content
 * Fitatu exports often include BOM at the start
 */
export function removeBOM(content: string): string {
  // Remove UTF-8 BOM
  if (content.charCodeAt(0) === 0xfeff) {
    return content.slice(1);
  }

  // Remove UTF-8 BOM as byte sequence
  if (content.startsWith('\uFEFF')) {
    return content.slice(1);
  }

  // Remove UTF-16 LE/BE BOM (if somehow present)
  if (content.startsWith('\xFF\xFE') || content.startsWith('\xFE\xFF')) {
    return content.slice(2);
  }

  return content;
}

/**
 * Detect the delimiter used in CSV content
 * Fitatu uses semicolon, but we support comma as fallback
 */
export function detectDelimiter(content: string): string {
  const firstLine = content.split('\n')[0] || '';

  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;

  // If semicolons significantly outnumber commas, use semicolon
  // This helps distinguish European format from actual commas in data
  if (semicolonCount >= 3 && semicolonCount > commaCount) {
    return ';';
  }

  return ',';
}

/**
 * Parse Fitatu CSV content to MealEntry array
 */
export function parseFitatuCsv(
  content: string,
  options: FitatuParserOptions = {}
): FitatuParseResult {
  const { skipInvalid = true, defaultMealType = 'snack' } = options;

  const errors: string[] = [];
  const entries: MealEntry[] = [];

  // Clean content
  const cleanContent = removeBOM(content);
  const delimiter = detectDelimiter(cleanContent);

  log.debug('Parsing CSV', { delimiter, contentLength: cleanContent.length });

  // Parse CSV
  let records: Record<string, string>[];
  try {
    records = parse(cleanContent, {
      delimiter,
      columns: (headers: string[]) => {
        const requiredNumericHeaders = [
          ['Kalorie', 'Calories', 'kcal'],
          ['Białko (g)', 'Protein (g)', 'Protein'],
          ['Węglowodany (g)', 'Carbs (g)', 'Carbohydrates'],
          ['Tłuszcz (g)', 'Fat (g)', 'Fat'],
        ];
        for (const aliases of requiredNumericHeaders) {
          if (!aliases.some((header) => headers.includes(header))) {
            throw new Error(`Missing required numeric column: ${aliases.join(' / ')}`);
          }
        }
        return headers;
      },
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    log.error('CSV parsing failed', { error: message });
    throw new Error(`Failed to parse CSV: ${message}`);
  }

  log.info('CSV records parsed', { count: records.length });

  // Process each record
  for (let i = 0; i < records.length; i++) {
    const row = records[i];
    const rowNum = i + 2; // +2 because of header row and 0-indexing

    try {
      // Get column values (handle both Polish and English column names)
      const dateStr = row['Data'] || row['Date'] || '';
      const mealStr = row['Posiłek'] || row['Meal'] || '';
      const nameStr = row['Nazwa'] || row['Name'] || row['Food'] || '';
      const caloriesStr = row['Kalorie'] ?? row['Calories'] ?? row['kcal'];
      const proteinStr = row['Białko (g)'] ?? row['Protein (g)'] ?? row['Protein'];
      const carbsStr = row['Węglowodany (g)'] ?? row['Carbs (g)'] ?? row['Carbohydrates'];
      const fatStr = row['Tłuszcz (g)'] ?? row['Fat (g)'] ?? row['Fat'];
      const fiberStr = row['Błonnik (g)'] ?? row['Fiber (g)'] ?? row['Fiber'];

      // Validate required fields
      if (!dateStr) {
        errors.push(`Row ${rowNum}: Missing date`);
        if (skipInvalid) continue;
        throw new Error('Missing date');
      }

      if (!nameStr) {
        errors.push(`Row ${rowNum}: Missing food name`);
        if (skipInvalid) continue;
        throw new Error('Missing food name');
      }

      // Parse values
      const entry: MealEntry = {
        date: parsePolishDate(dateStr),
        mealType: mapMealType(mealStr, defaultMealType),
        name: nameStr.trim(),
        calories: parseNumber(caloriesStr),
        protein_g: parseNumber(proteinStr),
        carbs_g: parseNumber(carbsStr),
        fat_g: parseNumber(fatStr),
        fiber_g: fiberStr?.trim() ? parseNumber(fiberStr) : undefined,
      };

      // Validate with Zod schema
      const result = MealEntrySchema.safeParse(entry);
      if (!result.success) {
        const errorMsg = result.error.errors.map((e) => e.message).join(', ');
        errors.push(`Row ${rowNum}: ${errorMsg}`);
        if (skipInvalid) continue;
        throw new Error(errorMsg);
      }

      entries.push(result.data);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`Row ${rowNum}: ${message}`);
      if (!skipInvalid) {
        throw error;
      }
    }
  }

  // Calculate date range
  let dateRange: FitatuParseResult['dateRange'] = null;
  if (entries.length > 0) {
    const dates = entries.map((e) => e.date).sort();
    dateRange = {
      oldest: dates[0],
      newest: dates[dates.length - 1],
    };
  }

  log.info('Parsing complete', {
    parsed: entries.length,
    skipped: errors.length,
    dateRange,
  });

  return {
    entries,
    parsed: entries.length,
    skipped: errors.length,
    errors,
    dateRange,
  };
}

/**
 * Group meal entries by date
 */
export function groupByDate(entries: MealEntry[]): Map<string, MealEntry[]> {
  const grouped = new Map<string, MealEntry[]>();

  for (const entry of entries) {
    const existing = grouped.get(entry.date) || [];
    existing.push(entry);
    grouped.set(entry.date, existing);
  }

  return grouped;
}

/**
 * Create DailyNutrition from entries for a specific date
 */
export function createDailyNutrition(date: string, meals: MealEntry[]): DailyNutrition {
  return {
    date,
    meals,
    totals: calculateTotals(meals),
    mealCount: meals.length,
  };
}

/**
 * Create WeeklyNutrition from meal entries
 * Groups entries by date and calculates weekly averages
 */
export function createWeeklyNutrition(
  entries: MealEntry[],
  weekStart: string,
  weekEnd: string
): WeeklyNutrition {
  const groupedByDate = groupByDate(entries);

  // Create daily nutrition for each day with data
  const days: DailyNutrition[] = [];
  const dailyTotals: NutritionTotals[] = [];

  for (const [date, meals] of groupedByDate) {
    // Only include days within the week range
    if (date >= weekStart && date <= weekEnd) {
      const daily = createDailyNutrition(date, meals);
      days.push(daily);
      dailyTotals.push(daily.totals);
    }
  }

  // Sort days by date
  days.sort((a, b) => a.date.localeCompare(b.date));

  return {
    weekStart,
    weekEnd,
    days,
    averages: calculateAverages(dailyTotals),
    totalMeals: entries.filter((e) => e.date >= weekStart && e.date <= weekEnd).length,
  };
}

/**
 * Week group containing entries belonging to a Monday-based calendar week
 */
export interface WeekGroup {
  weekStart: string;
  weekEnd: string;
  entries: MealEntry[];
}

/**
 * Group meal entries by Monday-based calendar week
 */
export function groupByWeek(entries: MealEntry[]): Map<string, WeekGroup> {
  const grouped = new Map<string, WeekGroup>();

  for (const entry of entries) {
    const { monday, sunday } = getWeekRange(entry.date);
    let weekGroup = grouped.get(monday);
    if (!weekGroup) {
      weekGroup = {
        weekStart: monday,
        weekEnd: sunday,
        entries: [],
      };
      grouped.set(monday, weekGroup);
    }
    weekGroup.entries.push(entry);
  }

  return grouped;
}

/**
 * Parse Fitatu CSV and return organized weekly nutrition data
 */
export function parseFitatuToWeekly(
  content: string,
  weekStart: string,
  weekEnd: string,
  options?: FitatuParserOptions
): WeeklyNutrition {
  const result = parseFitatuCsv(content, options);
  return createWeeklyNutrition(result.entries, weekStart, weekEnd);
}

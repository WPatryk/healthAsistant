/**
 * Nutrition Data Types
 *
 * Type definitions and Zod schemas for nutrition tracking
 * including Fitatu CSV import and analysis.
 */

import { z } from 'zod';
import { addDays, formatDate, isIsoDate, parseIsoDate } from '../utils/date-helpers.js';

// ============================================================================
// Meal Types
// ============================================================================

/**
 * Meal type enum
 * Maps to Polish Fitatu meal names:
 * - breakfast = Śniadanie
 * - second_breakfast = II Śniadanie
 * - lunch = Obiad
 * - snack = Przekąska
 * - dinner = Kolacja
 */
export const MealTypeSchema = z.enum(['breakfast', 'second_breakfast', 'lunch', 'snack', 'dinner']);
export type MealType = z.infer<typeof MealTypeSchema>;

/**
 * Map of Polish meal names to MealType
 */
export const POLISH_MEAL_MAP: Record<string, MealType> = {
  Śniadanie: 'breakfast',
  'II Śniadanie': 'second_breakfast',
  'Drugie śniadanie': 'second_breakfast',
  Obiad: 'lunch',
  Przekąska: 'snack',
  Kolacja: 'dinner',
};

// ============================================================================
// Single Meal Entry
// ============================================================================

/**
 * Single meal entry from Fitatu CSV
 */
export const MealEntrySchema = z.object({
  /** Date in ISO format (YYYY-MM-DD) */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD format'),
  /** Type of meal */
  mealType: MealTypeSchema,
  /** Food item name */
  name: z.string().min(1, 'Name is required'),
  /** Calories (kcal) */
  calories: z.number().min(0),
  /** Protein in grams */
  protein_g: z.number().min(0),
  /** Carbohydrates in grams */
  carbs_g: z.number().min(0),
  /** Fat in grams */
  fat_g: z.number().min(0),
  /** Fiber in grams (optional) */
  fiber_g: z.number().min(0).optional(),
});
export type MealEntry = z.infer<typeof MealEntrySchema>;

// ============================================================================
// Nutrition Totals
// ============================================================================

/**
 * Aggregated nutrition totals
 */
export const NutritionTotalsSchema = z.object({
  /** Total calories */
  calories: z.number(),
  /** Total protein in grams */
  protein_g: z.number(),
  /** Total carbohydrates in grams */
  carbs_g: z.number(),
  /** Total fat in grams */
  fat_g: z.number(),
  /** Total fiber in grams (optional) */
  fiber_g: z.number().optional(),
});
export type NutritionTotals = z.infer<typeof NutritionTotalsSchema>;

// ============================================================================
// Daily Nutrition
// ============================================================================

/**
 * Nutrition data for a single day
 */
export const DailyNutritionSchema = z.object({
  /** Date in ISO format (YYYY-MM-DD) */
  date: z.string(),
  /** All meals for this day */
  meals: z.array(MealEntrySchema),
  /** Aggregated totals for the day */
  totals: NutritionTotalsSchema,
  /** Number of meals logged */
  mealCount: z.number(),
});
export type DailyNutrition = z.infer<typeof DailyNutritionSchema>;

// ============================================================================
// Weekly Nutrition
// ============================================================================

/**
 * Nutrition data for a week
 */
export const WeeklyNutritionSchema = z.object({
  /** Monday of the week (YYYY-MM-DD) */
  weekStart: z.string(),
  /** Sunday of the week (YYYY-MM-DD) */
  weekEnd: z.string(),
  /** Daily nutrition data */
  days: z.array(DailyNutritionSchema),
  /** Average daily macros */
  averages: NutritionTotalsSchema,
  /** Total meals for the week */
  totalMeals: z.number(),
});
export type WeeklyNutrition = z.infer<typeof WeeklyNutritionSchema>;

// ============================================================================
// Nutrition Data File (for storage)
// ============================================================================

/**
 * File structure for storing weekly nutrition data
 */
export const NutritionDataFileSchema = z.object({
  /** Monday of the week */
  weekStart: z.string(),
  /** Sunday of the week */
  weekEnd: z.string(),
  /** When the data was imported */
  importedAt: z.string(),
  /** Source of the data */
  source: z.literal('fitatu-csv'),
  /** Daily nutrition data */
  days: z.array(DailyNutritionSchema),
  /** Average daily macros */
  averages: NutritionTotalsSchema,
  /** Total meals imported */
  totalMeals: z.number(),
});
export type NutritionDataFile = z.infer<typeof NutritionDataFileSchema>;

// ============================================================================
// Nutrition Data File Validation (on load)
// ============================================================================

/** The first problem found in a stored file: a field path such as `days[0].meals[1].date`. */
export interface FileIssue {
  field: string;
  message: string;
}

export type FileValidation<T> = { ok: true; data: T } | { ok: false; issue: FileIssue };

/** Format a zod/JSON path as `days[0].meals[1].date`. */
export function formatFieldPath(path: ReadonlyArray<string | number>): string {
  return path
    .map((part, index) =>
      typeof part === 'number' ? `[${part}]` : index === 0 ? part : `.${part}`
    )
    .join('');
}

function firstZodIssue(error: z.ZodError): FileIssue {
  const issue = error.issues[0];
  return {
    field: issue.path.length > 0 ? formatFieldPath(issue.path) : '(root)',
    message: issue.message,
  };
}

function isoDatePlus(date: string, days: number): string {
  return formatDate(addDays(parseIsoDate(date), days));
}

const DAY_NUMBER_FIELDS = ['calories', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g'] as const;

/**
 * JSON numbers that overflow (e.g. `1e400`) parse as Infinity and pass `z.number()`.
 * Returns the path of the first non-finite value analysis consumes, or of a meal sum that
 * overflows, if any.
 */
function firstNonFiniteValue(day: DailyNutrition, path: string): string | undefined {
  if (!Number.isFinite(day.mealCount)) return `${path}.mealCount`;
  for (const field of DAY_NUMBER_FIELDS) {
    const value = day.totals[field];
    if (value !== undefined && !Number.isFinite(value)) return `${path}.totals.${field}`;
  }
  for (const [mealIndex, meal] of day.meals.entries()) {
    for (const field of DAY_NUMBER_FIELDS) {
      const value = meal[field];
      if (value !== undefined && !Number.isFinite(value)) {
        return `${path}.meals[${mealIndex}].${field}`;
      }
    }
  }
  // Each value can be finite while the day's meal sum overflows.
  for (const field of DAY_NUMBER_FIELDS) {
    const sum = day.meals.reduce((total, meal) => total + (meal[field] ?? 0), 0);
    if (!Number.isFinite(sum)) return `${path}.meals (sum of ${field})`;
  }
  return undefined;
}

/**
 * Validate a stored weekly nutrition log (`<weekStart>_nutrition.json`).
 *
 * Rejects: a schema failure; a `weekStart` that is not a real date or differs from
 * `expectedWeekStart` (the date in the file name); a `weekEnd` other than `weekStart` + 6 days;
 * a non-finite number in a day's meals, totals or meal count, or a meal sum that overflows; a day date that is not a real
 * date, falls outside the week or repeats; a meal whose `date` differs from its day's `date`.
 * Stored totals and `mealCount` are not compared with the meals here: analysis recomputes
 * them from the meals and warns.
 *
 * Kept free of logging and file access so every reader can share it without side effects.
 */
export function validateNutritionDataFile(
  data: unknown,
  expectedWeekStart: string
): FileValidation<NutritionDataFile> {
  const parsed = NutritionDataFileSchema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, issue: firstZodIssue(parsed.error) };
  }
  const file = parsed.data;

  if (!isIsoDate(file.weekStart) || file.weekStart !== expectedWeekStart) {
    return {
      ok: false,
      issue: {
        field: 'weekStart',
        message: `expected ${expectedWeekStart} (from the file name), found "${file.weekStart}"`,
      },
    };
  }

  const weekEnd = isoDatePlus(file.weekStart, 6);
  if (file.weekEnd !== weekEnd) {
    return {
      ok: false,
      issue: {
        field: 'weekEnd',
        message: `expected ${weekEnd} (weekStart + 6 days), found "${file.weekEnd}"`,
      },
    };
  }

  const seen = new Set<string>();
  for (const [dayIndex, day] of file.days.entries()) {
    const nonFinite = firstNonFiniteValue(day, `days[${dayIndex}]`);
    if (nonFinite !== undefined) {
      return { ok: false, issue: { field: nonFinite, message: 'must be a finite number' } };
    }
    const field = `days[${dayIndex}].date`;
    if (!isIsoDate(day.date)) {
      return {
        ok: false,
        issue: { field, message: `"${day.date}" is not a real YYYY-MM-DD date` },
      };
    }
    if (day.date < file.weekStart || day.date > weekEnd) {
      return {
        ok: false,
        issue: {
          field,
          message: `${day.date} is outside the week ${file.weekStart} to ${weekEnd}`,
        },
      };
    }
    if (seen.has(day.date)) {
      return { ok: false, issue: { field, message: `${day.date} appears more than once` } };
    }
    seen.add(day.date);

    for (const [mealIndex, meal] of day.meals.entries()) {
      if (meal.date !== day.date) {
        return {
          ok: false,
          issue: {
            field: `days[${dayIndex}].meals[${mealIndex}].date`,
            message: `meal date ${meal.date} differs from its day ${day.date}`,
          },
        };
      }
    }
  }

  return { ok: true, data: file };
}

// ============================================================================
// Nutrition Plan File (nutritionist-written targets)
// ============================================================================

const IsoDateSchema = z.string().refine(isIsoDate, 'must be a real YYYY-MM-DD date');

/**
 * Daily nutrition targets in a plan entry. Unknown keys pass through.
 */
export const NutritionPlanTargetsSchema = z
  .object({
    target_kcal: z.number().finite().positive(),
    protein_g: z.number().finite().nonnegative(),
    carbs_g: z.number().finite().nonnegative(),
    fat_g: z.number().finite().nonnegative(),
    day_type: z.string().optional(),
  })
  .passthrough();

/**
 * One date in a nutrition plan. `day` is informational only; entries match by `date`.
 * `training` is read only by the training comparison. Unknown keys pass through.
 */
export const NutritionPlanDaySchema = z
  .object({
    date: IsoDateSchema,
    day: z.string().optional(),
    nutrition: NutritionPlanTargetsSchema,
    training: z
      .object({
        sessions: z.array(z.unknown()).optional(),
        total_duration_min: z.number().finite().nonnegative().optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

/**
 * Nutrition plan file `data/nutrition/plans/week-<monday>.json`, written by the
 * nutritionist agent. Only the fields analysis reads are required; meals, notes,
 * hydration and other keys pass through.
 */
export const NutritionPlanFileSchema = z
  .object({
    week_start_date: IsoDateSchema,
    daily_plans: z.array(NutritionPlanDaySchema),
  })
  .passthrough();
export type NutritionPlanFile = z.infer<typeof NutritionPlanFileSchema>;
export type NutritionPlanDay = z.infer<typeof NutritionPlanDaySchema>;

/**
 * Validate a nutrition plan file for the week starting `expectedWeekStart`.
 * Rejects a schema failure (including an entry without `nutrition`), a
 * `week_start_date` other than the Monday in the file name, and entry dates that
 * fall outside the week or repeat.
 */
export function validateNutritionPlanFile(
  data: unknown,
  expectedWeekStart: string
): FileValidation<NutritionPlanFile> {
  const parsed = NutritionPlanFileSchema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, issue: firstZodIssue(parsed.error) };
  }
  const plan = parsed.data;

  if (plan.week_start_date !== expectedWeekStart) {
    return {
      ok: false,
      issue: {
        field: 'week_start_date',
        message: `expected ${expectedWeekStart} (from the file name), found "${plan.week_start_date}"`,
      },
    };
  }

  const weekEnd = isoDatePlus(expectedWeekStart, 6);
  const seen = new Set<string>();
  for (const [index, entry] of plan.daily_plans.entries()) {
    const field = `daily_plans[${index}].date`;
    if (entry.date < expectedWeekStart || entry.date > weekEnd) {
      return {
        ok: false,
        issue: {
          field,
          message: `${entry.date} is outside the week ${expectedWeekStart} to ${weekEnd}`,
        },
      };
    }
    if (seen.has(entry.date)) {
      return { ok: false, issue: { field, message: `${entry.date} appears more than once` } };
    }
    seen.add(entry.date);
  }

  return { ok: true, data: plan };
}

// ============================================================================
// Macro Ratios
// ============================================================================

/**
 * Macronutrient ratios as percentages
 */
export const MacroRatiosSchema = z.object({
  /** Protein percentage of total calories */
  protein: z.number().min(0).max(100),
  /** Carbohydrate percentage of total calories */
  carbs: z.number().min(0).max(100),
  /** Fat percentage of total calories */
  fat: z.number().min(0).max(100),
});
export type MacroRatios = z.infer<typeof MacroRatiosSchema>;

// ============================================================================
// Nutrition Variance (actual vs target)
// ============================================================================

/**
 * Variance between actual and target nutrition
 */
export const NutritionVarianceSchema = z.object({
  /** Calorie variance (can be negative = under target) */
  calories: z.number(),
  /** Protein variance in grams */
  protein_g: z.number(),
  /** Carbohydrate variance in grams */
  carbs_g: z.number(),
  /** Fat variance in grams */
  fat_g: z.number(),
});
export type NutritionVariance = z.infer<typeof NutritionVarianceSchema>;

// ============================================================================
// Daily Nutrition Analysis
// ============================================================================

/**
 * Analysis of a single day's nutrition
 */
export const DailyNutritionAnalysisSchema = z.object({
  /** Date analyzed */
  date: z.string(),
  /** Actual totals */
  totals: NutritionTotalsSchema,
  /** Macro ratios as percentages */
  macroRatios: MacroRatiosSchema,
  /** Target values from user profile */
  targets: NutritionTotalsSchema,
  /** Difference from targets */
  variance: NutritionVarianceSchema,
  /** Overall score (0-100) */
  score: z.number().min(0).max(100),
  /** Flags for issues (e.g., 'low_protein', 'high_fat') */
  flags: z.array(z.string()),
});
export type DailyNutritionAnalysis = z.infer<typeof DailyNutritionAnalysisSchema>;

// ============================================================================
// Weekly Nutrition Analysis
// ============================================================================

/**
 * Analysis of a week's nutrition
 */
export const WeeklyNutritionAnalysisSchema = z.object({
  /** Monday of the week */
  weekStart: z.string(),
  /** Sunday of the week */
  weekEnd: z.string(),
  /** Daily analysis for each day */
  dailyAnalyses: z.array(DailyNutritionAnalysisSchema),
  /** Weekly average macros */
  weeklyAverages: NutritionTotalsSchema,
  /** Overall weekly score (0-100) */
  weeklyScore: z.number().min(0).max(100),
  /** Consistency metrics */
  consistency: z.object({
    /** Consistency score (0-100) */
    score: z.number().min(0).max(100),
    /** Best day of the week */
    bestDay: z.string(),
    /** Worst day of the week */
    worstDay: z.string(),
    /** Standard deviation of daily calories */
    variance: z.number(),
  }),
  /** Week-over-week trends */
  trends: z.object({
    vsLastWeek: z.object({
      calorieChange: z.number(),
      proteinChange: z.number(),
    }),
  }),
  /** Actionable recommendations */
  recommendations: z.array(z.string()),
});
export type WeeklyNutritionAnalysis = z.infer<typeof WeeklyNutritionAnalysisSchema>;

// ============================================================================
// Training-Nutrition Correlation
// ============================================================================

/**
 * Correlation between training load and nutrition intake
 */
export const TrainingNutritionCorrelationSchema = z.object({
  /** Monday of the week */
  weekStart: z.string(),
  /** Training load metrics */
  trainingLoad: z.object({
    totalTSS: z.number(),
    totalDuration: z.number(), // minutes
    estimatedCaloriesBurned: z.number(),
  }),
  /** Nutrition intake metrics */
  nutritionIntake: z.object({
    totalCalories: z.number(),
    avgDailyCalories: z.number(),
  }),
  /** Energy balance */
  balance: z.object({
    /** Net calories (intake - burned - BMR) */
    netCalories: z.number(),
    /** Status indicator */
    status: z.enum(['deficit', 'surplus', 'maintenance']),
    /** Percentage vs target */
    percentage: z.number(),
  }),
  /** Fueling quality score (0-100) */
  fuelingScore: z.number().min(0).max(100),
  /** Day-by-day breakdown */
  dayByDay: z.array(
    z.object({
      date: z.string(),
      trainingCalories: z.number(),
      intakeCalories: z.number(),
      balance: z.number(),
      isFueledProperly: z.boolean(),
    })
  ),
  /** Actionable recommendations */
  recommendations: z.array(z.string()),
});
export type TrainingNutritionCorrelation = z.infer<typeof TrainingNutritionCorrelationSchema>;

// ============================================================================
// CSV Parsing Types
// ============================================================================

/**
 * Raw CSV row from Fitatu export (Polish headers)
 */
export interface FitatuCsvRow {
  Data: string; // DD.MM.YYYY
  Posiłek: string;
  Nazwa: string;
  Kalorie: string;
  'Białko (g)': string;
  'Węglowodany (g)': string;
  'Tłuszcz (g)': string;
  'Błonnik (g)'?: string;
}

/**
 * Parser options
 */
export interface FitatuParserOptions {
  /** Skip rows with missing required fields */
  skipInvalid?: boolean;
  /** Default meal type for unknown Polish names */
  defaultMealType?: MealType;
}

// ============================================================================
// Utility Functions for Macros
// ============================================================================

/**
 * Calculate macro ratios from totals
 * Protein: 4 kcal/g, Carbs: 4 kcal/g, Fat: 9 kcal/g
 */
export function calculateMacroRatios(totals: NutritionTotals): MacroRatios {
  const proteinCals = totals.protein_g * 4;
  const carbsCals = totals.carbs_g * 4;
  const fatCals = totals.fat_g * 9;
  const totalCals = proteinCals + carbsCals + fatCals;

  if (totalCals === 0) {
    return { protein: 0, carbs: 0, fat: 0 };
  }

  return {
    protein: Math.round((proteinCals / totalCals) * 100),
    carbs: Math.round((carbsCals / totalCals) * 100),
    fat: Math.round((fatCals / totalCals) * 100),
  };
}

/**
 * Calculate nutrition totals from an array of meal entries
 */
export function calculateTotals(meals: MealEntry[]): NutritionTotals {
  return meals.reduce(
    (acc, meal) => ({
      calories: acc.calories + meal.calories,
      protein_g: acc.protein_g + meal.protein_g,
      carbs_g: acc.carbs_g + meal.carbs_g,
      fat_g: acc.fat_g + meal.fat_g,
      fiber_g: (acc.fiber_g ?? 0) + (meal.fiber_g ?? 0),
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 }
  );
}

/**
 * Calculate average nutrition totals from an array of daily totals
 */
export function calculateAverages(dailyTotals: NutritionTotals[]): NutritionTotals {
  if (dailyTotals.length === 0) {
    return { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 };
  }

  const sum = dailyTotals.reduce(
    (acc, day) => ({
      calories: acc.calories + day.calories,
      protein_g: acc.protein_g + day.protein_g,
      carbs_g: acc.carbs_g + day.carbs_g,
      fat_g: acc.fat_g + day.fat_g,
      fiber_g: (acc.fiber_g ?? 0) + (day.fiber_g ?? 0),
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 }
  );

  const count = dailyTotals.length;
  return {
    calories: Math.round(sum.calories / count),
    protein_g: Math.round(sum.protein_g / count),
    carbs_g: Math.round(sum.carbs_g / count),
    fat_g: Math.round(sum.fat_g / count),
    fiber_g: sum.fiber_g !== undefined ? Math.round(sum.fiber_g / count) : undefined,
  };
}

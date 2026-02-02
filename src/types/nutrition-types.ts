/**
 * Nutrition Data Types
 *
 * Type definitions and Zod schemas for nutrition tracking
 * including Fitatu CSV import and analysis.
 */

import { z } from 'zod';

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

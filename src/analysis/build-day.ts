/**
 * Pure builder for one day's analysis (CONTRACTS §1.1, §1.2, §2.2).
 */

import type {
  DailyNutrition,
  NutritionDataFile,
  NutritionPlanFile,
} from '../types/nutrition-types.js';
import {
  NUTRIENTS,
  TOLERANCE,
  type DayAnalysis,
  type Fiber,
  type MacroEnergyShare,
  type Nutrient,
  type NutrientComparison,
  type TargetState,
  type Warning,
} from './types.js';

/**
 * Relative allowance that absorbs binary floating-point error (e.g. 19.8 − 18 =
 * 1.8000000000000007 > 0.1 × 18) so values exactly on a boundary are treated as on it.
 * It scales with the boundary, so tiny targets keep their tolerance.
 */
const RELATIVE_EPSILON = 1e-9;

/** A stored total may differ from the meal sum by up to this much before a warning (D7). */
const STORED_TOTAL_SLACK: Record<Nutrient | 'fiber_g', number> = {
  calories: 1,
  protein_g: 0.5,
  carbs_g: 0.5,
  fat_g: 0.5,
  fiber_g: 0.5,
};

const PLAN_TARGET_FIELD = {
  calories: 'target_kcal',
  protein_g: 'protein_g',
  carbs_g: 'carbs_g',
  fat_g: 'fat_g',
} as const satisfies Record<Nutrient, string>;

/**
 * Build the analysis of `date` from the week's validated nutrition log and plan.
 * `log` and `plan` are null when their file does not exist.
 */
export function buildDay(
  date: string,
  weekStart: string,
  log: NutritionDataFile | null,
  plan: NutritionPlanFile | null
): DayAnalysis {
  if (log === null) {
    return { kind: 'not_logged', reason: 'no_week_file', date, weekStart, warnings: [] };
  }

  const day = log.days.find((entry) => entry.date === date);
  if (day === undefined || day.meals.length === 0) {
    return { kind: 'not_logged', reason: 'no_rows', date, weekStart, warnings: [] };
  }

  const intake = sumMeals(day);
  const fiber = sumFiber(day);

  return {
    kind: 'logged',
    date,
    weekStart,
    source: 'fitatu-csv',
    mealCount: day.meals.length,
    intake,
    macroEnergyShare: macroEnergyShare(intake),
    fiber,
    target: targetState(date, intake, plan),
    warnings: storedValueWarnings(day, intake, fiber),
  };
}

function sumMeals(day: DailyNutrition): Record<Nutrient, number> {
  const intake: Record<Nutrient, number> = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
  for (const meal of day.meals) {
    for (const nutrient of NUTRIENTS) {
      intake[nutrient] += meal[nutrient];
    }
  }
  return intake;
}

function sumFiber(day: DailyNutrition): Fiber {
  const recorded = day.meals.filter((meal) => meal.fiber_g !== undefined);
  if (recorded.length === 0) {
    return { kind: 'not_recorded' };
  }
  return { kind: 'recorded', grams: recorded.reduce((sum, meal) => sum + (meal.fiber_g ?? 0), 0) };
}

/** Share of 4P/4C/9F energy for gram totals: one day's, or pooled over a week (A7). */
export function macroEnergyShare(
  intake: Pick<Record<Nutrient, number>, 'protein_g' | 'carbs_g' | 'fat_g'>
): MacroEnergyShare {
  // Scale by the largest macro first so 4P + 4C + 9F cannot overflow for large finite grams.
  const scale = Math.max(intake.protein_g, intake.carbs_g, intake.fat_g);
  if (scale === 0) {
    return { protein: 0, carbs: 0, fat: 0 };
  }
  const protein = (intake.protein_g / scale) * 4;
  const carbs = (intake.carbs_g / scale) * 4;
  const fat = (intake.fat_g / scale) * 9;
  const total = protein + carbs + fat;
  return {
    protein: (protein / total) * 100,
    carbs: (carbs / total) * 100,
    fat: (fat / total) * 100,
  };
}

function targetState(
  date: string,
  intake: Record<Nutrient, number>,
  plan: NutritionPlanFile | null
): TargetState {
  if (plan === null) {
    return { kind: 'no_target', reason: 'no_plan_file' };
  }
  const entry = plan.daily_plans.find((candidate) => candidate.date === date);
  if (entry === undefined) {
    return { kind: 'no_target', reason: 'no_plan_entry' };
  }

  const comparisons = {} as Record<Nutrient, NutrientComparison>;
  for (const nutrient of NUTRIENTS) {
    comparisons[nutrient] = compare(
      nutrient,
      intake[nutrient],
      entry.nutrition[PLAN_TARGET_FIELD[nutrient]]
    );
  }
  const state: TargetState = { kind: 'target_set', comparisons };
  if (entry.nutrition.day_type !== undefined) {
    state.dayType = entry.nutrition.day_type;
  }
  return state;
}

function compare(nutrient: Nutrient, actual: number, target: number): NutrientComparison {
  const delta = actual - target;
  const tolerance = TOLERANCE[nutrient];
  let status: NutrientComparison['status'];
  if (target === 0) {
    // A zero macro target is met only by zero intake (A2).
    status = actual === 0 ? 'on_target' : 'over';
  } else if (Math.abs(delta) <= tolerance * target * (1 + RELATIVE_EPSILON)) {
    status = 'on_target';
  } else {
    status = delta < 0 ? 'under' : 'over';
  }
  return {
    nutrient,
    actual,
    target,
    delta,
    deltaPct: target === 0 ? null : (delta / target) * 100,
    tolerancePct: tolerance * 100,
    status,
  };
}

function storedValueWarnings(
  day: DailyNutrition,
  intake: Record<Nutrient, number>,
  fiber: Fiber
): Warning[] {
  const warnings: Warning[] = [];
  if (day.mealCount !== day.meals.length) {
    warnings.push({
      code: 'stored_count_mismatch',
      date: day.date,
      stored: day.mealCount,
      recomputed: day.meals.length,
    });
  }

  // Fiber is compared only when a meal recorded it: the importer stores 0 g when none did.
  const recomputed: Partial<Record<Nutrient | 'fiber_g', number>> = { ...intake };
  if (fiber.kind === 'recorded') {
    recomputed.fiber_g = fiber.grams;
  }
  for (const field of [...NUTRIENTS, 'fiber_g'] as const) {
    const stored = day.totals[field];
    const sum = recomputed[field];
    if (stored === undefined || sum === undefined) continue;
    if (Math.abs(stored - sum) > STORED_TOTAL_SLACK[field] * (1 + RELATIVE_EPSILON)) {
      warnings.push({
        code: 'stored_totals_mismatch',
        date: day.date,
        field,
        stored,
        recomputed: sum,
      });
    }
  }
  return warnings;
}

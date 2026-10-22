/**
 * Pure builder tests for numeric edges only (NI-01): tolerance boundaries,
 * zero macro targets (A2), macro energy share and fiber.
 * Expected values are hand-computed literals.
 */

import { describe, expect, it } from 'vitest';
import { buildDay } from '../../../src/analysis/build-day.js';
import type { NutritionDataFile, NutritionPlanFile } from '../../../src/types/nutrition-types.js';

const DATE = '2026-01-20';
const MONDAY = '2026-01-19';

interface MealValues {
  calories: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  fiber_g?: number;
}

function log(meals: MealValues[]): NutritionDataFile {
  const entries = meals.map((meal, index) => ({
    date: DATE,
    mealType: 'lunch' as const,
    name: `meal ${index}`,
    protein_g: 0,
    carbs_g: 0,
    fat_g: 0,
    ...meal,
  }));
  return {
    weekStart: MONDAY,
    weekEnd: '2026-01-25',
    importedAt: '2026-01-26T00:00:00.000Z',
    source: 'fitatu-csv',
    // Stored totals match the meals, so these inputs produce no warnings.
    days: [
      {
        date: DATE,
        meals: entries,
        totals: {
          calories: entries.reduce((sum, meal) => sum + meal.calories, 0),
          protein_g: entries.reduce((sum, meal) => sum + meal.protein_g, 0),
          carbs_g: entries.reduce((sum, meal) => sum + meal.carbs_g, 0),
          fat_g: entries.reduce((sum, meal) => sum + meal.fat_g, 0),
        },
        mealCount: entries.length,
      },
    ],
    averages: { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
    totalMeals: entries.length,
  };
}

function plan(target: {
  target_kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}): NutritionPlanFile {
  return { week_start_date: MONDAY, daily_plans: [{ date: DATE, nutrition: target }] };
}

const baseTarget = { target_kcal: 2000, protein_g: 150, carbs_g: 250, fat_g: 70 };

function comparisons(meals: MealValues[], target = baseTarget) {
  const result = buildDay(DATE, MONDAY, log(meals), plan(target));
  if (result.kind !== 'logged' || result.target.kind !== 'target_set') {
    throw new Error('expected a logged day with a target');
  }
  return result.target.comparisons;
}

describe('buildDay tolerance boundaries (S2)', () => {
  it.each([
    [1800, 'on_target'],
    [2200, 'on_target'],
    [1799, 'under'],
    [2201, 'over'],
    [2000, 'on_target'],
  ] as const)('calories %d against a 2000 kcal target is %s', (calories, status) => {
    expect(comparisons([{ calories }]).calories.status).toBe(status);
  });

  it.each([
    [135, 'on_target'],
    [165, 'on_target'],
    [134.9, 'under'],
    [165.1, 'over'],
  ] as const)('protein %d g against a 150 g target is %s', (protein_g, status) => {
    expect(comparisons([{ calories: 2000, protein_g }]).protein_g.status).toBe(status);
  });

  it('counts a boundary that is inexact in binary floating point as on target', () => {
    // 19.8 g against 18 g is exactly +10%, but 19.8 − 18 = 1.8000000000000007 > 0.1 × 18 = 1.8.
    const result = comparisons([{ calories: 2000, fat_g: 19.8 }], { ...baseTarget, fat_g: 18 });
    expect(result.fat_g.status).toBe('on_target');
  });

  it('keeps the tolerance proportional for a tiny target', () => {
    // 0 g against 1e-10 g is 100% under; a fixed absolute allowance would call it on target.
    const result = comparisons([{ calories: 2000 }], { ...baseTarget, fat_g: 1e-10 });
    expect(result.fat_g).toMatchObject({ delta: -1e-10, deltaPct: -100, status: 'under' });
  });

  it('reports the signed delta and percentage for an under-target nutrient', () => {
    const { calories } = comparisons([{ calories: 1500 }]);
    expect(calories).toEqual({
      nutrient: 'calories',
      actual: 1500,
      target: 2000,
      delta: -500,
      deltaPct: -25,
      tolerancePct: 10,
      status: 'under',
    });
  });
});

describe('buildDay zero macro targets (A2)', () => {
  const zeroFat = { ...baseTarget, fat_g: 0 };

  it('is on target only when intake is also zero, with no percentage', () => {
    expect(comparisons([{ calories: 2000 }], zeroFat).fat_g).toEqual({
      nutrient: 'fat_g',
      actual: 0,
      target: 0,
      delta: 0,
      deltaPct: null,
      tolerancePct: 10,
      status: 'on_target',
    });
  });

  it('is over for any intake above zero', () => {
    expect(comparisons([{ calories: 2000, fat_g: 0.1 }], zeroFat).fat_g).toMatchObject({
      delta: 0.1,
      deltaPct: null,
      status: 'over',
    });
  });
});

describe('buildDay macro energy share', () => {
  it('uses 4/4/9 kcal per gram of protein, carbohydrate and fat', () => {
    // 4 × 100 = 400, 4 × 200 = 800, 9 × 40 = 360; total 1560.
    const result = buildDay(
      DATE,
      MONDAY,
      log([{ calories: 1600, protein_g: 100, carbs_g: 200, fat_g: 40 }]),
      null
    );
    if (result.kind !== 'logged') throw new Error('expected logged');
    expect(result.macroEnergyShare.protein).toBeCloseTo(25.64102564102564, 10);
    expect(result.macroEnergyShare.carbs).toBeCloseTo(51.28205128205128, 10);
    expect(result.macroEnergyShare.fat).toBeCloseTo(23.076923076923077, 10);
  });

  it('stays finite for very large but finite macro grams', () => {
    // 4 × 1e308 overflows a plain 4P + 4C + 9F sum; protein is then the only energy source.
    const result = buildDay(DATE, MONDAY, log([{ calories: 1, protein_g: 1e308 }]), null);
    if (result.kind !== 'logged') throw new Error('expected logged');
    expect(result.macroEnergyShare).toEqual({ protein: 100, carbs: 0, fat: 0 });
  });

  it('is 0/0/0 when the day has calories but no macros', () => {
    const result = buildDay(DATE, MONDAY, log([{ calories: 5 }]), null);
    if (result.kind !== 'logged') throw new Error('expected logged');
    expect(result.macroEnergyShare).toEqual({ protein: 0, carbs: 0, fat: 0 });
  });
});

describe('buildDay fiber (D8)', () => {
  it('is not recorded when no meal has a fiber value', () => {
    const result = buildDay(DATE, MONDAY, log([{ calories: 100 }, { calories: 200 }]), null);
    if (result.kind !== 'logged') throw new Error('expected logged');
    expect(result.fiber).toEqual({ kind: 'not_recorded' });
  });

  it('is recorded as zero grams when a meal explicitly recorded 0 g', () => {
    const result = buildDay(
      DATE,
      MONDAY,
      log([{ calories: 100, fiber_g: 0 }, { calories: 200 }]),
      null
    );
    if (result.kind !== 'logged') throw new Error('expected logged');
    expect(result.fiber).toEqual({ kind: 'recorded', grams: 0 });
  });

  it('sums only the meals that recorded fiber', () => {
    const result = buildDay(
      DATE,
      MONDAY,
      log([{ calories: 100, fiber_g: 6 }, { calories: 200 }, { calories: 300, fiber_g: 2.5 }]),
      null
    );
    if (result.kind !== 'logged') throw new Error('expected logged');
    expect(result.fiber).toEqual({ kind: 'recorded', grams: 8.5 });
  });

  it('warns when a stored fiber total differs from the recorded fiber by more than 0.5 g', () => {
    const file = log([{ calories: 100, fiber_g: 6 }]);
    file.days[0].totals.fiber_g = 7;
    const result = buildDay(DATE, MONDAY, file, null);
    expect(result.warnings).toEqual([
      { code: 'stored_totals_mismatch', date: DATE, field: 'fiber_g', stored: 7, recomputed: 6 },
    ]);
  });
});

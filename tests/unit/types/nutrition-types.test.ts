/**
 * Nutrition Types Tests
 *
 * Tests for Zod schemas and utility functions in nutrition-types.ts
 */

import { describe, it, expect } from 'vitest';
import {
  MealTypeSchema,
  MealEntrySchema,
  NutritionTotalsSchema,
  DailyNutritionSchema,
  WeeklyNutritionSchema,
  NutritionDataFileSchema,
  POLISH_MEAL_MAP,
  calculateMacroRatios,
  calculateTotals,
  calculateAverages,
  type MealEntry,
  type NutritionTotals,
} from '../../../src/types/nutrition-types.js';

describe('Nutrition Types', () => {
  describe('MealTypeSchema', () => {
    it('validates valid meal types', () => {
      const validTypes = ['breakfast', 'second_breakfast', 'lunch', 'snack', 'dinner'];

      for (const type of validTypes) {
        const result = MealTypeSchema.safeParse(type);
        expect(result.success).toBe(true);
      }
    });

    it('rejects invalid meal types', () => {
      const invalidTypes = ['brunch', 'supper', 'dessert', '', null, undefined, 123];

      for (const type of invalidTypes) {
        const result = MealTypeSchema.safeParse(type);
        expect(result.success).toBe(false);
      }
    });
  });

  describe('POLISH_MEAL_MAP', () => {
    it('maps Śniadanie to breakfast', () => {
      expect(POLISH_MEAL_MAP['Śniadanie']).toBe('breakfast');
    });

    it('maps II Śniadanie to second_breakfast', () => {
      expect(POLISH_MEAL_MAP['II Śniadanie']).toBe('second_breakfast');
    });

    it('maps Obiad to lunch', () => {
      expect(POLISH_MEAL_MAP['Obiad']).toBe('lunch');
    });

    it('maps Przekąska to snack', () => {
      expect(POLISH_MEAL_MAP['Przekąska']).toBe('snack');
    });

    it('maps Kolacja to dinner', () => {
      expect(POLISH_MEAL_MAP['Kolacja']).toBe('dinner');
    });

    it('maps alternative spelling Drugie śniadanie to second_breakfast', () => {
      expect(POLISH_MEAL_MAP['Drugie śniadanie']).toBe('second_breakfast');
    });
  });

  describe('MealEntrySchema', () => {
    const validMealEntry = {
      date: '2026-01-27',
      mealType: 'breakfast',
      name: 'Owsianka z bananem',
      calories: 450,
      protein_g: 15,
      carbs_g: 65,
      fat_g: 12,
      fiber_g: 8,
    };

    it('validates complete valid meal entry', () => {
      const result = MealEntrySchema.safeParse(validMealEntry);
      expect(result.success).toBe(true);
    });

    it('validates meal entry without fiber (optional)', () => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { fiber_g, ...withoutFiber } = validMealEntry;
      const result = MealEntrySchema.safeParse(withoutFiber);
      expect(result.success).toBe(true);
    });

    it('rejects invalid date format (DD.MM.YYYY)', () => {
      const invalidDate = { ...validMealEntry, date: '27.01.2026' };
      const result = MealEntrySchema.safeParse(invalidDate);
      expect(result.success).toBe(false);
    });

    it('rejects empty name', () => {
      const emptyName = { ...validMealEntry, name: '' };
      const result = MealEntrySchema.safeParse(emptyName);
      expect(result.success).toBe(false);
    });

    it('rejects negative calories', () => {
      const negativeCals = { ...validMealEntry, calories: -100 };
      const result = MealEntrySchema.safeParse(negativeCals);
      expect(result.success).toBe(false);
    });

    it('rejects negative macros', () => {
      const negativeProtein = { ...validMealEntry, protein_g: -5 };
      const result = MealEntrySchema.safeParse(negativeProtein);
      expect(result.success).toBe(false);
    });

    it('accepts zero values for macros', () => {
      const zeroMacros = {
        ...validMealEntry,
        calories: 0,
        protein_g: 0,
        carbs_g: 0,
        fat_g: 0,
      };
      const result = MealEntrySchema.safeParse(zeroMacros);
      expect(result.success).toBe(true);
    });
  });

  describe('NutritionTotalsSchema', () => {
    it('validates complete totals', () => {
      const totals = {
        calories: 2000,
        protein_g: 150,
        carbs_g: 200,
        fat_g: 70,
        fiber_g: 30,
      };
      const result = NutritionTotalsSchema.safeParse(totals);
      expect(result.success).toBe(true);
    });

    it('validates totals without fiber', () => {
      const totals = {
        calories: 2000,
        protein_g: 150,
        carbs_g: 200,
        fat_g: 70,
      };
      const result = NutritionTotalsSchema.safeParse(totals);
      expect(result.success).toBe(true);
    });
  });

  describe('DailyNutritionSchema', () => {
    it('validates daily nutrition data', () => {
      const daily = {
        date: '2026-01-27',
        meals: [
          {
            date: '2026-01-27',
            mealType: 'breakfast',
            name: 'Owsianka',
            calories: 400,
            protein_g: 12,
            carbs_g: 60,
            fat_g: 10,
          },
        ],
        totals: {
          calories: 400,
          protein_g: 12,
          carbs_g: 60,
          fat_g: 10,
        },
        mealCount: 1,
      };
      const result = DailyNutritionSchema.safeParse(daily);
      expect(result.success).toBe(true);
    });

    it('validates daily nutrition with empty meals array', () => {
      const daily = {
        date: '2026-01-27',
        meals: [],
        totals: {
          calories: 0,
          protein_g: 0,
          carbs_g: 0,
          fat_g: 0,
        },
        mealCount: 0,
      };
      const result = DailyNutritionSchema.safeParse(daily);
      expect(result.success).toBe(true);
    });
  });

  describe('WeeklyNutritionSchema', () => {
    it('validates weekly nutrition data', () => {
      const weekly = {
        weekStart: '2026-01-20',
        weekEnd: '2026-01-26',
        days: [],
        averages: {
          calories: 2000,
          protein_g: 150,
          carbs_g: 200,
          fat_g: 70,
        },
        totalMeals: 21,
      };
      const result = WeeklyNutritionSchema.safeParse(weekly);
      expect(result.success).toBe(true);
    });
  });

  describe('NutritionDataFileSchema', () => {
    it('validates complete data file structure', () => {
      const file = {
        weekStart: '2026-01-20',
        weekEnd: '2026-01-26',
        importedAt: '2026-01-27T10:00:00Z',
        source: 'fitatu-csv',
        days: [],
        averages: {
          calories: 2000,
          protein_g: 150,
          carbs_g: 200,
          fat_g: 70,
        },
        totalMeals: 21,
      };
      const result = NutritionDataFileSchema.safeParse(file);
      expect(result.success).toBe(true);
    });

    it('rejects invalid source', () => {
      const file = {
        weekStart: '2026-01-20',
        weekEnd: '2026-01-26',
        importedAt: '2026-01-27T10:00:00Z',
        source: 'myfitnesspal', // invalid
        days: [],
        averages: { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
        totalMeals: 0,
      };
      const result = NutritionDataFileSchema.safeParse(file);
      expect(result.success).toBe(false);
    });
  });
});

describe('Nutrition Utility Functions', () => {
  describe('calculateMacroRatios', () => {
    it('calculates correct ratios for balanced macros', () => {
      // 150g protein = 600 cal, 200g carbs = 800 cal, 70g fat = 630 cal
      // Total from macros = 2030 cal
      const totals: NutritionTotals = {
        calories: 2030,
        protein_g: 150,
        carbs_g: 200,
        fat_g: 70,
      };

      const ratios = calculateMacroRatios(totals);

      // protein: 600/2030 = 29.6% → 30%
      // carbs: 800/2030 = 39.4% → 39%
      // fat: 630/2030 = 31.0% → 31%
      expect(ratios.protein).toBe(30);
      expect(ratios.carbs).toBe(39);
      expect(ratios.fat).toBe(31);
    });

    it('returns zeros for zero totals', () => {
      const totals: NutritionTotals = {
        calories: 0,
        protein_g: 0,
        carbs_g: 0,
        fat_g: 0,
      };

      const ratios = calculateMacroRatios(totals);

      expect(ratios.protein).toBe(0);
      expect(ratios.carbs).toBe(0);
      expect(ratios.fat).toBe(0);
    });

    it('handles high protein diet ratios', () => {
      // 200g protein = 800 cal, 100g carbs = 400 cal, 50g fat = 450 cal
      // Total = 1650 cal
      const totals: NutritionTotals = {
        calories: 1650,
        protein_g: 200,
        carbs_g: 100,
        fat_g: 50,
      };

      const ratios = calculateMacroRatios(totals);

      expect(ratios.protein).toBe(48); // 800/1650 = 48.5%
      expect(ratios.carbs).toBe(24); // 400/1650 = 24.2%
      expect(ratios.fat).toBe(27); // 450/1650 = 27.3%
    });

    it('handles keto diet ratios (high fat, low carb)', () => {
      // 100g protein = 400 cal, 25g carbs = 100 cal, 150g fat = 1350 cal
      // Total = 1850 cal
      const totals: NutritionTotals = {
        calories: 1850,
        protein_g: 100,
        carbs_g: 25,
        fat_g: 150,
      };

      const ratios = calculateMacroRatios(totals);

      expect(ratios.protein).toBe(22); // 400/1850 = 21.6%
      expect(ratios.carbs).toBe(5); // 100/1850 = 5.4%
      expect(ratios.fat).toBe(73); // 1350/1850 = 73.0%
    });
  });

  describe('calculateTotals', () => {
    it('calculates totals from multiple meals', () => {
      const meals: MealEntry[] = [
        {
          date: '2026-01-27',
          mealType: 'breakfast',
          name: 'Owsianka',
          calories: 400,
          protein_g: 12,
          carbs_g: 60,
          fat_g: 10,
          fiber_g: 8,
        },
        {
          date: '2026-01-27',
          mealType: 'lunch',
          name: 'Kurczak z ryżem',
          calories: 600,
          protein_g: 45,
          carbs_g: 50,
          fat_g: 15,
          fiber_g: 3,
        },
      ];

      const totals = calculateTotals(meals);

      expect(totals.calories).toBe(1000);
      expect(totals.protein_g).toBe(57);
      expect(totals.carbs_g).toBe(110);
      expect(totals.fat_g).toBe(25);
      expect(totals.fiber_g).toBe(11);
    });

    it('returns zeros for empty array', () => {
      const totals = calculateTotals([]);

      expect(totals.calories).toBe(0);
      expect(totals.protein_g).toBe(0);
      expect(totals.carbs_g).toBe(0);
      expect(totals.fat_g).toBe(0);
      expect(totals.fiber_g).toBe(0);
    });

    it('handles meals without fiber', () => {
      const meals: MealEntry[] = [
        {
          date: '2026-01-27',
          mealType: 'snack',
          name: 'Jabłko',
          calories: 80,
          protein_g: 0,
          carbs_g: 20,
          fat_g: 0,
        },
      ];

      const totals = calculateTotals(meals);

      expect(totals.calories).toBe(80);
      expect(totals.fiber_g).toBe(0);
    });
  });

  describe('calculateAverages', () => {
    it('calculates averages from daily totals', () => {
      const dailyTotals: NutritionTotals[] = [
        { calories: 2000, protein_g: 150, carbs_g: 200, fat_g: 70, fiber_g: 30 },
        { calories: 2200, protein_g: 160, carbs_g: 220, fat_g: 80, fiber_g: 25 },
        { calories: 1800, protein_g: 140, carbs_g: 180, fat_g: 60, fiber_g: 35 },
      ];

      const averages = calculateAverages(dailyTotals);

      expect(averages.calories).toBe(2000); // (2000+2200+1800)/3 = 2000
      expect(averages.protein_g).toBe(150); // (150+160+140)/3 = 150
      expect(averages.carbs_g).toBe(200); // (200+220+180)/3 = 200
      expect(averages.fat_g).toBe(70); // (70+80+60)/3 = 70
      expect(averages.fiber_g).toBe(30); // (30+25+35)/3 = 30
    });

    it('returns zeros for empty array', () => {
      const averages = calculateAverages([]);

      expect(averages.calories).toBe(0);
      expect(averages.protein_g).toBe(0);
      expect(averages.carbs_g).toBe(0);
      expect(averages.fat_g).toBe(0);
      expect(averages.fiber_g).toBe(0);
    });

    it('handles single day correctly', () => {
      const dailyTotals: NutritionTotals[] = [
        { calories: 2500, protein_g: 180, carbs_g: 250, fat_g: 90 },
      ];

      const averages = calculateAverages(dailyTotals);

      expect(averages.calories).toBe(2500);
      expect(averages.protein_g).toBe(180);
      expect(averages.carbs_g).toBe(250);
      expect(averages.fat_g).toBe(90);
    });

    it('rounds averages to whole numbers', () => {
      const dailyTotals: NutritionTotals[] = [
        { calories: 2001, protein_g: 151, carbs_g: 201, fat_g: 71 },
        { calories: 2002, protein_g: 152, carbs_g: 202, fat_g: 72 },
      ];

      const averages = calculateAverages(dailyTotals);

      // 2001.5 rounds to 2002, etc.
      expect(Number.isInteger(averages.calories)).toBe(true);
      expect(Number.isInteger(averages.protein_g)).toBe(true);
      expect(Number.isInteger(averages.carbs_g)).toBe(true);
      expect(Number.isInteger(averages.fat_g)).toBe(true);
    });
  });
});

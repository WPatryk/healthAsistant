/**
 * Tests for Nutrition Repository
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync, writeFileSync } from 'fs';
import {
  FileSystemNutritionRepository,
  nutritionRepository,
} from '../../../src/nutrition/nutrition-repository.js';
import type { WeeklyNutrition } from '../../../src/types/nutrition-types.js';

describe('nutrition-repository', () => {
  const testBasePath = 'tests/temp/nutrition';
  let repository: FileSystemNutritionRepository;

  beforeEach(() => {
    // Create fresh repository with temp directory
    repository = new FileSystemNutritionRepository(testBasePath);
  });

  afterEach(() => {
    // Clean up temp directory
    if (existsSync(testBasePath)) {
      rmSync(testBasePath, { recursive: true });
    }
  });

  describe('getFilePath', () => {
    it('returns correct path for week start date', () => {
      const filePath = repository.getFilePath('2026-01-20');

      expect(filePath).toContain('2026-01-20_nutrition.json');
      expect(filePath).toContain('tests');
      expect(filePath).toContain('temp');
      expect(filePath).toContain('nutrition');
    });

    it('handles various date formats', () => {
      const path1 = repository.getFilePath('2026-01-01');
      const path2 = repository.getFilePath('2025-12-31');

      expect(path1).toContain('2026-01-01_nutrition.json');
      expect(path2).toContain('2025-12-31_nutrition.json');
    });
  });

  describe('exists', () => {
    it('returns false when file does not exist', () => {
      expect(repository.exists('2026-01-20')).toBe(false);
    });

    it('returns true when file exists', () => {
      // Create directory and file
      mkdirSync(testBasePath, { recursive: true });
      const filePath = repository.getFilePath('2026-01-20');
      writeFileSync(filePath, '{}');

      expect(repository.exists('2026-01-20')).toBe(true);
    });
  });

  describe('save', () => {
    const validWeeklyNutrition: WeeklyNutrition = {
      weekStart: '2026-01-20',
      weekEnd: '2026-01-26',
      days: [
        {
          date: '2026-01-20',
          meals: [
            {
              date: '2026-01-20',
              mealType: 'breakfast',
              name: 'Owsianka z bananem',
              calories: 450,
              protein_g: 15,
              carbs_g: 65,
              fat_g: 12,
              fiber_g: 8,
            },
            {
              date: '2026-01-20',
              mealType: 'lunch',
              name: 'Kurczak z ryżem',
              calories: 650,
              protein_g: 45,
              carbs_g: 55,
              fat_g: 18,
              fiber_g: 3,
            },
          ],
          totals: {
            calories: 1100,
            protein_g: 60,
            carbs_g: 120,
            fat_g: 30,
            fiber_g: 11,
          },
          mealCount: 2,
        },
      ],
      averages: {
        calories: 1100,
        protein_g: 60,
        carbs_g: 120,
        fat_g: 30,
        fiber_g: 11,
      },
      totalMeals: 2,
    };

    it('saves nutrition data and returns file path', () => {
      const savedPath = repository.save(validWeeklyNutrition);

      expect(savedPath).toContain('2026-01-20_nutrition.json');
      expect(existsSync(savedPath)).toBe(true);
    });

    it('creates directory structure if not exists', () => {
      expect(existsSync(testBasePath)).toBe(false);

      repository.save(validWeeklyNutrition);

      expect(existsSync(testBasePath)).toBe(true);
    });

    it('saves data with correct structure', () => {
      repository.save(validWeeklyNutrition);

      // Load and verify
      const loaded = repository.load('2026-01-20');
      expect(loaded).not.toBeNull();
      expect(loaded?.weekStart).toBe('2026-01-20');
      expect(loaded?.weekEnd).toBe('2026-01-26');
      expect(loaded?.days.length).toBe(1);
      expect(loaded?.totalMeals).toBe(2);
    });

    it('overwrites existing file', () => {
      repository.save(validWeeklyNutrition);

      const updatedNutrition: WeeklyNutrition = {
        ...validWeeklyNutrition,
        totalMeals: 5,
      };

      repository.save(updatedNutrition);

      const loaded = repository.load('2026-01-20');
      expect(loaded?.totalMeals).toBe(5);
    });
  });

  describe('load', () => {
    const validWeeklyNutrition: WeeklyNutrition = {
      weekStart: '2026-01-20',
      weekEnd: '2026-01-26',
      days: [
        {
          date: '2026-01-20',
          meals: [],
          totals: {
            calories: 0,
            protein_g: 0,
            carbs_g: 0,
            fat_g: 0,
            fiber_g: 0,
          },
          mealCount: 0,
        },
      ],
      averages: {
        calories: 0,
        protein_g: 0,
        carbs_g: 0,
        fat_g: 0,
        fiber_g: 0,
      },
      totalMeals: 0,
    };

    it('returns null when file does not exist', () => {
      const loaded = repository.load('2026-01-20');
      expect(loaded).toBeNull();
    });

    it('loads saved nutrition data', () => {
      repository.save(validWeeklyNutrition);

      const loaded = repository.load('2026-01-20');

      expect(loaded).not.toBeNull();
      expect(loaded?.weekStart).toBe('2026-01-20');
      expect(loaded?.weekEnd).toBe('2026-01-26');
    });

    it('throws error for corrupted JSON', () => {
      mkdirSync(testBasePath, { recursive: true });
      const filePath = repository.getFilePath('2026-01-20');
      writeFileSync(filePath, 'not valid json {{{');

      expect(() => repository.load('2026-01-20')).toThrow('Failed to load nutrition data');
    });

    it.each([
      [
        'a weekStart that differs from the file name',
        { weekStart: '2026-01-13', weekEnd: '2026-01-19' },
        'invalid field weekStart',
      ],
      [
        'a weekEnd that is not weekStart + 6 days',
        { weekEnd: '2026-01-27' },
        'invalid field weekEnd',
      ],
      [
        'a day outside the week',
        { days: [{ ...validWeeklyNutrition.days[0], date: '2026-01-27' }] },
        'invalid field days[0].date',
      ],
      [
        'a meal dated differently from its day',
        {
          days: [
            {
              ...validWeeklyNutrition.days[0],
              meals: [
                {
                  date: '2026-01-21',
                  mealType: 'lunch',
                  name: 'x',
                  calories: 1,
                  protein_g: 0,
                  carbs_g: 0,
                  fat_g: 0,
                },
              ],
            },
          ],
        },
        'invalid field days[0].meals[0].date',
      ],
      ['a missing source', { source: undefined }, 'invalid field source'],
    ])('rejects a stored file with %s, naming the field', (_label, patch, diagnostic) => {
      mkdirSync(testBasePath, { recursive: true });
      const filePath = repository.getFilePath('2026-01-20');
      writeFileSync(
        filePath,
        JSON.stringify({
          ...validWeeklyNutrition,
          importedAt: '2026-01-27T00:00:00.000Z',
          source: 'fitatu-csv',
          ...patch,
        })
      );

      expect(() => repository.load('2026-01-20')).toThrow(diagnostic);
      expect(() => repository.load('2026-01-20')).toThrow(filePath);
    });

    it('loads data with correct meal structure', () => {
      const nutritionWithMeals: WeeklyNutrition = {
        weekStart: '2026-01-20',
        weekEnd: '2026-01-26',
        days: [
          {
            date: '2026-01-20',
            meals: [
              {
                date: '2026-01-20',
                mealType: 'breakfast',
                name: 'Test Meal',
                calories: 500,
                protein_g: 30,
                carbs_g: 50,
                fat_g: 20,
                fiber_g: 5,
              },
            ],
            totals: {
              calories: 500,
              protein_g: 30,
              carbs_g: 50,
              fat_g: 20,
              fiber_g: 5,
            },
            mealCount: 1,
          },
        ],
        averages: {
          calories: 500,
          protein_g: 30,
          carbs_g: 50,
          fat_g: 20,
          fiber_g: 5,
        },
        totalMeals: 1,
      };

      repository.save(nutritionWithMeals);
      const loaded = repository.load('2026-01-20');

      expect(loaded?.days[0].meals[0].name).toBe('Test Meal');
      expect(loaded?.days[0].meals[0].mealType).toBe('breakfast');
    });
  });

  describe('default repository instance', () => {
    it('exports a default repository instance', () => {
      expect(nutritionRepository).toBeInstanceOf(FileSystemNutritionRepository);
    });

    it('uses default path', () => {
      const filePath = nutritionRepository.getFilePath('2026-01-20');
      expect(filePath).toContain('data');
      expect(filePath).toContain('nutrition');
      expect(filePath).toContain('logs');
    });
  });

  describe('integration scenarios', () => {
    it('handles full save and load cycle', () => {
      const weeklyData: WeeklyNutrition = {
        weekStart: '2026-01-13',
        weekEnd: '2026-01-19',
        days: [
          {
            date: '2026-01-13',
            meals: [
              {
                date: '2026-01-13',
                mealType: 'breakfast',
                name: 'Owsianka',
                calories: 400,
                protein_g: 12,
                carbs_g: 60,
                fat_g: 10,
                fiber_g: 8,
              },
              {
                date: '2026-01-13',
                mealType: 'lunch',
                name: 'Sałatka z kurczakiem',
                calories: 600,
                protein_g: 40,
                carbs_g: 30,
                fat_g: 25,
                fiber_g: 10,
              },
              {
                date: '2026-01-13',
                mealType: 'dinner',
                name: 'Łosoś z warzywami',
                calories: 700,
                protein_g: 50,
                carbs_g: 20,
                fat_g: 35,
                fiber_g: 8,
              },
            ],
            totals: {
              calories: 1700,
              protein_g: 102,
              carbs_g: 110,
              fat_g: 70,
              fiber_g: 26,
            },
            mealCount: 3,
          },
          {
            date: '2026-01-14',
            meals: [
              {
                date: '2026-01-14',
                mealType: 'breakfast',
                name: 'Jajecznica',
                calories: 350,
                protein_g: 25,
                carbs_g: 5,
                fat_g: 25,
                fiber_g: 0,
              },
            ],
            totals: {
              calories: 350,
              protein_g: 25,
              carbs_g: 5,
              fat_g: 25,
              fiber_g: 0,
            },
            mealCount: 1,
          },
        ],
        averages: {
          calories: 1025,
          protein_g: 63.5,
          carbs_g: 57.5,
          fat_g: 47.5,
          fiber_g: 13,
        },
        totalMeals: 4,
      };

      // Save
      const savedPath = repository.save(weeklyData);
      expect(existsSync(savedPath)).toBe(true);

      // Verify exists
      expect(repository.exists('2026-01-13')).toBe(true);
      expect(repository.exists('2026-01-20')).toBe(false);

      // Load
      const loaded = repository.load('2026-01-13');
      expect(loaded).not.toBeNull();
      expect(loaded?.weekStart).toBe('2026-01-13');
      expect(loaded?.weekEnd).toBe('2026-01-19');
      expect(loaded?.days.length).toBe(2);
      expect(loaded?.totalMeals).toBe(4);

      // Verify daily data
      const day1 = loaded?.days.find((d) => d.date === '2026-01-13');
      expect(day1?.mealCount).toBe(3);
      expect(day1?.totals.calories).toBe(1700);

      const day2 = loaded?.days.find((d) => d.date === '2026-01-14');
      expect(day2?.mealCount).toBe(1);
      expect(day2?.meals[0].name).toBe('Jajecznica');
    });

    it('handles multiple weeks', () => {
      const week1: WeeklyNutrition = {
        weekStart: '2026-01-13',
        weekEnd: '2026-01-19',
        days: [],
        averages: { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 },
        totalMeals: 0,
      };

      const week2: WeeklyNutrition = {
        weekStart: '2026-01-20',
        weekEnd: '2026-01-26',
        days: [],
        averages: { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 },
        totalMeals: 0,
      };

      repository.save(week1);
      repository.save(week2);

      expect(repository.exists('2026-01-13')).toBe(true);
      expect(repository.exists('2026-01-20')).toBe(true);

      const loadedWeek1 = repository.load('2026-01-13');
      const loadedWeek2 = repository.load('2026-01-20');

      expect(loadedWeek1?.weekStart).toBe('2026-01-13');
      expect(loadedWeek2?.weekStart).toBe('2026-01-20');
    });
  });
});

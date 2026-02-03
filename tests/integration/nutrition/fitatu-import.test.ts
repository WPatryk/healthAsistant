/**
 * Integration tests for Fitatu CSV import pipeline
 *
 * Tests the complete flow: CSV → Parse → Create Weekly → Save → Load
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { parseFitatuCsv, createWeeklyNutrition } from '../../../src/nutrition/fitatu-parser.js';
import { FileSystemNutritionRepository } from '../../../src/nutrition/nutrition-repository.js';

describe('fitatu-import integration', () => {
  const testDir = 'tests/temp/integration-nutrition';
  let repository: FileSystemNutritionRepository;

  beforeEach(() => {
    mkdirSync(testDir, { recursive: true });
    repository = new FileSystemNutritionRepository(join(testDir, 'logs'));
  });

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true });
    }
  });

  describe('complete import flow', () => {
    it('imports sample CSV and saves correctly', () => {
      // Sample CSV content (same format as Fitatu exports)
      const csvContent = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
20.01.2026;Śniadanie;Owsianka z bananem;450;15;65;12;8
20.01.2026;Obiad;Kurczak z ryżem;650;45;55;18;3
20.01.2026;Kolacja;Sałatka z łososiem;480;35;15;28;5
21.01.2026;Śniadanie;Jajecznica;300;20;5;22;0
21.01.2026;Obiad;Makaron z warzywami;550;18;75;15;6`;

      // Step 1: Parse CSV
      const parseResult = parseFitatuCsv(csvContent);

      expect(parseResult.parsed).toBe(5);
      expect(parseResult.skipped).toBe(0);
      expect(parseResult.errors.length).toBe(0);
      expect(parseResult.entries.length).toBe(5);

      // Step 2: Create weekly nutrition
      const weekStart = '2026-01-20';
      const weekEnd = '2026-01-26';
      const weeklyNutrition = createWeeklyNutrition(parseResult.entries, weekStart, weekEnd);

      expect(weeklyNutrition.weekStart).toBe(weekStart);
      expect(weeklyNutrition.weekEnd).toBe(weekEnd);
      expect(weeklyNutrition.days.length).toBe(2); // Jan 20 and Jan 21
      expect(weeklyNutrition.totalMeals).toBe(5);

      // Verify day 1 (Jan 20)
      const day1 = weeklyNutrition.days.find((d) => d.date === '2026-01-20');
      expect(day1).toBeDefined();
      expect(day1?.mealCount).toBe(3);
      expect(day1?.totals.calories).toBe(1580);
      expect(day1?.totals.protein_g).toBe(95);

      // Verify day 2 (Jan 21)
      const day2 = weeklyNutrition.days.find((d) => d.date === '2026-01-21');
      expect(day2).toBeDefined();
      expect(day2?.mealCount).toBe(2);
      expect(day2?.totals.calories).toBe(850);

      // Verify averages
      expect(weeklyNutrition.averages.calories).toBe(1215); // (1580 + 850) / 2

      // Step 3: Save to repository
      const savedPath = repository.save(weeklyNutrition);
      expect(existsSync(savedPath)).toBe(true);

      // Step 4: Load and verify
      const loaded = repository.load(weekStart);
      expect(loaded).not.toBeNull();
      expect(loaded?.weekStart).toBe(weekStart);
      expect(loaded?.totalMeals).toBe(5);
      expect(loaded?.days.length).toBe(2);

      // Verify data integrity
      const loadedDay1 = loaded?.days.find((d) => d.date === '2026-01-20');
      expect(loadedDay1?.meals[0].name).toBe('Owsianka z bananem');
      expect(loadedDay1?.meals[0].mealType).toBe('breakfast');
    });

    it('handles CSV with BOM and encoding', () => {
      // BOM character at the beginning
      const csvWithBom = `\uFEFFData;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
20.01.2026;Śniadanie;Owsianka;400;12;60;10;8`;

      const parseResult = parseFitatuCsv(csvWithBom);

      expect(parseResult.parsed).toBe(1);
      expect(parseResult.errors.length).toBe(0);

      const weeklyNutrition = createWeeklyNutrition(
        parseResult.entries,
        '2026-01-20',
        '2026-01-26'
      );
      repository.save(weeklyNutrition);

      const loaded = repository.load('2026-01-20');
      expect(loaded?.totalMeals).toBe(1);
    });

    it('handles multi-week data in single CSV', () => {
      const csvContent = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
15.01.2026;Śniadanie;Meal Week 1;400;20;50;15;5
22.01.2026;Śniadanie;Meal Week 2;450;25;55;12;8`;

      const parseResult = parseFitatuCsv(csvContent);
      expect(parseResult.parsed).toBe(2);

      // Import for week of Jan 20
      const week2Nutrition = createWeeklyNutrition(parseResult.entries, '2026-01-20', '2026-01-26');

      // Should only include Jan 22 data
      expect(week2Nutrition.days.length).toBe(1);
      expect(week2Nutrition.days[0].date).toBe('2026-01-22');
      expect(week2Nutrition.totalMeals).toBe(1);

      // Import for week of Jan 13
      const week1Nutrition = createWeeklyNutrition(parseResult.entries, '2026-01-13', '2026-01-19');

      // Should only include Jan 15 data
      expect(week1Nutrition.days.length).toBe(1);
      expect(week1Nutrition.days[0].date).toBe('2026-01-15');
      expect(week1Nutrition.totalMeals).toBe(1);
    });

    it('handles comma decimal format', () => {
      // Some CSV exports might have comma decimals
      const csvContent = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
20.01.2026;Śniadanie;Test Meal;450,5;15,2;65,8;12,3;8,1`;

      const parseResult = parseFitatuCsv(csvContent);

      expect(parseResult.parsed).toBe(1);
      expect(parseResult.entries[0].calories).toBe(450.5);
      expect(parseResult.entries[0].protein_g).toBe(15.2);
    });

    it('preserves all meal types correctly', () => {
      const csvContent = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
20.01.2026;Śniadanie;Breakfast;300;15;40;10;5
20.01.2026;II Śniadanie;Second Breakfast;200;10;25;8;3
20.01.2026;Obiad;Lunch;600;40;50;25;10
20.01.2026;Przekąska;Snack;150;5;20;5;2
20.01.2026;Kolacja;Dinner;500;35;30;20;8`;

      const parseResult = parseFitatuCsv(csvContent);
      expect(parseResult.parsed).toBe(5);

      const weeklyNutrition = createWeeklyNutrition(
        parseResult.entries,
        '2026-01-20',
        '2026-01-26'
      );

      const day = weeklyNutrition.days[0];
      expect(day.meals.length).toBe(5);

      const mealTypes = day.meals.map((m) => m.mealType);
      expect(mealTypes).toContain('breakfast');
      expect(mealTypes).toContain('second_breakfast');
      expect(mealTypes).toContain('lunch');
      expect(mealTypes).toContain('snack');
      expect(mealTypes).toContain('dinner');
    });

    it('calculates totals and averages correctly', () => {
      const csvContent = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
20.01.2026;Śniadanie;Meal 1;500;30;50;20;10
20.01.2026;Obiad;Meal 2;700;40;60;25;15
21.01.2026;Śniadanie;Meal 3;400;25;45;15;8`;

      const parseResult = parseFitatuCsv(csvContent);
      const weeklyNutrition = createWeeklyNutrition(
        parseResult.entries,
        '2026-01-20',
        '2026-01-26'
      );

      // Day 1 totals: 500+700=1200 cal, 30+40=70 protein
      const day1 = weeklyNutrition.days.find((d) => d.date === '2026-01-20');
      expect(day1?.totals.calories).toBe(1200);
      expect(day1?.totals.protein_g).toBe(70);

      // Day 2 totals: 400 cal, 25 protein
      const day2 = weeklyNutrition.days.find((d) => d.date === '2026-01-21');
      expect(day2?.totals.calories).toBe(400);
      expect(day2?.totals.protein_g).toBe(25);

      // Weekly averages: (1200+400)/2=800
      expect(weeklyNutrition.averages.calories).toBe(800);
      // (70+25)/2 = 47.5, rounded to 48
      expect(weeklyNutrition.averages.protein_g).toBe(48);
    });
  });

  describe('file persistence', () => {
    it('creates correct JSON file structure', () => {
      const csvContent = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
20.01.2026;Śniadanie;Test;500;30;50;20;10`;

      const parseResult = parseFitatuCsv(csvContent);
      const weeklyNutrition = createWeeklyNutrition(
        parseResult.entries,
        '2026-01-20',
        '2026-01-26'
      );
      const savedPath = repository.save(weeklyNutrition);

      // Read raw JSON and verify structure
      const rawContent = readFileSync(savedPath, 'utf-8');
      const jsonData = JSON.parse(rawContent) as Record<string, unknown>;

      expect(jsonData['weekStart']).toBe('2026-01-20');
      expect(jsonData['weekEnd']).toBe('2026-01-26');
      expect(jsonData['source']).toBe('fitatu-csv');
      expect(jsonData['importedAt']).toBeDefined();
      expect(jsonData['days']).toBeInstanceOf(Array);
      expect(jsonData['averages']).toBeDefined();
      expect(jsonData['totalMeals']).toBe(1);
    });

    it('handles update/overwrite of existing data', () => {
      const csvContent1 = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
20.01.2026;Śniadanie;Original;500;30;50;20;10`;

      const csvContent2 = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
20.01.2026;Śniadanie;Updated;600;35;55;25;12
20.01.2026;Obiad;New Meal;700;40;60;30;15`;

      // First import
      const parseResult1 = parseFitatuCsv(csvContent1);
      const weeklyNutrition1 = createWeeklyNutrition(
        parseResult1.entries,
        '2026-01-20',
        '2026-01-26'
      );
      repository.save(weeklyNutrition1);

      const loaded1 = repository.load('2026-01-20');
      expect(loaded1?.totalMeals).toBe(1);

      // Second import (overwrites)
      const parseResult2 = parseFitatuCsv(csvContent2);
      const weeklyNutrition2 = createWeeklyNutrition(
        parseResult2.entries,
        '2026-01-20',
        '2026-01-26'
      );
      repository.save(weeklyNutrition2);

      const loaded2 = repository.load('2026-01-20');
      expect(loaded2?.totalMeals).toBe(2);
      expect(loaded2?.days[0].meals[0].name).toBe('Updated');
    });
  });

  describe('edge cases', () => {
    it('handles empty CSV with only headers', () => {
      const csvContent = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)`;

      const parseResult = parseFitatuCsv(csvContent);
      expect(parseResult.parsed).toBe(0);
      expect(parseResult.entries.length).toBe(0);

      const weeklyNutrition = createWeeklyNutrition(
        parseResult.entries,
        '2026-01-20',
        '2026-01-26'
      );
      expect(weeklyNutrition.days.length).toBe(0);
      expect(weeklyNutrition.totalMeals).toBe(0);
    });

    it('handles week with no matching data', () => {
      const csvContent = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
15.01.2026;Śniadanie;Old Meal;500;30;50;20;10`;

      const parseResult = parseFitatuCsv(csvContent);

      // Request week that has no data
      const weeklyNutrition = createWeeklyNutrition(
        parseResult.entries,
        '2026-01-27',
        '2026-02-02'
      );

      expect(weeklyNutrition.days.length).toBe(0);
      expect(weeklyNutrition.totalMeals).toBe(0);
      expect(weeklyNutrition.averages.calories).toBe(0);
    });

    it('handles single day with multiple meals', () => {
      const csvContent = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
20.01.2026;Śniadanie;Meal 1;300;15;40;10;5
20.01.2026;II Śniadanie;Meal 2;200;10;25;8;3
20.01.2026;Obiad;Meal 3;600;40;50;25;10
20.01.2026;Przekąska;Meal 4;150;5;20;5;2
20.01.2026;Kolacja;Meal 5;500;35;30;20;8
20.01.2026;Przekąska;Meal 6;100;3;15;4;1`;

      const parseResult = parseFitatuCsv(csvContent);
      expect(parseResult.parsed).toBe(6);

      const weeklyNutrition = createWeeklyNutrition(
        parseResult.entries,
        '2026-01-20',
        '2026-01-26'
      );

      expect(weeklyNutrition.days.length).toBe(1);
      expect(weeklyNutrition.days[0].mealCount).toBe(6);
      expect(weeklyNutrition.days[0].totals.calories).toBe(1850);
      expect(weeklyNutrition.totalMeals).toBe(6);
    });
  });
});

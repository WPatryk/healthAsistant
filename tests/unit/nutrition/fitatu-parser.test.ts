/**
 * Fitatu Parser Tests
 *
 * Tests for CSV parsing functionality for Fitatu nutrition exports
 */

import { describe, it, expect, vi } from 'vitest';
import {
  parsePolishDate,
  mapMealType,
  parseNumber,
  removeBOM,
  detectDelimiter,
  parseFitatuCsv,
  groupByDate,
  createDailyNutrition,
  createWeeklyNutrition,
  groupByWeek,
  parseFitatuToWeekly,
} from '../../../src/nutrition/fitatu-parser.js';
import type { MealEntry } from '../../../src/types/nutrition-types.js';

// Mock logger to prevent console output
vi.mock('../../../src/utils/logger.js', () => ({
  createLogger: () => ({
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
}));

describe('parsePolishDate', () => {
  it('converts DD.MM.YYYY to YYYY-MM-DD', () => {
    expect(parsePolishDate('27.01.2026')).toBe('2026-01-27');
  });

  it('handles single digit days', () => {
    expect(parsePolishDate('1.01.2026')).toBe('2026-01-01');
  });

  it('handles single digit months', () => {
    expect(parsePolishDate('27.1.2026')).toBe('2026-01-27');
  });

  it('preserves ISO date format', () => {
    expect(parsePolishDate('2026-01-27')).toBe('2026-01-27');
  });

  it('trims whitespace', () => {
    expect(parsePolishDate('  27.01.2026  ')).toBe('2026-01-27');
  });

  it('throws for invalid date format', () => {
    expect(() => parsePolishDate('01/27/2026')).toThrow('Invalid date format');
    expect(() => parsePolishDate('2026.01.27')).toThrow('Invalid date format');
    expect(() => parsePolishDate('invalid')).toThrow('Invalid date format');
  });
});

describe('mapMealType', () => {
  it('maps Śniadanie to breakfast', () => {
    expect(mapMealType('Śniadanie')).toBe('breakfast');
  });

  it('maps II Śniadanie to second_breakfast', () => {
    expect(mapMealType('II Śniadanie')).toBe('second_breakfast');
  });

  it('maps Obiad to lunch', () => {
    expect(mapMealType('Obiad')).toBe('lunch');
  });

  it('maps Przekąska to snack', () => {
    expect(mapMealType('Przekąska')).toBe('snack');
  });

  it('maps Kolacja to dinner', () => {
    expect(mapMealType('Kolacja')).toBe('dinner');
  });

  it('trims whitespace', () => {
    expect(mapMealType('  Śniadanie  ')).toBe('breakfast');
  });

  it('returns default for unknown meal type', () => {
    expect(mapMealType('Brunch')).toBe('snack');
    expect(mapMealType('Unknown', 'lunch')).toBe('lunch');
  });

  it('handles case-insensitive matching', () => {
    expect(mapMealType('śniadanie')).toBe('breakfast');
    expect(mapMealType('OBIAD')).toBe('lunch');
  });
});

describe('parseNumber', () => {
  it('parses integer values', () => {
    expect(parseNumber('450')).toBe(450);
  });

  it('parses decimal with dot', () => {
    expect(parseNumber('12.5')).toBe(12.5);
  });

  it('parses decimal with comma (European format)', () => {
    expect(parseNumber('12,5')).toBe(12.5);
  });

  it.each([
    '',
    ' ',
    null,
    undefined,
    'abc',
    'NaN',
    'Infinity',
    '12kcal',
    '1,2,3',
    '1.2.3',
    '1e3',
    '-0.01',
  ])('rejects incomplete or invalid intake %s', (value) => {
    expect(() => parseNumber(value)).toThrow('Invalid numeric value:');
  });

  it('preserves legitimate zero intake', () => {
    expect(parseNumber('0')).toBe(0);
    expect(parseNumber('0,0')).toBe(0);
  });

  it('rejects numbers that overflow during rounding', () => {
    expect(() => parseNumber('9'.repeat(309))).toThrow('Numeric value is too large');
  });

  it('trims whitespace', () => {
    expect(parseNumber('  100  ')).toBe(100);
  });

  it('rounds to 1 decimal place', () => {
    expect(parseNumber('12.555')).toBe(12.6);
    expect(parseNumber('12.544')).toBe(12.5);
  });
});

describe('removeBOM', () => {
  it('removes UTF-8 BOM from start', () => {
    const withBOM = '\uFEFFData;Posiłek';
    expect(removeBOM(withBOM)).toBe('Data;Posiłek');
  });

  it('returns unchanged string without BOM', () => {
    const noBOM = 'Data;Posiłek';
    expect(removeBOM(noBOM)).toBe('Data;Posiłek');
  });

  it('handles empty string', () => {
    expect(removeBOM('')).toBe('');
  });
});

describe('detectDelimiter', () => {
  it('detects semicolon delimiter (Fitatu format)', () => {
    const csvContent = 'Data;Posiłek;Nazwa;Kalorie\n27.01.2026;Śniadanie;Owsianka;450';
    expect(detectDelimiter(csvContent)).toBe(';');
  });

  it('detects comma delimiter', () => {
    const csvContent = 'Date,Meal,Name,Calories\n2026-01-27,breakfast,Oatmeal,450';
    expect(detectDelimiter(csvContent)).toBe(',');
  });

  it('prefers semicolon when significantly more than commas', () => {
    // 4 semicolons vs 1 comma in header - should detect semicolon
    const csvContent = 'Data;Posiłek;Nazwa;A,B;Kalorie\n27.01.2026;Śniadanie;Test;x;100';
    expect(detectDelimiter(csvContent)).toBe(';');
  });

  it('handles empty content', () => {
    expect(detectDelimiter('')).toBe(',');
  });
});

describe('parseFitatuCsv', () => {
  const validCsvPolish = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
27.01.2026;Śniadanie;Owsianka z bananem;450;15;65;12;8
27.01.2026;Obiad;Kurczak z ryżem;650;45;55;18;3`;

  it('parses valid Polish CSV', () => {
    const result = parseFitatuCsv(validCsvPolish);

    expect(result.parsed).toBe(2);
    expect(result.skipped).toBe(0);
    expect(result.errors).toHaveLength(0);
    expect(result.entries).toHaveLength(2);
  });

  it('parses meal entries correctly', () => {
    const result = parseFitatuCsv(validCsvPolish);
    const first = result.entries[0];

    expect(first.date).toBe('2026-01-27');
    expect(first.mealType).toBe('breakfast');
    expect(first.name).toBe('Owsianka z bananem');
    expect(first.calories).toBe(450);
    expect(first.protein_g).toBe(15);
    expect(first.carbs_g).toBe(65);
    expect(first.fat_g).toBe(12);
    expect(first.fiber_g).toBe(8);
  });

  it('handles CSV with BOM', () => {
    const withBOM = '\uFEFF' + validCsvPolish;
    const result = parseFitatuCsv(withBOM);

    expect(result.parsed).toBe(2);
    expect(result.errors).toHaveLength(0);
  });

  it('skips rows with missing date', () => {
    const csvMissingDate = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g)
;Śniadanie;Owsianka;450;15;65;12
27.01.2026;Obiad;Kurczak;650;45;55;18`;

    const result = parseFitatuCsv(csvMissingDate);

    expect(result.parsed).toBe(1);
    expect(result.skipped).toBe(1);
    expect(result.errors[0]).toContain('Missing date');
  });

  it('skips rows with missing food name', () => {
    const csvMissingName = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g)
27.01.2026;Śniadanie;;450;15;65;12`;

    const result = parseFitatuCsv(csvMissingName);

    expect(result.parsed).toBe(0);
    expect(result.skipped).toBe(1);
    expect(result.errors[0]).toContain('Missing food name');
  });

  it('handles optional fiber field', () => {
    const csvNoFiber = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g)
27.01.2026;Śniadanie;Jajka;200;14;2;15`;

    const result = parseFitatuCsv(csvNoFiber);

    expect(result.parsed).toBe(1);
    expect(result.entries[0].fiber_g).toBeUndefined();
  });

  it('calculates date range', () => {
    const multiDayCsv = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g)
25.01.2026;Śniadanie;Food 1;100;5;10;5
27.01.2026;Obiad;Food 2;200;10;20;10
26.01.2026;Kolacja;Food 3;150;7;15;7`;

    const result = parseFitatuCsv(multiDayCsv);

    expect(result.dateRange?.oldest).toBe('2026-01-25');
    expect(result.dateRange?.newest).toBe('2026-01-27');
  });

  it('returns null dateRange for empty result', () => {
    const emptyCsv = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g)`;

    const result = parseFitatuCsv(emptyCsv);

    expect(result.dateRange).toBeNull();
  });

  it('handles comma decimal numbers', () => {
    const csvCommaDecimals = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g)
27.01.2026;Śniadanie;Mleko;67,5;3,4;4,8;3,6`;

    const result = parseFitatuCsv(csvCommaDecimals);

    expect(result.entries[0].calories).toBe(67.5);
    expect(result.entries[0].protein_g).toBe(3.4);
  });

  it('throws error with skipInvalid=false', () => {
    const csvMissingDate = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g)
;Śniadanie;Owsianka;450;15;65;12`;

    expect(() => parseFitatuCsv(csvMissingDate, { skipInvalid: false })).toThrow('Missing date');
  });

  it('uses custom default meal type', () => {
    const csvUnknownMeal = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g)
27.01.2026;Brunch;Toast;200;8;30;5`;

    const result = parseFitatuCsv(csvUnknownMeal, { defaultMealType: 'breakfast' });

    expect(result.entries[0].mealType).toBe('breakfast');
  });

  it('handles English column names', () => {
    const englishCsv = `Date;Meal;Name;Calories;Protein (g);Carbs (g);Fat (g)
2026-01-27;Breakfast;Oatmeal;450;15;65;12`;

    const result = parseFitatuCsv(englishCsv);

    expect(result.parsed).toBe(1);
    expect(result.entries[0].date).toBe('2026-01-27');
    expect(result.entries[0].mealType).toBe('snack'); // 'Breakfast' not in Polish map
  });

  it.each(['', '   '])('leaves blank optional fiber absent (%s)', (fiber) => {
    const csv = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
27.01.2026;Obiad;Meal;100;0;0;0;${fiber}`;
    const result = parseFitatuCsv(csv);
    expect(result.parsed).toBe(1);
    expect(result.entries[0].fiber_g).toBeUndefined();
  });

  it('rejects invalid supplied fiber instead of inventing zero', () => {
    const csv = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)
27.01.2026;Obiad;Meal;100;0;0;0;BAD`;
    const result = parseFitatuCsv(csv);
    expect(result.entries).toEqual([]);
    expect(result.skipped).toBe(1);
    expect(result.errors).toEqual([
      'Row 2: Invalid numeric value: "BAD". Expected a nonnegative decimal',
    ]);
    expect(() => parseFitatuCsv(csv, { skipInvalid: false })).toThrow('Invalid numeric value:');
  });

  it('rejects a truncated row with missing required numeric cells', () => {
    const result = parseFitatuCsv(`Date;Meal;Food;kcal;Protein;Carbohydrates;Fat
2026-01-27;Obiad;Meal;100;0`);
    expect(result.parsed).toBe(0);
    expect(result.skipped).toBe(1);
    expect(result.errors).toEqual([
      'Row 2: Invalid numeric value: undefined. Expected a nonnegative decimal',
    ]);
  });

  it('accepts alternate numeric headers and zero values', () => {
    const result = parseFitatuCsv(`Date;Meal;Food;kcal;Protein;Carbohydrates;Fat;Fiber
2026-01-27;Obiad;Meal;0;0;0;0;0`);
    expect(result.entries).toEqual([
      {
        date: '2026-01-27',
        mealType: 'lunch',
        name: 'Meal',
        calories: 0,
        protein_g: 0,
        carbs_g: 0,
        fat_g: 0,
        fiber_g: 0,
      },
    ]);
  });

  it('throws for severely malformed CSV', () => {
    const malformedCsv = 'not;a;valid\ncsv"file';

    // csv-parse throws for malformed quotes
    expect(() => parseFitatuCsv(malformedCsv)).toThrow('Failed to parse CSV');
  });

  it('handles CSV with empty data rows gracefully', () => {
    const emptyRowsCsv = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g)
27.01.2026;Śniadanie;Valid;100;0;0;0

`;

    const result = parseFitatuCsv(emptyRowsCsv);
    expect(result.parsed).toBe(1);
  });
});

describe('groupByDate', () => {
  const entries: MealEntry[] = [
    {
      date: '2026-01-27',
      mealType: 'breakfast',
      name: 'A',
      calories: 100,
      protein_g: 5,
      carbs_g: 10,
      fat_g: 3,
    },
    {
      date: '2026-01-27',
      mealType: 'lunch',
      name: 'B',
      calories: 200,
      protein_g: 10,
      carbs_g: 20,
      fat_g: 6,
    },
    {
      date: '2026-01-28',
      mealType: 'breakfast',
      name: 'C',
      calories: 150,
      protein_g: 7,
      carbs_g: 15,
      fat_g: 4,
    },
  ];

  it('groups entries by date', () => {
    const grouped = groupByDate(entries);

    expect(grouped.size).toBe(2);
    expect(grouped.get('2026-01-27')?.length).toBe(2);
    expect(grouped.get('2026-01-28')?.length).toBe(1);
  });

  it('handles empty array', () => {
    const grouped = groupByDate([]);
    expect(grouped.size).toBe(0);
  });
});

describe('createDailyNutrition', () => {
  const meals: MealEntry[] = [
    {
      date: '2026-01-27',
      mealType: 'breakfast',
      name: 'A',
      calories: 400,
      protein_g: 15,
      carbs_g: 50,
      fat_g: 10,
      fiber_g: 5,
    },
    {
      date: '2026-01-27',
      mealType: 'lunch',
      name: 'B',
      calories: 600,
      protein_g: 35,
      carbs_g: 60,
      fat_g: 20,
      fiber_g: 8,
    },
  ];

  it('creates daily nutrition with totals', () => {
    const daily = createDailyNutrition('2026-01-27', meals);

    expect(daily.date).toBe('2026-01-27');
    expect(daily.meals).toHaveLength(2);
    expect(daily.mealCount).toBe(2);
    expect(daily.totals.calories).toBe(1000);
    expect(daily.totals.protein_g).toBe(50);
    expect(daily.totals.carbs_g).toBe(110);
    expect(daily.totals.fat_g).toBe(30);
    expect(daily.totals.fiber_g).toBe(13);
  });

  it('handles empty meals array', () => {
    const daily = createDailyNutrition('2026-01-27', []);

    expect(daily.mealCount).toBe(0);
    expect(daily.totals.calories).toBe(0);
  });
});

describe('createWeeklyNutrition', () => {
  const entries: MealEntry[] = [
    {
      date: '2026-01-20',
      mealType: 'breakfast',
      name: 'A',
      calories: 400,
      protein_g: 15,
      carbs_g: 50,
      fat_g: 10,
    },
    {
      date: '2026-01-20',
      mealType: 'lunch',
      name: 'B',
      calories: 600,
      protein_g: 35,
      carbs_g: 60,
      fat_g: 20,
    },
    {
      date: '2026-01-21',
      mealType: 'breakfast',
      name: 'C',
      calories: 450,
      protein_g: 18,
      carbs_g: 55,
      fat_g: 12,
    },
    {
      date: '2026-01-27',
      mealType: 'dinner',
      name: 'D',
      calories: 500,
      protein_g: 30,
      carbs_g: 40,
      fat_g: 15,
    }, // Outside week
  ];

  it('creates weekly nutrition with date range filter', () => {
    const weekly = createWeeklyNutrition(entries, '2026-01-20', '2026-01-26');

    expect(weekly.weekStart).toBe('2026-01-20');
    expect(weekly.weekEnd).toBe('2026-01-26');
    expect(weekly.days).toHaveLength(2); // Jan 20 and 21
    expect(weekly.totalMeals).toBe(3); // Excludes Jan 27
  });

  it('sorts days by date', () => {
    const unordered: MealEntry[] = [
      {
        date: '2026-01-22',
        mealType: 'lunch',
        name: 'B',
        calories: 200,
        protein_g: 10,
        carbs_g: 20,
        fat_g: 5,
      },
      {
        date: '2026-01-20',
        mealType: 'breakfast',
        name: 'A',
        calories: 100,
        protein_g: 5,
        carbs_g: 10,
        fat_g: 3,
      },
    ];

    const weekly = createWeeklyNutrition(unordered, '2026-01-20', '2026-01-26');

    expect(weekly.days[0].date).toBe('2026-01-20');
    expect(weekly.days[1].date).toBe('2026-01-22');
  });

  it('calculates weekly averages', () => {
    const weekly = createWeeklyNutrition(entries, '2026-01-20', '2026-01-26');

    // Day 1: 1000 cal, Day 2: 450 cal → avg 725
    expect(weekly.averages.calories).toBe(725);
  });
});

describe('groupByWeek', () => {
  const entries: MealEntry[] = [
    {
      date: '2026-01-25', // Sunday (belongs to week starting 2026-01-19)
      mealType: 'dinner',
      name: 'Sunday Salmon',
      calories: 480,
      protein_g: 35,
      carbs_g: 15,
      fat_g: 28,
    },
    {
      date: '2026-01-20', // Tuesday
      mealType: 'breakfast',
      name: 'Oatmeal',
      calories: 450,
      protein_g: 15,
      carbs_g: 65,
      fat_g: 12,
    },
    {
      date: '2026-02-10', // Tuesday (belongs to week starting 2026-02-09)
      mealType: 'lunch',
      name: 'Chicken and Rice',
      calories: 650,
      protein_g: 45,
      carbs_g: 55,
      fat_g: 18,
    },
    {
      date: '2026-02-09', // Monday (start of week 2026-02-09)
      mealType: 'breakfast',
      name: 'Eggs and Toast',
      calories: 350,
      protein_g: 20,
      carbs_g: 30,
      fat_g: 15,
    },
  ];

  it('groups unsorted entries by Monday-based calendar week across Sunday/Monday boundaries', () => {
    const grouped = groupByWeek(entries);

    expect(grouped.size).toBe(2);
    expect(grouped.has('2026-01-19')).toBe(true);
    expect(grouped.has('2026-02-09')).toBe(true);

    const week1 = grouped.get('2026-01-19')!;
    expect(week1.weekStart).toBe('2026-01-19');
    expect(week1.weekEnd).toBe('2026-01-25');
    expect(week1.entries).toHaveLength(2);
    expect(week1.entries.map((e) => e.name)).toEqual(['Sunday Salmon', 'Oatmeal']);

    const week2 = grouped.get('2026-02-09')!;
    expect(week2.weekStart).toBe('2026-02-09');
    expect(week2.weekEnd).toBe('2026-02-15');
    expect(week2.entries).toHaveLength(2);
    expect(week2.entries.map((e) => e.name)).toEqual(['Chicken and Rice', 'Eggs and Toast']);
  });

  it('assigns Sunday to preceding week and Monday to new week', () => {
    const boundaryEntries: MealEntry[] = [
      {
        date: '2026-01-25', // Sunday
        mealType: 'dinner',
        name: 'Sunday Meal',
        calories: 500,
        protein_g: 30,
        carbs_g: 40,
        fat_g: 20,
      },
      {
        date: '2026-01-26', // Monday
        mealType: 'breakfast',
        name: 'Monday Meal',
        calories: 400,
        protein_g: 20,
        carbs_g: 50,
        fat_g: 10,
      },
    ];

    const grouped = groupByWeek(boundaryEntries);

    expect(grouped.size).toBe(2);
    expect(grouped.get('2026-01-19')?.entries[0].name).toBe('Sunday Meal');
    expect(grouped.get('2026-01-26')?.entries[0].name).toBe('Monday Meal');
  });

  it('returns empty map for empty entry array', () => {
    const grouped = groupByWeek([]);
    expect(grouped.size).toBe(0);
  });
});

describe('parseFitatuToWeekly', () => {
  const csvContent = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g)
20.01.2026;Śniadanie;Owsianka;400;15;60;10
20.01.2026;Obiad;Kurczak;600;40;50;15
21.01.2026;Śniadanie;Jajka;300;20;5;22`;

  it('parses CSV and returns weekly nutrition', () => {
    const weekly = parseFitatuToWeekly(csvContent, '2026-01-20', '2026-01-26');

    expect(weekly.weekStart).toBe('2026-01-20');
    expect(weekly.weekEnd).toBe('2026-01-26');
    expect(weekly.days).toHaveLength(2);
    expect(weekly.totalMeals).toBe(3);
  });

  it('passes options to parser', () => {
    const csvWithUnknownMeal = `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g)
20.01.2026;Brunch;Toast;200;8;30;5`;

    const weekly = parseFitatuToWeekly(csvWithUnknownMeal, '2026-01-20', '2026-01-26', {
      defaultMealType: 'lunch',
    });

    expect(weekly.days[0].meals[0].mealType).toBe('lunch');
  });
});

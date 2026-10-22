/**
 * Facade tests for daily nutrition analysis (NI-01).
 *
 * Every expected number below is a literal worked out by hand from the synthetic
 * fixtures in tests/fixtures/nutrition/analysis (see its README).
 */

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { AnalysisError, analyzeDay } from '../../../src/analysis/index.js';

const fixtureData = resolve('tests/fixtures/nutrition/analysis/data');

const originalTz = process.env.TZ;

beforeAll(() => {
  process.env.TZ = 'Europe/Warsaw';
});

afterAll(() => {
  if (originalTz === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = originalTz;
  }
});

describe('analyzeDay', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'analyze-day-'));
    cpSync(fixtureData, join(root, 'data'), { recursive: true });
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  const logPath = (monday: string) => join(root, 'data/nutrition/logs', `${monday}_nutrition.json`);
  const planPath = (monday: string) => join(root, 'data/nutrition/plans', `week-${monday}.json`);

  async function rejection(promise: Promise<unknown>): Promise<AnalysisError> {
    try {
      await promise;
    } catch (error) {
      expect(error).toBeInstanceOf(AnalysisError);
      return error as AnalysisError;
    }
    throw new Error('expected analyzeDay to reject');
  }

  describe('S1: logged day with a target', () => {
    it('sums the meals and compares each nutrient with the plan target', async () => {
      const result = await analyzeDay('2026-01-20', { root });

      expect(result).toMatchObject({
        kind: 'logged',
        date: '2026-01-20',
        weekStart: '2026-01-19',
        source: 'fitatu-csv',
        mealCount: 3,
        intake: { calories: 2000, protein_g: 120, carbs_g: 220, fat_g: 65 },
        fiber: { kind: 'recorded', grams: 14 },
        warnings: [],
      });
      if (result.kind !== 'logged' || result.target.kind !== 'target_set') {
        throw new Error('expected a logged day with a target');
      }
      expect(result.target.dayType).toBe('training');
      const { calories, protein_g, carbs_g, fat_g } = result.target.comparisons;
      expect(calories).toMatchObject({
        nutrient: 'calories',
        actual: 2000,
        target: 2100,
        delta: -100,
        tolerancePct: 10,
        status: 'on_target',
      });
      expect(calories.deltaPct).toBeCloseTo(-4.761904761904762, 10);
      expect(protein_g).toMatchObject({ actual: 120, target: 150, delta: -30, status: 'under' });
      expect(protein_g.deltaPct).toBeCloseTo(-20, 10);
      // +20 g on a 200 g target sits exactly on the 10% boundary.
      expect(carbs_g).toMatchObject({ actual: 220, target: 200, delta: 20, status: 'on_target' });
      expect(carbs_g.deltaPct).toBeCloseTo(10, 10);
      expect(fat_g).toMatchObject({ actual: 65, target: 55, delta: 10, status: 'over' });
      expect(fat_g.deltaPct).toBeCloseTo(18.181818181818183, 10);

      // 4P = 480, 4C = 880, 9F = 585; macro energy 1945.
      expect(result.macroEnergyShare.protein).toBeCloseTo(24.678663239074552, 10);
      expect(result.macroEnergyShare.carbs).toBeCloseTo(45.24421593830334, 10);
      expect(result.macroEnergyShare.fat).toBeCloseTo(30.077120822622106, 10);
    });

    it('ignores unknown plan keys and the informational day name', async () => {
      const plan = {
        week_start_date: '2026-01-19',
        extra: { anything: true },
        daily_plans: [
          {
            date: '2026-01-20',
            day: 'Wednesday',
            nutrition: { target_kcal: 2000, protein_g: 120, carbs_g: 220, fat_g: 65, note: 'x' },
          },
        ],
      };
      writeFileSync(planPath('2026-01-19'), JSON.stringify(plan));

      const result = await analyzeDay('2026-01-20', { root });

      if (result.kind !== 'logged' || result.target.kind !== 'target_set') {
        throw new Error('expected a logged day with a target');
      }
      expect(result.target.dayType).toBeUndefined();
      expect(result.target.comparisons.calories.status).toBe('on_target');
      expect(result.target.comparisons.calories.delta).toBe(0);
    });
  });

  describe('S3: no target set', () => {
    it('reports no_plan_entry when the plan has no entry for the date', async () => {
      const result = await analyzeDay('2026-01-21', { root });

      expect(result).toMatchObject({
        kind: 'logged',
        weekStart: '2026-01-19',
        intake: { calories: 1500, protein_g: 90, carbs_g: 150, fat_g: 50 },
        target: { kind: 'no_target', reason: 'no_plan_entry' },
      });
    });

    it('reports no_plan_file when the week has no plan file', async () => {
      const result = await analyzeDay('2026-02-03', { root });

      expect(result).toEqual({
        kind: 'logged',
        date: '2026-02-03',
        weekStart: '2026-02-02',
        source: 'fitatu-csv',
        mealCount: 1,
        intake: { calories: 450, protein_g: 25, carbs_g: 50, fat_g: 15 },
        // 4P = 100, 4C = 200, 9F = 135; macro energy 435.
        macroEnergyShare: {
          protein: expect.closeTo(22.988505747126435, 10) as number,
          carbs: expect.closeTo(45.97701149425287, 10) as number,
          fat: expect.closeTo(31.03448275862069, 10) as number,
        },
        fiber: { kind: 'not_recorded' },
        target: { kind: 'no_target', reason: 'no_plan_file' },
        warnings: [],
      });
    });
  });

  describe('S4 and S11b(d): not logged', () => {
    it('reports no_week_file when the week has no nutrition log', async () => {
      expect(await analyzeDay('2026-01-27', { root })).toEqual({
        kind: 'not_logged',
        reason: 'no_week_file',
        date: '2026-01-27',
        weekStart: '2026-01-26',
        warnings: [],
      });
    });

    it('reports no_rows when the week file has no entry for the date', async () => {
      expect(await analyzeDay('2026-01-24', { root })).toEqual({
        kind: 'not_logged',
        reason: 'no_rows',
        date: '2026-01-24',
        weekStart: '2026-01-19',
        warnings: [],
      });
    });

    it('treats a day entry with an empty meals array as no_rows, never zero', async () => {
      expect(await analyzeDay('2026-01-23', { root })).toEqual({
        kind: 'not_logged',
        reason: 'no_rows',
        date: '2026-01-23',
        weekStart: '2026-01-19',
        warnings: [],
      });
    });
  });

  describe('S6: invalid dates', () => {
    it.each(['2026-02-30', 'foo', '2026-01-20T10:00Z', '2026-1-20', ''])(
      'rejects %j as invalid_input before reading any file',
      async (date) => {
        const missingRoot = join(root, 'does-not-exist');

        const error = await rejection(analyzeDay(date, { root: missingRoot }));

        expect(error.code).toBe('invalid_input');
        expect(error.fileType).toBeUndefined();
      }
    );
  });

  describe('S7, S8, S9, S10 and S11b(c): fiber and stored values', () => {
    it('uses the meal sum, recomputes the meal count and warns on the mismatches (S9, S11b(c), S7)', async () => {
      const result = await analyzeDay('2026-01-21', { root });

      expect(result).toMatchObject({
        kind: 'logged',
        mealCount: 3,
        intake: { calories: 1500 },
        fiber: { kind: 'not_recorded' },
      });
      expect(result.warnings).toEqual([
        { code: 'stored_count_mismatch', date: '2026-01-21', stored: 2, recomputed: 3 },
        {
          code: 'stored_totals_mismatch',
          date: '2026-01-21',
          field: 'calories',
          stored: 1505,
          recomputed: 1500,
        },
      ]);
    });

    it('does not warn at exactly 1 kcal or 0.5 g and sums partial fiber (S10, S8)', async () => {
      const result = await analyzeDay('2026-01-22', { root });

      expect(result).toMatchObject({
        kind: 'logged',
        mealCount: 2,
        intake: { calories: 1000, protein_g: 60.5, carbs_g: 110, fat_g: 35 },
        fiber: { kind: 'recorded', grams: 6 },
        warnings: [],
        target: {
          kind: 'target_set',
          comparisons: {
            calories: { delta: -100, status: 'on_target' },
            protein_g: { delta: -5.5, status: 'on_target' },
            carbs_g: { delta: 10, status: 'on_target' },
            fat_g: { delta: 0, status: 'on_target' },
          },
        },
      });
    });
  });

  describe('S11 and S11b(a)(b): broken nutrition logs', () => {
    const brokenLogs: Array<[string, (log: Record<string, unknown>) => unknown, string]> = [
      [
        'a meal failing the schema',
        (log) => setMeal(log, 0, 1, { calories: -5 }),
        'days[0].meals[1].calories',
      ],
      [
        'a weekEnd that is not weekStart + 6',
        (log) => ({ ...log, weekEnd: '2026-01-26' }),
        'weekEnd',
      ],
      [
        'a meal dated differently from its day',
        (log) => setMeal(log, 1, 2, { date: '2026-01-22' }),
        'days[1].meals[2].date',
      ],
      [
        'a weekStart that differs from the file name',
        (log) => ({ ...log, weekStart: '2026-01-12', weekEnd: '2026-01-18' }),
        'weekStart',
      ],
      ['a day outside the week', (log) => setDay(log, 3, '2026-01-26'), 'days[3].date'],
      ['a repeated day', (log) => setDay(log, 3, '2026-01-20'), 'days[3].date'],
      ['an impossible calendar date', (log) => setDay(log, 3, '2026-01-32'), 'days[3].date'],
    ];

    it.each(brokenLogs)(
      'rejects %s with invalid_file naming the field',
      async (_label, mutate, field) => {
        const original = JSON.parse(readText(logPath('2026-01-19'))) as Record<string, unknown>;
        writeFileSync(logPath('2026-01-19'), JSON.stringify(mutate(original)));

        const error = await rejection(analyzeDay('2026-01-20', { root }));

        expect(error.code).toBe('invalid_file');
        expect(error.fileType).toBe('nutrition_log');
        expect(error.path).toBe(logPath('2026-01-19'));
        expect(error.message).toContain(logPath('2026-01-19'));
        expect(error.message).toContain(field);
      }
    );

    it.each([
      ['"calories": 700,', '"calories": 1e400,', 'days[0].meals[1].calories'],
      ['"calories": 1505,', '"calories": 1e400,', 'days[1].totals.calories'],
    ])(
      'rejects a value that overflows to Infinity (%s -> %s) with invalid_file',
      async (from, to, field) => {
        const raw = readText(logPath('2026-01-19'));
        expect(raw).toContain(from);
        writeFileSync(logPath('2026-01-19'), raw.replace(from, to));

        const error = await rejection(analyzeDay('2026-01-20', { root }));

        expect(error).toMatchObject({ code: 'invalid_file', fileType: 'nutrition_log' });
        expect(error.message).toContain(`${field}: must be a finite number`);
      }
    );

    it('rejects a day whose finite meal values sum beyond the number range', async () => {
      const raw = readText(logPath('2026-01-19'));
      writeFileSync(
        logPath('2026-01-19'),
        raw
          .replace('"calories": 500,', '"calories": 1e308,')
          .replace('"calories": 700,', '"calories": 1e308,')
      );

      const error = await rejection(analyzeDay('2026-01-20', { root }));

      expect(error).toMatchObject({ code: 'invalid_file', fileType: 'nutrition_log' });
      expect(error.message).toContain('days[0].meals (sum of calories): must be a finite number');
    });

    it('rejects an unreadable log (a directory in its place) with invalid_file', async () => {
      rmSync(logPath('2026-01-19'));
      mkdirSync(logPath('2026-01-19'));

      const error = await rejection(analyzeDay('2026-01-20', { root }));

      expect(error).toMatchObject({
        code: 'invalid_file',
        fileType: 'nutrition_log',
        path: logPath('2026-01-19'),
      });
      expect(error.message).toContain('cannot be read');
    });

    it('rejects invalid JSON with invalid_file', async () => {
      writeFileSync(logPath('2026-01-19'), '{"weekStart": "2026-01-19", ');

      const error = await rejection(analyzeDay('2026-01-24', { root }));

      expect(error).toMatchObject({
        code: 'invalid_file',
        fileType: 'nutrition_log',
        path: logPath('2026-01-19'),
      });
    });
  });

  describe('S12: broken nutrition plans', () => {
    const brokenPlans: Array<[string, unknown, string]> = [
      [
        'two entries for the same date',
        plan([entry('2026-01-20'), entry('2026-01-22'), entry('2026-01-20')]),
        'daily_plans[2].date',
      ],
      [
        'an entry without nutrition',
        plan([entry('2026-01-20'), { date: '2026-01-22' }]),
        'daily_plans[1].nutrition',
      ],
      ['an entry outside the week', plan([entry('2026-01-26')]), 'daily_plans[0].date'],
      [
        'a week_start_date that differs from the file name',
        { ...plan([]), week_start_date: '2026-01-20' },
        'week_start_date',
      ],
      [
        'a zero calorie target',
        plan([
          { date: '2026-01-20', nutrition: { target_kcal: 0, protein_g: 1, carbs_g: 1, fat_g: 1 } },
        ]),
        'daily_plans[0].nutrition.target_kcal',
      ],
      [
        'a negative macro target',
        plan([
          {
            date: '2026-01-20',
            nutrition: { target_kcal: 2000, protein_g: -1, carbs_g: 1, fat_g: 1 },
          },
        ]),
        'daily_plans[0].nutrition.protein_g',
      ],
    ];

    it.each(brokenPlans)(
      'rejects %s with invalid_file naming the field',
      async (_label, content, field) => {
        writeFileSync(planPath('2026-01-19'), JSON.stringify(content));

        const error = await rejection(analyzeDay('2026-01-20', { root }));

        expect(error.code).toBe('invalid_file');
        expect(error.fileType).toBe('nutrition_plan');
        expect(error.path).toBe(planPath('2026-01-19'));
        expect(error.message).toContain(planPath('2026-01-19'));
        expect(error.message).toContain(field);
      }
    );

    it('rejects a target that overflows to Infinity in the raw JSON', async () => {
      const raw = readText(planPath('2026-01-19'));
      expect(raw).toContain('"target_kcal": 2100,');
      writeFileSync(
        planPath('2026-01-19'),
        raw.replace('"target_kcal": 2100,', '"target_kcal": 1e400,')
      );

      const error = await rejection(analyzeDay('2026-01-20', { root }));

      expect(error).toMatchObject({ code: 'invalid_file', fileType: 'nutrition_plan' });
      expect(error.message).toContain('daily_plans[0].nutrition.target_kcal');
    });

    it('rejects malformed JSON with invalid_file', async () => {
      writeFileSync(planPath('2026-01-19'), 'not json');

      const error = await rejection(analyzeDay('2026-01-20', { root }));

      expect(error).toMatchObject({
        code: 'invalid_file',
        fileType: 'nutrition_plan',
        path: planPath('2026-01-19'),
      });
    });
  });

  describe('S24: finding the week file at calendar boundaries (TZ=Europe/Warsaw)', () => {
    it('finds the 2025-12-29 week file for 2026-01-01 across the year boundary', async () => {
      expect(await analyzeDay('2026-01-01', { root })).toMatchObject({
        kind: 'logged',
        weekStart: '2025-12-29',
        intake: { calories: 900, protein_g: 45, carbs_g: 100, fat_g: 30 },
      });
    });

    it('selects the 2025-12-29 week for its Monday and its Sunday', async () => {
      expect(await analyzeDay('2025-12-29', { root })).toMatchObject({
        kind: 'not_logged',
        reason: 'no_rows',
        weekStart: '2025-12-29',
      });
      expect(await analyzeDay('2026-01-04', { root })).toMatchObject({
        kind: 'not_logged',
        reason: 'no_rows',
        weekStart: '2025-12-29',
      });
    });

    it('finds the 2026-03-23 week file for the clock-change Sunday 2026-03-29', async () => {
      expect(await analyzeDay('2026-03-29', { root })).toMatchObject({
        kind: 'logged',
        weekStart: '2026-03-23',
        intake: { calories: 750 },
      });
    });

    it('moves to the next week on Monday 2026-03-30', async () => {
      expect(await analyzeDay('2026-03-30', { root })).toEqual({
        kind: 'not_logged',
        reason: 'no_week_file',
        date: '2026-03-30',
        weekStart: '2026-03-30',
        warnings: [],
      });
    });
  });
});

function readText(path: string): string {
  return readFileSync(path, 'utf8');
}

type JsonDay = { date: string; meals: Array<Record<string, unknown>> };

function setMeal(
  log: Record<string, unknown>,
  dayIndex: number,
  mealIndex: number,
  patch: Record<string, unknown>
): unknown {
  const days = structuredClone(log['days']) as JsonDay[];
  days[dayIndex].meals[mealIndex] = { ...days[dayIndex].meals[mealIndex], ...patch };
  return { ...log, days };
}

function setDay(log: Record<string, unknown>, dayIndex: number, date: string): unknown {
  const days = structuredClone(log['days']) as JsonDay[];
  days[dayIndex] = {
    ...days[dayIndex],
    date,
    meals: days[dayIndex].meals.map((m) => ({ ...m, date })),
  };
  return { ...log, days };
}

function entry(date: string) {
  return { date, nutrition: { target_kcal: 2000, protein_g: 120, carbs_g: 250, fat_g: 60 } };
}

function plan(dailyPlans: unknown[]) {
  return { week_start_date: '2026-01-19', daily_plans: dailyPlans };
}

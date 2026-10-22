/**
 * Pure builder tests for numeric edges only (NI-02): partial-week averages, status
 * counts, population SD, pooled macro energy share, best/worst ties and the previous
 * week. Expected values are hand-computed literals.
 */

import { describe, expect, it } from 'vitest';
import { buildWeek } from '../../../src/analysis/build-week.js';
import type {
  DayAnalysis,
  Nutrient,
  NutrientComparison,
  Warning,
} from '../../../src/analysis/types.js';

const WEEK = '2026-02-09';
const PREVIOUS = '2026-02-02';
const DATES = [
  '2026-02-09',
  '2026-02-10',
  '2026-02-11',
  '2026-02-12',
  '2026-02-13',
  '2026-02-14',
  '2026-02-15',
];
const PREVIOUS_DATES = [
  '2026-02-02',
  '2026-02-03',
  '2026-02-04',
  '2026-02-05',
  '2026-02-06',
  '2026-02-07',
  '2026-02-08',
];

type Status = NutrientComparison['status'];
type Four = [number, number, number, number];
type Reason = 'no_week_file' | 'no_rows';

interface LoggedOptions {
  /** Per-nutrient [delta from target, status]; omitted means no target set. */
  target?: [[number, Status], [number, Status], [number, Status], [number, Status]];
  fiber?: number;
  warnings?: Warning[];
}

const NUTRIENT_ORDER: Nutrient[] = ['calories', 'protein_g', 'carbs_g', 'fat_g'];

function logged(
  date: string,
  [calories, protein_g, carbs_g, fat_g]: Four,
  options: LoggedOptions = {}
): DayAnalysis {
  const intake = { calories, protein_g, carbs_g, fat_g };
  const comparisons = {} as Record<Nutrient, NutrientComparison>;
  options.target?.forEach(([delta, status], index) => {
    const nutrient = NUTRIENT_ORDER[index];
    comparisons[nutrient] = {
      nutrient,
      actual: intake[nutrient],
      target: intake[nutrient] - delta,
      delta,
      deltaPct: null,
      tolerancePct: 10,
      status,
    };
  });
  return {
    kind: 'logged',
    date,
    weekStart: WEEK,
    warnings: options.warnings ?? [],
    source: 'fitatu-csv',
    mealCount: 1,
    intake,
    macroEnergyShare: { protein: 0, carbs: 0, fat: 0 },
    fiber:
      options.fiber === undefined
        ? { kind: 'not_recorded' }
        : { kind: 'recorded', grams: options.fiber },
    target: options.target
      ? { kind: 'target_set', comparisons }
      : { kind: 'no_target', reason: 'no_plan_file' },
  };
}

function notLogged(date: string, reason: Reason): DayAnalysis {
  return { kind: 'not_logged', reason, date, weekStart: WEEK, warnings: [] };
}

/** Seven days Monday to Sunday: `logs` take their own dates, the rest are not logged. */
function week(logs: DayAnalysis[], dates: string[], reason: Reason): DayAnalysis[] {
  return dates.map((date) => logs.find((entry) => entry.date === date) ?? notLogged(date, reason));
}

const ON: [number, Status] = [0, 'on_target'];

function build(logs: DayAnalysis[], previousLogs: DayAnalysis[] = []) {
  return buildWeek(WEEK, week(logs, DATES, 'no_rows'), {
    weekStart: PREVIOUS,
    days: week(previousLogs, PREVIOUS_DATES, previousLogs.length > 0 ? 'no_rows' : 'no_week_file'),
  });
}

function analysed(logs: DayAnalysis[], previousLogs: DayAnalysis[] = []) {
  const result = build(logs, previousLogs);
  if (result.kind !== 'analysed') {
    throw new Error('expected an analysed week');
  }
  return result;
}

describe('buildWeek', () => {
  describe('S14: partial week of five logged days, four with targets', () => {
    const days = [
      logged('2026-02-09', [2000, 150, 200, 60], { fiber: 8, target: [ON, ON, ON, ON] }),
      logged('2026-02-10', [1500, 100, 150, 50], {
        target: [
          [-500, 'under'],
          [-50, 'under'],
          [-50, 'under'],
          [-10, 'under'],
        ],
      }),
      logged('2026-02-11', [2400, 150, 300, 80], {
        fiber: 12,
        target: [
          [400, 'over'],
          [0, 'on_target'],
          [100, 'over'],
          [20, 'over'],
        ],
      }),
      logged('2026-02-13', [2100, 120, 250, 70], {
        target: [
          [100, 'on_target'],
          [-30, 'under'],
          [50, 'over'],
          [10, 'over'],
        ],
        warnings: [
          {
            code: 'stored_totals_mismatch',
            date: '2026-02-13',
            field: 'calories',
            stored: 2110,
            recomputed: 2100,
          },
        ],
      }),
      logged('2026-02-15', [1800, 90, 200, 60], { fiber: 5 }),
    ];
    const result = analysed(days);

    it('has exactly seven ordered dates, five of them logged', () => {
      expect(result.days.map((day) => day.date)).toEqual(DATES);
      expect(result.loggedDays).toBe(5);
      expect(result.weekEnd).toBe('2026-02-15');
    });

    it('averages over the five logged days', () => {
      // (2000+1500+2400+2100+1800)/5, (150+100+150+120+90)/5, (200+150+300+250+200)/5, (60+50+80+70+60)/5
      expect(result.averages).toEqual({
        calories: 1960,
        protein_g: 122,
        carbs_g: 220,
        fat_g: 64,
      });
    });

    it('counts statuses over the four days with a target only', () => {
      expect(result.statusCounts).toEqual({
        calories: { compared: 4, under: 1, on_target: 2, over: 1 },
        protein_g: { compared: 4, under: 2, on_target: 2, over: 0 },
        carbs_g: { compared: 4, under: 1, on_target: 1, over: 2 },
        fat_g: { compared: 4, under: 1, on_target: 1, over: 2 },
      });
    });

    it('pools macro energy over the week instead of averaging daily shares', () => {
      // 4P = 2440, 4C = 4400, 9F = 2880, total 9720 → 25.1029 / 45.2675 / 29.6296 %
      expect(result.macroEnergyShare.protein).toBeCloseTo(25.10288, 4);
      expect(result.macroEnergyShare.carbs).toBeCloseTo(45.26749, 4);
      expect(result.macroEnergyShare.fat).toBeCloseTo(29.62963, 4);
    });

    it('counts the logged days on which fiber was recorded', () => {
      expect(result.fiberRecordedDays).toBe(3);
    });

    it('reports min, max and the population standard deviation of daily calories', () => {
      // mean 1960; squared deviations 1600+211600+193600+19600+25600 = 452000; /5 = 90400
      expect(result.calorieSpread.min).toBe(1500);
      expect(result.calorieSpread.max).toBe(2400);
      expect(result.calorieSpread.sd).toBeCloseTo(300.6659, 4);
    });

    it('picks best and worst by absolute calorie difference from the target', () => {
      // |0|, |-500|, |400|, |100| over the four compared days
      expect(result.extremes).toEqual({
        kind: 'available',
        best: '2026-02-09',
        worst: '2026-02-10',
      });
    });

    it('lists factual observations from the counts, then the stored-total mismatch', () => {
      expect(result.warnings).toHaveLength(1);
      expect(result.observations).toEqual([
        { code: 'nutrient_under', nutrient: 'calories', days: 1, compared: 4 },
        { code: 'nutrient_over', nutrient: 'calories', days: 1, compared: 4 },
        { code: 'nutrient_under', nutrient: 'protein_g', days: 2, compared: 4 },
        { code: 'nutrient_under', nutrient: 'carbs_g', days: 1, compared: 4 },
        { code: 'nutrient_over', nutrient: 'carbs_g', days: 2, compared: 4 },
        { code: 'nutrient_under', nutrient: 'fat_g', days: 1, compared: 4 },
        { code: 'nutrient_over', nutrient: 'fat_g', days: 2, compared: 4 },
        { code: 'days_not_logged', dates: ['2026-02-12', '2026-02-14'] },
        { code: 'stored_totals_mismatch', dates: ['2026-02-13'] },
      ]);
    });
  });

  describe('best and worst day', () => {
    it('gives ties to the earliest date', () => {
      const result = analysed([
        logged('2026-02-10', [2100, 0, 0, 0], { target: [[100, 'on_target'], ON, ON, ON] }),
        logged('2026-02-11', [1900, 0, 0, 0], { target: [[-100, 'on_target'], ON, ON, ON] }),
        logged('2026-02-13', [2500, 0, 0, 0], { target: [[500, 'over'], ON, ON, ON] }),
        logged('2026-02-14', [1500, 0, 0, 0], { target: [[-500, 'under'], ON, ON, ON] }),
      ]);

      expect(result.extremes).toEqual({
        kind: 'available',
        best: '2026-02-10',
        worst: '2026-02-13',
      });
    });

    it('is the same day for best and worst when only one day has a target', () => {
      const result = analysed([
        logged('2026-02-11', [2000, 0, 0, 0], { target: [[-300, 'under'], ON, ON, ON] }),
        logged('2026-02-12', [1000, 0, 0, 0]),
      ]);

      expect(result.extremes).toEqual({
        kind: 'available',
        best: '2026-02-11',
        worst: '2026-02-11',
      });
    });

    it('is no_targets when no logged day has a target', () => {
      const result = analysed([logged('2026-02-11', [2000, 0, 0, 0])]);

      expect(result.extremes).toEqual({ kind: 'no_targets' });
      expect(result.statusCounts.calories).toEqual({
        compared: 0,
        under: 0,
        on_target: 0,
        over: 0,
      });
      expect(result.observations).toEqual([
        {
          code: 'days_not_logged',
          dates: [
            '2026-02-09',
            '2026-02-10',
            '2026-02-12',
            '2026-02-13',
            '2026-02-14',
            '2026-02-15',
          ],
        },
      ]);
    });
  });

  describe('single logged day', () => {
    it('has equal min and max and a zero standard deviation', () => {
      const result = analysed([logged('2026-02-11', [1800, 90, 200, 60])]);

      expect(result.calorieSpread).toEqual({ min: 1800, max: 1800, sd: 0 });
      expect(result.loggedDays).toBe(1);
      expect(result.averages.calories).toBe(1800);
    });
  });

  describe('pooled macro energy share (A7)', () => {
    it('weights days by their macro energy', () => {
      // Day 1: 100 g protein = 400. Day 2: 100 g fat = 900. Pooled 400 : 900 of 1300.
      const result = analysed([
        logged('2026-02-09', [400, 100, 0, 0]),
        logged('2026-02-10', [900, 0, 0, 100]),
      ]);

      expect(result.macroEnergyShare.protein).toBeCloseTo(30.76923, 4);
      expect(result.macroEnergyShare.carbs).toBe(0);
      expect(result.macroEnergyShare.fat).toBeCloseTo(69.23077, 4);
    });

    it('is 0/0/0 when every logged day has zero macros', () => {
      const result = analysed([logged('2026-02-09', [100, 0, 0, 0])]);

      expect(result.macroEnergyShare).toEqual({ protein: 0, carbs: 0, fat: 0 });
    });
  });

  describe('fiber', () => {
    it('counts zero recorded days when no logged day recorded fiber', () => {
      expect(analysed([logged('2026-02-09', [100, 1, 1, 1])]).fiberRecordedDays).toBe(0);
    });
  });

  describe('S17: previous week with one logged day', () => {
    it('shows the previous averages, the deltas and the previous logged-day count', () => {
      const result = analysed(
        [logged('2026-02-09', [2000, 150, 200, 60]), logged('2026-02-10', [1000, 50, 100, 20])],
        [logged('2026-02-03', [450, 25, 50, 15])]
      );

      // this week averages 1500 / 100 / 150 / 40
      expect(result.previous).toEqual({
        kind: 'available',
        weekStart: PREVIOUS,
        loggedDays: 1,
        averages: { calories: 450, protein_g: 25, carbs_g: 50, fat_g: 15 },
        deltas: { calories: 1050, protein_g: 75, carbs_g: 100, fat_g: 25 },
      });
      expect(result.loggedDays).toBe(2);
    });

    it('uses negative deltas when this week is lower', () => {
      const result = analysed(
        [logged('2026-02-09', [1000, 50, 100, 20])],
        [logged('2026-02-03', [1500, 100, 150, 40])]
      );

      expect(result.previous).toMatchObject({
        kind: 'available',
        deltas: { calories: -500, protein_g: -50, carbs_g: -50, fat_g: -20 },
      });
    });
  });

  describe('S16: previous week unavailable', () => {
    it('is no_week_file when the previous log does not exist', () => {
      expect(analysed([logged('2026-02-09', [1, 1, 1, 1])]).previous).toEqual({
        kind: 'unavailable',
        weekStart: PREVIOUS,
        reason: 'no_week_file',
      });
    });

    it('is no_logged_days when the previous log has no rows', () => {
      const result = buildWeek(WEEK, week([logged('2026-02-09', [1, 1, 1, 1])], DATES, 'no_rows'), {
        weekStart: PREVIOUS,
        days: week([], PREVIOUS_DATES, 'no_rows'),
      });

      expect(result).toMatchObject({
        kind: 'analysed',
        previous: { kind: 'unavailable', weekStart: PREVIOUS, reason: 'no_logged_days' },
      });
    });
  });

  describe('S15: no logged days', () => {
    it('reports no_week_file with all seven dates not logged', () => {
      const result = buildWeek(WEEK, week([], DATES, 'no_week_file'), {
        weekStart: PREVIOUS,
        days: week([], PREVIOUS_DATES, 'no_week_file'),
      });

      expect(result).toMatchObject({
        kind: 'no_logged_days',
        reason: 'no_week_file',
        weekStart: WEEK,
        weekEnd: '2026-02-15',
      });
      expect(result.days).toHaveLength(7);
    });

    it('reports no_rows when the log exists without rows', () => {
      expect(build([])).toMatchObject({ kind: 'no_logged_days', reason: 'no_rows' });
    });
  });

  describe('large finite inputs (R1-1)', () => {
    it('keeps averages, pooled shares and SD finite when cross-day sums overflow', () => {
      const big: Four = [1e308, 1e308, 0, 0];
      const result = analysed(
        [logged('2026-02-09', big), logged('2026-02-10', big)],
        [logged('2026-02-02', big), logged('2026-02-03', big)]
      );

      expect(result.averages).toEqual({ calories: 1e308, protein_g: 1e308, carbs_g: 0, fat_g: 0 });
      expect(result.macroEnergyShare).toEqual({ protein: 100, carbs: 0, fat: 0 });
      expect(result.calorieSpread).toEqual({ min: 1e308, max: 1e308, sd: 0 });
      expect(result.previous).toMatchObject({
        kind: 'available',
        averages: { calories: 1e308, protein_g: 1e308, carbs_g: 0, fat_g: 0 },
        deltas: { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
      });
    });

    it('keeps the mean at the maximum for three, four and seven maximum days (R2-1)', () => {
      const max = Number.MAX_VALUE;
      for (const count of [3, 4, 7]) {
        const current = DATES.slice(0, count).map((date) => logged(date, [max, max, 0, 0]));
        const previous = PREVIOUS_DATES.slice(0, count).map((date) =>
          logged(date, [max, max, 0, 0])
        );
        const result = analysed(current, previous);

        expect(result.averages).toEqual({ calories: max, protein_g: max, carbs_g: 0, fat_g: 0 });
        expect(result.macroEnergyShare).toEqual({ protein: 100, carbs: 0, fat: 0 });
        expect(result.calorieSpread).toEqual({ min: max, max, sd: 0 });
        expect(result.previous).toMatchObject({
          kind: 'available',
          loggedDays: count,
          averages: { calories: max, protein_g: max, carbs_g: 0, fat_g: 0 },
          deltas: { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
        });
      }
    });

    it('gives a zero SD for seven identical large values whose sum rounds (R2-1)', () => {
      const same = DATES.map((date) => logged(date, [1e300, 1, 1, 1]));
      const result = analysed(same, []);

      expect(result.averages.calories).toBe(1e300);
      expect(result.calorieSpread.sd).toBe(0);
    });

    it('keeps the mean and SD finite for unequal values near the maximum (R2-1)', () => {
      const max = Number.MAX_VALUE;
      const result = analysed(
        [
          logged('2026-02-09', [max, 0, 0, 0]),
          logged('2026-02-10', [max, 0, 0, 0]),
          logged('2026-02-11', [max / 2, 0, 0, 0]),
        ],
        [
          logged('2026-02-02', [max, 0, 0, 0]),
          logged('2026-02-03', [max, 0, 0, 0]),
          logged('2026-02-04', [max / 2, 0, 0, 0]),
        ]
      );

      // Hand-worked: mean = (2.5 / 3) * max; deviations (1/6, 1/6, -1/3) * max; SD = max * sqrt(6/108).
      expect(result.averages.calories / (max * (5 / 6))).toBeCloseTo(1, 12);
      expect(result.calorieSpread.sd / (max * Math.sqrt(1 / 18))).toBeCloseTo(1, 12);
      expect(result.previous).toMatchObject({ kind: 'available' });
      if (result.previous.kind === 'available') {
        expect(result.previous.averages.calories / (max * (5 / 6))).toBeCloseTo(1, 12);
        expect(result.previous.deltas.calories).toBe(0);
      }
    });

    it('keeps a tiny positive protein total as a 100% pooled share (R2-2)', () => {
      const result = analysed(
        [logged('2026-02-09', [1, Number.MIN_VALUE, 0, 0]), logged('2026-02-10', [1, 0, 0, 0])],
        []
      );

      expect(result.macroEnergyShare).toEqual({ protein: 100, carbs: 0, fat: 0 });
    });

    it('weights tiny positive macros pooled across days by their energy factors (R2-2)', () => {
      const result = analysed(
        [
          logged('2026-02-09', [1, Number.MIN_VALUE, 0, Number.MIN_VALUE]),
          logged('2026-02-10', [1, 0, Number.MIN_VALUE, 0]),
        ],
        []
      );

      // Pooled grams (in units of the smallest positive value): P 1, C 1, F 1 -> energy 4 : 4 : 9.
      expect(result.macroEnergyShare.protein).toBeCloseTo(100 * (4 / 17), 12);
      expect(result.macroEnergyShare.carbs).toBeCloseTo(100 * (4 / 17), 12);
      expect(result.macroEnergyShare.fat).toBeCloseTo(100 * (9 / 17), 12);
    });

    it('computes the SD when only the squared deviations overflow', () => {
      const result = analysed(
        [logged('2026-02-09', [1e200, 1, 1, 1]), logged('2026-02-10', [2e200, 1, 1, 1])],
        [logged('2026-02-02', [1e200, 1, 1, 1]), logged('2026-02-03', [2e200, 1, 1, 1])]
      );

      expect(result.calorieSpread.sd / 5e199).toBeCloseTo(1, 12);
      expect(result.averages.calories / 1.5e200).toBeCloseTo(1, 12);
      expect(result.previous).toMatchObject({ kind: 'available' });
      if (result.previous.kind === 'available') {
        expect(result.previous.averages.calories / 1.5e200).toBeCloseTo(1, 12);
        expect(result.previous.deltas.calories).toBe(0);
      }
    });
  });
});

/**
 * Pure builder tests for numeric and alignment edges only (NI-03): coverage sums, unknown
 * versus zero, the mismatch rules (D16, G1) and the local date prefix. Expected values are
 * hand-computed literals; file reading and rendering have their own tests.
 */

import { describe, expect, it } from 'vitest';
import type { Activity } from '../../../src/analysis/activities.js';
import { buildTraining } from '../../../src/analysis/build-training.js';
import type { DayAnalysis, TrainingDay, WeekAnalysis } from '../../../src/analysis/types.js';
import type { NutritionPlanFile } from '../../../src/types/nutrition-types.js';

const WEEK = '2026-03-23';
const DATES = [
  '2026-03-23',
  '2026-03-24',
  '2026-03-25',
  '2026-03-26',
  '2026-03-27',
  '2026-03-28',
  '2026-03-29',
];

const days: DayAnalysis[] = DATES.map((date) => ({
  kind: 'not_logged',
  reason: 'no_week_file',
  date,
  weekStart: WEEK,
  warnings: [],
}));

const nutrition: WeekAnalysis = {
  kind: 'no_logged_days',
  reason: 'no_week_file',
  weekStart: WEEK,
  weekEnd: '2026-03-29',
  days,
  warnings: [],
};

const nutritionEntry = { target_kcal: 2000, protein_g: 150, carbs_g: 200, fat_g: 60 };

function plan(daily_plans: NutritionPlanFile['daily_plans']): NutritionPlanFile {
  return { week_start_date: WEEK, daily_plans };
}

let nextId = 0;
function activity(start: string, extra: Partial<Activity> = {}): Activity {
  nextId += 1;
  return { id: `a-${nextId}`, start_date_local: start, type: 'Run', ...extra };
}

function dayOf(result: ReturnType<typeof buildTraining>, date: string): TrainingDay {
  if (result.kind !== 'compared') throw new Error('expected a compared result');
  const found = result.days.find((entry) => entry.date === date);
  if (!found) throw new Error(`no day ${date}`);
  return found;
}

describe('buildTraining', () => {
  it('has no training data when there is no activities file', () => {
    const result = buildTraining(nutrition, null, null);

    expect(result).toEqual({ kind: 'no_training_data', weekStart: WEEK, nutrition });
  });

  it('compares seven days in order, each carrying its nutrition day', () => {
    const result = buildTraining(nutrition, null, []);

    if (result.kind !== 'compared') throw new Error('expected compared');
    expect(result.days.map((entry) => entry.date)).toEqual(DATES);
    expect(result.days.map((entry) => entry.intake)).toEqual(days);
  });

  describe('S21 case 2: recorded coverage', () => {
    it('sums known values and counts the activities that supplied one', () => {
      const result = buildTraining(nutrition, null, [
        activity('2026-03-24T07:00:00', { moving_time: 3600, icu_training_load: 50 }),
        activity('2026-03-24T18:00:00', { moving_time: null, icu_training_load: 70 }),
        activity('2026-03-24T20:00:00', { icu_training_load: null }),
      ]);

      expect(dayOf(result, '2026-03-24').recorded).toEqual({
        count: 3,
        movingTimeMin: { sum: 60, known: 1 },
        trainingLoad: { sum: 120, known: 2 },
      });
    });

    it('converts seconds to unrounded minutes', () => {
      const result = buildTraining(nutrition, null, [
        activity('2026-03-24T07:00:00', { moving_time: 100 }),
      ]);

      expect(dayOf(result, '2026-03-24').recorded.movingTimeMin).toEqual({
        sum: 100 / 60,
        known: 1,
      });
    });

    it('keeps a supplied zero as known and a missing value unknown', () => {
      const result = buildTraining(nutrition, null, [
        activity('2026-03-24T07:00:00', { moving_time: 0, icu_training_load: 0 }),
        activity('2026-03-24T09:00:00'),
      ]);

      expect(dayOf(result, '2026-03-24').recorded).toEqual({
        count: 2,
        movingTimeMin: { sum: 0, known: 1 },
        trainingLoad: { sum: 0, known: 1 },
      });
    });
  });

  it('S21 case 3: a day without activities in a valid file is a known zero', () => {
    const result = buildTraining(nutrition, null, [activity('2026-03-24T07:00:00')]);

    expect(dayOf(result, '2026-03-25').recorded).toEqual({
      count: 0,
      movingTimeMin: { sum: 0, known: 0 },
      trainingLoad: { sum: 0, known: 0 },
    });
  });

  it('S21 case 5: groups by the local date prefix without timezone conversion', () => {
    const result = buildTraining(nutrition, null, [
      activity('2026-03-29T23:30:00', { moving_time: 1800 }),
      activity('2026-03-29T00:00:00'),
    ]);

    expect(dayOf(result, '2026-03-29').recorded.count).toBe(2);
    expect(dayOf(result, '2026-03-28').recorded.count).toBe(0);
  });

  describe('planned training', () => {
    it('reports no plan file and no plan entry separately', () => {
      expect(dayOf(buildTraining(nutrition, null, []), '2026-03-23').planned).toEqual({
        kind: 'no_plan_entry',
        reason: 'no_plan_file',
      });
      expect(dayOf(buildTraining(nutrition, plan([]), []), '2026-03-23').planned).toEqual({
        kind: 'no_plan_entry',
        reason: 'no_plan_entry',
      });
    });

    it('takes sessions and duration from the entry and the day type from the nutrition target', () => {
      const result = buildTraining(
        nutrition,
        plan([
          {
            date: '2026-03-24',
            nutrition: { ...nutritionEntry, day_type: 'key day' },
            training: { sessions: [{}, {}], total_duration_min: 90 },
          },
        ]),
        []
      );

      expect(dayOf(result, '2026-03-24').planned).toEqual({
        kind: 'planned',
        sessions: 2,
        durationMin: 90,
        dayType: 'key day',
      });
    });

    it('O5: an absent total_duration_min is unknown, never 0', () => {
      const result = buildTraining(
        nutrition,
        plan([{ date: '2026-03-24', nutrition: nutritionEntry, training: { sessions: [{}] } }]),
        []
      );

      expect(dayOf(result, '2026-03-24').planned).toEqual({
        kind: 'planned',
        sessions: 1,
        durationMin: null,
      });
    });
  });

  describe('S21 case 1 and G1: mismatch', () => {
    const planned = plan([
      {
        date: '2026-03-23',
        nutrition: nutritionEntry,
        training: { sessions: [{}], total_duration_min: 60 },
      },
      { date: '2026-03-24', nutrition: nutritionEntry, training: { sessions: [{}] } },
      { date: '2026-03-26', nutrition: nutritionEntry, training: { sessions: [] } },
      { date: '2026-03-27', nutrition: nutritionEntry },
      { date: '2026-03-28', nutrition: nutritionEntry, training: { total_duration_min: 45 } },
    ]);
    const result = buildTraining(nutrition, planned, [
      activity('2026-03-24T07:00:00'),
      activity('2026-03-25T07:00:00'),
      activity('2026-03-26T07:00:00'),
      activity('2026-03-27T07:00:00'),
    ]);

    it.each([
      ['planned and recorded', '2026-03-24', 'none'],
      ['planned, not recorded', '2026-03-23', 'planned_not_recorded'],
      ['recorded on a day with no plan entry', '2026-03-25', 'recorded_not_planned'],
      ['recorded with an explicit empty sessions list', '2026-03-26', 'recorded_not_planned'],
      ['entry without a training block, with an activity', '2026-03-27', 'unknown'],
      ['entry with training but no sessions, without an activity', '2026-03-28', 'unknown'],
      ['no entry and no activity', '2026-03-29', 'none'],
    ])('%s', (_label, date, mismatch) => {
      expect(dayOf(result, date).mismatch).toBe(mismatch);
    });

    it('G1: sessions are unknown without a training block or without sessions', () => {
      expect(dayOf(result, '2026-03-27').planned).toEqual({
        kind: 'planned',
        sessions: null,
        durationMin: null,
      });
      expect(dayOf(result, '2026-03-28').planned).toEqual({
        kind: 'planned',
        sessions: null,
        durationMin: 45,
      });
      expect(dayOf(result, '2026-03-26').planned).toMatchObject({ sessions: 0 });
    });

    it('treats no plan file like a missing entry for activities', () => {
      const withoutPlan = buildTraining(nutrition, null, [activity('2026-03-25T07:00:00')]);

      expect(dayOf(withoutPlan, '2026-03-25').mismatch).toBe('recorded_not_planned');
      expect(dayOf(withoutPlan, '2026-03-26').mismatch).toBe('none');
    });

    it('never lets durations or loads change the mismatch', () => {
      const long = buildTraining(
        nutrition,
        plan([
          {
            date: '2026-03-24',
            nutrition: nutritionEntry,
            training: { sessions: [{}], total_duration_min: 10 },
          },
        ]),
        [activity('2026-03-24T07:00:00', { moving_time: 36000, icu_training_load: 900 })]
      );

      expect(dayOf(long, '2026-03-24').mismatch).toBe('none');
    });
  });
});

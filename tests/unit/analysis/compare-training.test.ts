/**
 * Facade tests for compareTraining (NI-03, S21 cases 1 to 8). Each test builds a temporary
 * data root; expected values are hand-worked literals for the Europe/Warsaw clock-change
 * week of Monday 2026-03-23.
 */

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import {
  AnalysisError,
  compareTraining,
  exitCodeFor,
  type TrainingComparison,
} from '../../../src/analysis/index.js';

const fixtureData = resolve('tests/fixtures/nutrition/weekly/data');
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

const WEEK = '2026-03-23';
const ACTIVITIES = `data/training/analysis/${WEEK}_activities.json`;
const MARKER = `data/training/analysis/${WEEK}_publication.json`;

function snapshot(directory: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    const path = join(entry.parentPath, entry.name);
    files[path.slice(directory.length)] = entry.isFile()
      ? createHash('sha256').update(readFileSync(path)).digest('hex')
      : '<dir>';
  }
  return files;
}

const sha256 = (content: string | Buffer): string =>
  createHash('sha256').update(content).digest('hex');

const run = (id: string | number, start: string, extra: Record<string, unknown> = {}) => ({
  id,
  start_date_local: start,
  type: 'Run',
  ...extra,
});

describe('compareTraining', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'compare-training-'));
    cpSync(fixtureData, join(root, 'data'), { recursive: true });
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  const put = (relative: string, content: string | object): void => {
    const target = join(root, relative);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, typeof content === 'string' ? content : JSON.stringify(content));
  };

  const putActivities = (activities: unknown[], extra: Record<string, unknown> = {}): void =>
    put(ACTIVITIES, {
      fetched_at: '2026-03-30T08:00:00.000Z',
      week_start: WEEK,
      count: activities.length,
      activities,
      ...extra,
    });

  const putPlan = (daily_plans: unknown[]): void =>
    put(`data/nutrition/plans/week-${WEEK}.json`, { week_start_date: WEEK, daily_plans });

  const entry = (date: string, training?: unknown) => ({
    date,
    nutrition: { target_kcal: 2000, protein_g: 150, carbs_g: 200, fat_g: 60 },
    ...(training === undefined ? {} : { training }),
  });

  async function compared(): Promise<Extract<TrainingComparison, { kind: 'compared' }>> {
    const result = await compareTraining(WEEK, { root });
    if (result.kind !== 'compared') throw new Error(`expected compared, got ${result.kind}`);
    return result;
  }

  async function rejection(promise: Promise<unknown>): Promise<AnalysisError> {
    try {
      await promise;
    } catch (error) {
      expect(error).toBeInstanceOf(AnalysisError);
      return error as AnalysisError;
    }
    throw new Error('expected compareTraining to reject');
  }

  const dayOf = (result: Extract<TrainingComparison, { kind: 'compared' }>, date: string) =>
    result.days.find((day) => day.date === date)!;

  describe('S21 case 1: presence', () => {
    it('flags unplanned and missed days from the plan and the activities', async () => {
      putPlan([
        entry('2026-03-23', { sessions: [{}], total_duration_min: 60 }),
        entry('2026-03-24', { sessions: [{}], total_duration_min: 45 }),
      ]);
      putActivities([run('a1', '2026-03-24T07:00:00'), run('a2', '2026-03-25T07:00:00')]);

      const result = await compared();

      expect(result.weekStart).toBe(WEEK);
      expect(result.nutrition.weekStart).toBe(WEEK);
      expect(result.days.map((day) => [day.date, day.mismatch])).toEqual([
        ['2026-03-23', 'planned_not_recorded'],
        ['2026-03-24', 'none'],
        ['2026-03-25', 'recorded_not_planned'],
        ['2026-03-26', 'none'],
        ['2026-03-27', 'none'],
        ['2026-03-28', 'none'],
        ['2026-03-29', 'none'],
      ]);
    });

    it('without a plan file every day has no plan entry and activities are unplanned', async () => {
      putActivities([run('a1', '2026-03-24T07:00:00')]);

      const result = await compared();

      expect(result.days.map((day) => day.planned)).toEqual(
        Array(7).fill({ kind: 'no_plan_entry', reason: 'no_plan_file' })
      );
      expect(dayOf(result, '2026-03-24').mismatch).toBe('recorded_not_planned');
      expect(dayOf(result, '2026-03-25').mismatch).toBe('none');
    });
  });

  it('S21 case 2: coverage over three activities', async () => {
    putActivities([
      run('a1', '2026-03-24T07:00:00', { moving_time: 3600, icu_training_load: 50 }),
      run('a2', '2026-03-24T09:00:00', { moving_time: null, icu_training_load: 70 }),
      run('a3', '2026-03-24T11:00:00'),
    ]);

    expect(dayOf(await compared(), '2026-03-24').recorded).toEqual({
      count: 3,
      movingTimeMin: { sum: 60, known: 1 },
      trainingLoad: { sum: 120, known: 2 },
    });
  });

  describe('S21 case 3: known zero versus no training data', () => {
    it('an empty activities array compares with a count of 0 on every day', async () => {
      putActivities([]);

      const result = await compared();

      expect(result.days.map((day) => day.recorded.count)).toEqual(Array(7).fill(0));
    });

    it('no file and no marker is no_training_data, with the nutrition analysis', async () => {
      const result = await compareTraining(WEEK, { root });

      expect(result.kind).toBe('no_training_data');
      expect(result.nutrition).toMatchObject({ kind: 'analysed', loggedDays: 1 });
    });
  });

  describe('S21 case 4: planned values', () => {
    it('absent total_duration_min is unknown; an entry without training has unknown sessions', async () => {
      putPlan([
        entry('2026-03-23', { sessions: [{}] }),
        entry('2026-03-24'),
        entry('2026-03-25', { total_duration_min: 30 }),
        entry('2026-03-26', { sessions: [] }),
      ]);
      putActivities([
        run('a1', '2026-03-24T07:00:00'),
        run('a2', '2026-03-26T07:00:00'),
        run('a3', '2026-03-25T07:00:00'),
      ]);

      const result = await compared();

      expect(dayOf(result, '2026-03-23').planned).toEqual({
        kind: 'planned',
        sessions: 1,
        durationMin: null,
      });
      expect(dayOf(result, '2026-03-24')).toMatchObject({
        planned: { kind: 'planned', sessions: null, durationMin: null },
        mismatch: 'unknown',
      });
      expect(dayOf(result, '2026-03-25')).toMatchObject({
        planned: { sessions: null, durationMin: 30 },
        mismatch: 'unknown',
      });
      expect(dayOf(result, '2026-03-26')).toMatchObject({
        planned: { sessions: 0 },
        mismatch: 'recorded_not_planned',
      });
    });
  });

  it('S21 case 5: counts 2026-03-29T23:30:00 on 2026-03-29 in the Warsaw clock-change week', async () => {
    putActivities([run('a1', '2026-03-29T23:30:00', { moving_time: 1800 })]);

    const result = await compared();

    expect(dayOf(result, '2026-03-29').recorded.count).toBe(1);
    expect(dayOf(result, '2026-03-29').recorded.movingTimeMin).toEqual({ sum: 30, known: 1 });
  });

  it('S21 case 6: accepts numeric and string ids and null or absent numbers', async () => {
    putActivities([
      run(123, '2026-03-24T07:00:00', { moving_time: null, icu_training_load: null, name: 'x' }),
      run('124', '2026-03-24T08:00:00'),
    ]);

    expect(dayOf(await compared(), '2026-03-24').recorded.count).toBe(2);
  });

  it('reads a legacy file without a publication marker and a complete marked publication', async () => {
    putActivities([run('a1', '2026-03-24T07:00:00')]);
    expect(dayOf(await compared(), '2026-03-24').recorded.count).toBe(1);

    put('data/health/wellness/2026-03-23_wellness.json', { wellness: [] });
    put('data/training/analysis/2026-03-23_events.json', { events: [] });
    put(MARKER, {
      state: 'complete',
      sha256: {
        wellness: sha256(readFileSync(join(root, 'data/health/wellness/2026-03-23_wellness.json'))),
        activities: sha256(readFileSync(join(root, ACTIVITIES))),
        events: sha256(readFileSync(join(root, 'data/training/analysis/2026-03-23_events.json'))),
      },
    });
    expect(dayOf(await compared(), '2026-03-24').recorded.count).toBe(1);
  });

  describe('S21 case 7: rejections', () => {
    const good = [run('a1', '2026-03-24T07:00:00')];

    it.each([
      ['malformed JSON', () => '{broken', 'not valid JSON'],
      [
        'a wrongly typed field',
        () => ({
          week_start: WEEK,
          activities: [run('a1', '2026-03-24T07:00:00', { moving_time: '60' })],
        }),
        'activities[0].moving_time',
      ],
      [
        'a missing field',
        () => ({ week_start: WEEK, activities: [{ id: 'a1', type: 'Run' }] }),
        'activities[0].start_date_local',
      ],
      ['no activities array', () => ({ week_start: WEEK }), 'activities'],
      [
        'an activity outside the week',
        () => ({ week_start: WEEK, activities: [run('a1', '2026-03-30T00:00:00')] }),
        'outside the week',
      ],
      [
        'a prefix that is not a real date',
        () => ({ week_start: WEEK, activities: [run('a1', '2026-02-30T07:00:00')] }),
        'real YYYY-MM-DD',
      ],
      ['a missing envelope week_start', () => ({ activities: good }), 'week_start'],
      [
        'a mismatched envelope week_start',
        () => ({ week_start: '2026-03-16', activities: good }),
        'week_start',
      ],
      [
        'duplicate ids',
        () => ({
          week_start: WEEK,
          activities: [run(123, '2026-03-24T07:00:00'), run('123', '2026-03-25T07:00:00')],
        }),
        'appears more than once',
      ],
    ])('%s is invalid_file for activities and writes nothing', async (_label, content, detail) => {
      put(ACTIVITIES, content());
      const before = snapshot(root);

      const error = await rejection(compareTraining(WEEK, { root }));

      expect(error).toMatchObject({ code: 'invalid_file', fileType: 'activities' });
      expect(error.message).toContain(`${WEEK}_activities.json`);
      expect(error.message).toContain(detail);
      expect(exitCodeFor(error)).toBe(1);
      expect(snapshot(root)).toEqual(before);
    });

    it('a pending marker is invalid_file for activities', async () => {
      putActivities(good);
      put(MARKER, { state: 'pending' });

      const error = await rejection(compareTraining(WEEK, { root }));

      expect(error).toMatchObject({ code: 'invalid_file', fileType: 'activities' });
      expect(error.message).toContain(`${WEEK}_activities.json`);
    });

    it('a hash mismatch is invalid_file for activities', async () => {
      putActivities(good);
      put('data/health/wellness/2026-03-23_wellness.json', { wellness: [] });
      put('data/training/analysis/2026-03-23_events.json', { events: [] });
      put(MARKER, { state: 'complete', sha256: { wellness: 'x', activities: 'y', events: 'z' } });

      const error = await rejection(compareTraining(WEEK, { root }));

      expect(error).toMatchObject({ code: 'invalid_file', fileType: 'activities' });
    });

    it('a marker without its activities file is invalid_file, not no_training_data', async () => {
      put(MARKER, { state: 'complete', sha256: {} });

      const error = await rejection(compareTraining(WEEK, { root }));

      expect(error).toMatchObject({ code: 'invalid_file', fileType: 'activities' });
    });
  });

  describe('S21 case 8: missing nutrition data', () => {
    it('compares a week with no logged days and keeps the activities', async () => {
      rmSync(join(root, 'data/nutrition/logs/2026-03-23_nutrition.json'));
      putActivities([run('a1', '2026-03-24T07:00:00')]);

      const result = await compared();

      expect(result.nutrition.kind).toBe('no_logged_days');
      expect(dayOf(result, '2026-03-24').recorded.count).toBe(1);
    });

    it('carries the day without a target next to the training', async () => {
      putActivities([run('a1', '2026-03-29T23:30:00')]);

      const day = dayOf(await compared(), '2026-03-29');

      expect(day.intake).toMatchObject({
        kind: 'logged',
        target: { kind: 'no_target', reason: 'no_plan_file' },
      });
    });
  });

  it('rejects an invalid week reference before any read', async () => {
    const error = await rejection(compareTraining('bogus', { root }));

    expect(error.code).toBe('invalid_input');
    expect(exitCodeFor(error)).toBe(2);
  });

  it('writes nothing', async () => {
    putActivities([run('a1', '2026-03-24T07:00:00')]);
    const before = snapshot(root);

    await compareTraining(WEEK, { root });

    expect(snapshot(root)).toEqual(before);
  });
});

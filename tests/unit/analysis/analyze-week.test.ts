/**
 * Facade tests for weekly nutrition analysis (NI-02).
 *
 * Every expected number below is a literal worked out by hand from the synthetic
 * fixtures in tests/fixtures/nutrition/weekly (see its README).
 */

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { AnalysisError, analyzeWeek, exitCodeFor } from '../../../src/analysis/index.js';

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

/** Every file under `directory` with its SHA-256, so any write or new file shows up. */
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

describe('analyzeWeek', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'analyze-week-'));
    cpSync(fixtureData, join(root, 'data'), { recursive: true });
  });

  afterEach(() => {
    vi.useRealTimers();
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
    throw new Error('expected analyzeWeek to reject');
  }

  describe('S14: partial week', () => {
    it('analyses five logged days of which four have targets', async () => {
      const before = snapshot(root);

      const result = await analyzeWeek('2026-02-09', { root });

      expect(result.kind).toBe('analysed');
      if (result.kind !== 'analysed') return;
      expect(result.weekStart).toBe('2026-02-09');
      expect(result.weekEnd).toBe('2026-02-15');
      expect(result.days.map((day) => day.date)).toEqual([
        '2026-02-09',
        '2026-02-10',
        '2026-02-11',
        '2026-02-12',
        '2026-02-13',
        '2026-02-14',
        '2026-02-15',
      ]);
      expect(result.days.map((day) => day.kind)).toEqual([
        'logged',
        'logged',
        'logged',
        'not_logged',
        'logged',
        'not_logged',
        'logged',
      ]);
      expect(result.loggedDays).toBe(5);
      expect(result.averages).toEqual({ calories: 1960, protein_g: 122, carbs_g: 220, fat_g: 64 });
      expect(result.statusCounts).toEqual({
        calories: { compared: 4, under: 1, on_target: 2, over: 1 },
        protein_g: { compared: 4, under: 2, on_target: 2, over: 0 },
        carbs_g: { compared: 4, under: 1, on_target: 1, over: 2 },
        fat_g: { compared: 4, under: 1, on_target: 1, over: 2 },
      });
      expect(result.macroEnergyShare.protein).toBeCloseTo(25.10288, 4);
      expect(result.macroEnergyShare.carbs).toBeCloseTo(45.26749, 4);
      expect(result.macroEnergyShare.fat).toBeCloseTo(29.62963, 4);
      expect(result.fiberRecordedDays).toBe(3);
      expect(result.calorieSpread.min).toBe(1500);
      expect(result.calorieSpread.max).toBe(2400);
      expect(result.calorieSpread.sd).toBeCloseTo(300.6659, 4);
      expect(result.extremes).toEqual({
        kind: 'available',
        best: '2026-02-09',
        worst: '2026-02-10',
      });
      expect(result.warnings).toEqual([
        {
          code: 'stored_totals_mismatch',
          date: '2026-02-13',
          field: 'calories',
          stored: 2110,
          recomputed: 2100,
        },
      ]);
      expect(result.observations).toContainEqual({
        code: 'days_not_logged',
        dates: ['2026-02-12', '2026-02-14'],
      });
      expect(result.observations).toContainEqual({
        code: 'stored_totals_mismatch',
        dates: ['2026-02-13'],
      });
      expect(result.days[6]).toMatchObject({
        kind: 'logged',
        target: { kind: 'no_target', reason: 'no_plan_entry' },
      });
      expect(snapshot(root), 'analysis must not write').toEqual(before);
    });

    it('resolves any day of the week to the same Monday', async () => {
      const monday = await analyzeWeek('2026-02-09', { root });
      for (const day of ['2026-02-12', '2026-02-15']) {
        expect(await analyzeWeek(day, { root })).toEqual(monday);
      }
    });
  });

  describe('previous week', () => {
    it('S17: shows the averages, the deltas and the previous logged-day count', async () => {
      const result = await analyzeWeek('2026-02-09', { root });

      expect(result).toMatchObject({
        kind: 'analysed',
        loggedDays: 5,
        previous: {
          kind: 'available',
          weekStart: '2026-02-02',
          loggedDays: 1,
          averages: { calories: 450, protein_g: 25, carbs_g: 50, fat_g: 15 },
          deltas: { calories: 1510, protein_g: 97, carbs_g: 170, fat_g: 49 },
        },
      });
    });

    it('S16: is unavailable with no_week_file when the previous log is missing', async () => {
      const result = await analyzeWeek('2026-02-02', { root });

      expect(result).toMatchObject({
        kind: 'analysed',
        loggedDays: 1,
        previous: { kind: 'unavailable', weekStart: '2026-01-26', reason: 'no_week_file' },
      });
    });

    it('S16: is unavailable with no_logged_days when the previous log has no rows', async () => {
      const result = await analyzeWeek('2026-02-23', { root });

      expect(result).toMatchObject({
        kind: 'analysed',
        previous: { kind: 'unavailable', weekStart: '2026-02-16', reason: 'no_logged_days' },
      });
    });
  });

  describe('S15: no logged days', () => {
    it('reports a missing week file with all seven dates not logged', async () => {
      const result = await analyzeWeek('2026-03-09', { root });

      expect(result).toMatchObject({
        kind: 'no_logged_days',
        reason: 'no_week_file',
        weekStart: '2026-03-09',
        weekEnd: '2026-03-15',
        warnings: [],
      });
      expect(result.days).toHaveLength(7);
      expect(result.days.every((day) => day.kind === 'not_logged')).toBe(true);
    });

    it('reports a log without meal rows as no_rows', async () => {
      const result = await analyzeWeek('2026-02-16', { root });

      expect(result).toMatchObject({
        kind: 'no_logged_days',
        reason: 'no_rows',
        weekStart: '2026-02-16',
      });
      expect(result.days).toHaveLength(7);
    });
  });

  describe('S24: calendar boundaries under TZ=Europe/Warsaw', () => {
    it('resolves the year-boundary week starting Monday 2025-12-29 and its previous week', async () => {
      const result = await analyzeWeek('2026-01-01', { root });

      expect(result.weekStart).toBe('2025-12-29');
      expect(result.weekEnd).toBe('2026-01-04');
      expect(result.days.map((day) => day.date)).toEqual([
        '2025-12-29',
        '2025-12-30',
        '2025-12-31',
        '2026-01-01',
        '2026-01-02',
        '2026-01-03',
        '2026-01-04',
      ]);
      expect(result).toMatchObject({
        kind: 'analysed',
        loggedDays: 1,
        averages: { calories: 900, protein_g: 45, carbs_g: 100, fat_g: 30 },
        previous: {
          kind: 'available',
          weekStart: '2025-12-22',
          loggedDays: 1,
          deltas: { calories: 100, protein_g: 5, carbs_g: 10, fat_g: 0 },
        },
      });
    });

    it('resolves the clock-change week starting Monday 2026-03-23 and its previous week', async () => {
      const result = await analyzeWeek('2026-03-29', { root });

      expect(result.weekStart).toBe('2026-03-23');
      expect(result.weekEnd).toBe('2026-03-29');
      expect(result.days.map((day) => day.date)).toEqual([
        '2026-03-23',
        '2026-03-24',
        '2026-03-25',
        '2026-03-26',
        '2026-03-27',
        '2026-03-28',
        '2026-03-29',
      ]);
      expect(result).toMatchObject({
        kind: 'analysed',
        previous: {
          kind: 'available',
          weekStart: '2026-03-16',
          deltas: { calories: 150, protein_g: 5, carbs_g: 10, fat_g: 5 },
        },
      });
    });

    it('resolves the Monday after the clock change and its seven dates', async () => {
      const result = await analyzeWeek('2026-03-30', { root });

      expect(result.weekStart).toBe('2026-03-30');
      expect(result.days.map((day) => day.date)).toEqual([
        '2026-03-30',
        '2026-03-31',
        '2026-04-01',
        '2026-04-02',
        '2026-04-03',
        '2026-04-04',
        '2026-04-05',
      ]);
    });

    it.each([
      ['current', '2026-03-23'],
      ['0', '2026-03-23'],
      ['last', '2026-03-16'],
      ['1', '2026-03-16'],
      ['2', '2026-03-09'],
    ])('resolves %s with the clock pinned to Wednesday 2026-03-25 as %s', async (ref, monday) => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 2, 25, 12, 0, 0));

      const result = await analyzeWeek(ref, { root });

      expect(result.weekStart).toBe(monday);
    });

    it('resolves last across the year boundary with the clock pinned to 2026-01-01', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 0, 1, 9, 0, 0));

      expect((await analyzeWeek('current', { root })).weekStart).toBe('2025-12-29');
      expect((await analyzeWeek('last', { root })).weekStart).toBe('2025-12-22');
    });
  });

  describe('invalid week references', () => {
    it.each(['', 'foo', 'Last', '-1', '1.5', '2026-02-30', '2026-2-3', '2026-02-09T10:00Z'])(
      'rejects %j as invalid_input (exit 2) before reading anything',
      async (ref) => {
        const before = snapshot(root);

        const error = await rejection(analyzeWeek(ref, { root }));

        expect(error.code).toBe('invalid_input');
        expect(exitCodeFor(error)).toBe(2);
        expect(error.message).toContain('Invalid week reference');
        expect(snapshot(root)).toEqual(before);
      }
    );
  });

  describe('S19: corrupt input', () => {
    it('rejects a corrupt nutrition log naming the file', async () => {
      writeFileSync(logPath('2026-02-09'), '{ not json');

      const error = await rejection(analyzeWeek('2026-02-09', { root }));

      expect(error).toMatchObject({ code: 'invalid_file', fileType: 'nutrition_log' });
      expect(error.path).toBe(logPath('2026-02-09'));
      expect(exitCodeFor(error)).toBe(1);
    });

    it('rejects a corrupt previous-week log rather than hiding it', async () => {
      writeFileSync(logPath('2026-02-02'), '{ not json');

      const error = await rejection(analyzeWeek('2026-02-09', { root }));

      expect(error).toMatchObject({ code: 'invalid_file', fileType: 'nutrition_log' });
      expect(error.path).toBe(logPath('2026-02-02'));
    });

    it('rejects a malformed plan naming the file', async () => {
      writeFileSync(planPath('2026-02-09'), '{"week_start_date":"2026-02-09","daily_plans":[{}]}');

      const error = await rejection(analyzeWeek('2026-02-09', { root }));

      expect(error).toMatchObject({ code: 'invalid_file', fileType: 'nutrition_plan' });
      expect(error.path).toBe(planPath('2026-02-09'));
    });
  });
});

/**
 * Facade tests for saveTrainingWeekReport (NI-03, M1, S21 case 9 at the facade seam): the
 * comparison is saved in the same weekly report file as the nutrition content.
 */

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  cpSync,
  existsSync,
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
  exitCodeFor,
  saveTrainingWeekReport,
  saveWeekReport,
} from '../../../src/analysis/index.js';

const fixtureData = resolve('tests/fixtures/nutrition/weekly/data');
const originalTz = process.env.TZ;
const WEEK = '2026-03-23';
const REPORT = `reports/nutrition/${WEEK}_nutrition-week-report.md`;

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

describe('saveTrainingWeekReport', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'save-training-report-'));
    cpSync(fixtureData, join(root, 'data'), { recursive: true });
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  const put = (relative: string, content: string | object): void => {
    const path = join(root, relative);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, typeof content === 'string' ? content : JSON.stringify(content));
  };

  const putActivities = (activities: unknown[]): void =>
    put(`data/training/analysis/${WEEK}_activities.json`, { week_start: WEEK, activities });

  const run = { id: 'a1', start_date_local: '2026-03-24T07:00:00', type: 'Run', moving_time: 3600 };

  async function rejection(promise: Promise<unknown>): Promise<AnalysisError> {
    try {
      await promise;
    } catch (error) {
      expect(error).toBeInstanceOf(AnalysisError);
      return error as AnalysisError;
    }
    throw new Error('expected saveTrainingWeekReport to reject');
  }

  it('saves the nutrition content and the training section in the weekly report path', async () => {
    putActivities([run]);

    const result = await saveTrainingWeekReport('2026-03-25', { root });

    expect(result).toMatchObject({ saved: true, replaced: false, path: REPORT });
    expect(result.comparison).toMatchObject({ kind: 'compared', weekStart: WEEK });
    const report = readFileSync(join(root, REPORT), 'utf-8');
    expect(
      report.startsWith('# Nutrition week 2026-03-23 to 2026-03-29 · 1 of 7 days logged\n')
    ).toBe(true);
    expect(report).toContain('## Training: planned versus recorded');
    expect(report).toContain('data/training/analysis/2026-03-23_activities.json');
    expect(readdirSync(join(root, 'reports/nutrition'))).toEqual([
      `${WEEK}_nutrition-week-report.md`,
    ]);
  });

  it('replaces an existing report and says so', async () => {
    putActivities([run]);
    await saveTrainingWeekReport(WEEK, { root });

    const second = await saveTrainingWeekReport(WEEK, { root });

    expect(second).toMatchObject({ saved: true, replaced: true });
  });

  it('saves a no-training-data comparison as a nutrition report with the notice', async () => {
    const result = await saveTrainingWeekReport(WEEK, { root });

    expect(result).toMatchObject({ saved: true });
    expect(result.comparison.kind).toBe('no_training_data');
    expect(readFileSync(join(root, REPORT), 'utf-8')).toContain('No training data');
  });

  it('D23: saves nothing for a week with no logged nutrition days, with activities', async () => {
    rmSync(join(root, 'data/nutrition/logs/2026-03-23_nutrition.json'));
    putActivities([run]);
    const before = snapshot(root);

    const result = await saveTrainingWeekReport(WEEK, { root });

    expect(result).toMatchObject({ saved: false, replaced: false, path: REPORT });
    expect(result.comparison).toMatchObject({ kind: 'compared' });
    expect(snapshot(root)).toEqual(before);
  });

  it('keeps saveWeekReport nutrition-only and independent of the activities file', async () => {
    put(`data/training/analysis/${WEEK}_activities.json`, '{corrupt');

    const result = await saveWeekReport(WEEK, { root });

    expect(result.saved).toBe(true);
    expect(readFileSync(join(root, REPORT), 'utf-8')).not.toContain('Training');
  });

  it('rejects an invalid activities file and leaves an existing report byte-identical', async () => {
    putActivities([run]);
    await saveTrainingWeekReport(WEEK, { root });
    putActivities([run, { ...run, id: 'a2', start_date_local: '2026-04-02T07:00:00' }]);
    const before = snapshot(root);

    const error = await rejection(saveTrainingWeekReport(WEEK, { root }));

    expect(error).toMatchObject({ code: 'invalid_file', fileType: 'activities' });
    expect(snapshot(root)).toEqual(before);
  });

  it('rejects an invalid week reference before any read or write', async () => {
    const before = snapshot(root);

    const error = await rejection(saveTrainingWeekReport('bogus', { root }));

    expect(exitCodeFor(error)).toBe(2);
    expect(snapshot(root)).toEqual(before);
  });

  it('maps a write failure to io and leaves the blocking file unchanged', async () => {
    putActivities([run]);
    put('reports/nutrition', 'not a directory');
    const before = snapshot(root);

    const error = await rejection(saveTrainingWeekReport(WEEK, { root }));

    expect(error).toMatchObject({ code: 'io', fileType: 'report' });
    expect(exitCodeFor(error)).toBe(1);
    expect(snapshot(root)).toEqual(before);
    expect(readFileSync(join(root, 'reports/nutrition'), 'utf-8')).toBe('not a directory');
  });

  it('creates no logs directory', async () => {
    putActivities([run]);

    await saveTrainingWeekReport(WEEK, { root });

    expect(existsSync(join(root, 'logs'))).toBe(false);
  });
});

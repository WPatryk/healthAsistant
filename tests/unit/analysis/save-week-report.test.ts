/**
 * Facade tests for the saved weekly report (NI-02): S15, S18, S19 and S23.
 */

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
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
import { join, resolve } from 'node:path';
import { AnalysisError, exitCodeFor, saveWeekReport } from '../../../src/analysis/index.js';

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

/** Every file and directory under `directory`, with SHA-256 for files. */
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

const REPORT = 'reports/nutrition/2026-02-09_nutrition-week-report.md';

describe('saveWeekReport', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'save-week-report-'));
    cpSync(fixtureData, join(root, 'data'), { recursive: true });
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-02-16T08:30:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    rmSync(root, { recursive: true, force: true });
  });

  async function rejection(promise: Promise<unknown>): Promise<AnalysisError> {
    try {
      await promise;
    } catch (error) {
      expect(error).toBeInstanceOf(AnalysisError);
      return error as AnalysisError;
    }
    throw new Error('expected saveWeekReport to reject');
  }

  describe('S18: first save and replacement', () => {
    it('writes the markdown report to reports/nutrition/<monday>_nutrition-week-report.md', async () => {
      const result = await saveWeekReport('2026-02-12', { root });

      expect(result).toMatchObject({ saved: true, replaced: false, path: REPORT });
      expect(result.analysis).toMatchObject({ kind: 'analysed', weekStart: '2026-02-09' });
      const report = readFileSync(join(root, REPORT), 'utf-8');
      expect(
        report.startsWith('# Nutrition week 2026-02-09 to 2026-02-15 · 5 of 7 days logged\n')
      ).toBe(true);
      expect(report).toContain('| Calories | 1960 kcal |');
      expect(report).toContain('- Generated: 2026-02-16T08:30:00.000Z\n');
      expect(readdirSync(join(root, 'reports/nutrition'))).toEqual([
        '2026-02-09_nutrition-week-report.md',
      ]);
    });

    it('replaces an existing report, flags it and leaves no temporary file', async () => {
      await saveWeekReport('2026-02-09', { root });
      vi.setSystemTime(new Date('2026-02-17T10:00:00.000Z'));

      const second = await saveWeekReport('2026-02-09', { root });

      expect(second).toMatchObject({ saved: true, replaced: true, path: REPORT });
      expect(readFileSync(join(root, REPORT), 'utf-8')).toContain(
        '- Generated: 2026-02-17T10:00:00.000Z\n'
      );
      expect(readdirSync(join(root, 'reports/nutrition'))).toEqual([
        '2026-02-09_nutrition-week-report.md',
      ]);
    });

    it('writes nothing outside reports/nutrition and leaves the input bytes untouched', async () => {
      const before = snapshot(root);

      await saveWeekReport('2026-02-09', { root });

      const after = snapshot(root);
      const added = Object.keys(after).filter((key) => !(key in before));
      expect(added.map((key) => key.replaceAll('\\', '/')).sort()).toEqual([
        '/reports',
        '/reports/nutrition',
        `/${REPORT}`,
      ]);
      for (const [key, hash] of Object.entries(before)) {
        expect(after[key], key).toBe(hash);
      }
    });
  });

  describe('S15: no logged days', () => {
    it.each([
      ['2026-03-09', 'no_week_file'],
      ['2026-02-16', 'no_rows'],
    ])('saves nothing for %s (%s) and creates no directories', async (ref, reason) => {
      const before = snapshot(root);

      const result = await saveWeekReport(ref, { root });

      expect(result).toMatchObject({
        saved: false,
        replaced: false,
        path: `reports/nutrition/${ref}_nutrition-week-report.md`,
        analysis: { kind: 'no_logged_days', reason },
      });
      expect(snapshot(root)).toEqual(before);
    });

    it('does not touch an existing report when the week has no logged days', async () => {
      mkdirSync(join(root, 'reports/nutrition'), { recursive: true });
      writeFileSync(join(root, 'reports/nutrition/2026-03-09_nutrition-week-report.md'), 'old');
      const before = snapshot(root);

      const result = await saveWeekReport('2026-03-09', { root });

      expect(result).toMatchObject({ saved: false, replaced: false });
      expect(snapshot(root)).toEqual(before);
    });
  });

  describe('S19: corrupt input', () => {
    it('keeps the existing report and every input byte-identical and leaves no temp file', async () => {
      await saveWeekReport('2026-02-09', { root });
      writeFileSync(join(root, 'data/nutrition/logs/2026-02-09_nutrition.json'), '{ not json');
      const before = snapshot(root);

      const error = await rejection(saveWeekReport('2026-02-09', { root }));

      expect(error).toMatchObject({ code: 'invalid_file', fileType: 'nutrition_log' });
      expect(exitCodeFor(error)).toBe(1);
      expect(snapshot(root)).toEqual(before);
      expect(readdirSync(join(root, 'reports/nutrition'))).toEqual([
        '2026-02-09_nutrition-week-report.md',
      ]);
    });

    it('rejects an invalid reference as invalid_input without writing', async () => {
      const before = snapshot(root);

      const error = await rejection(saveWeekReport('nonsense', { root }));

      expect(error.code).toBe('invalid_input');
      expect(snapshot(root)).toEqual(before);
    });
  });

  describe('S23: the write cannot proceed', () => {
    it('reports io with fileType report when reports/nutrition is a regular file, changing nothing', async () => {
      mkdirSync(join(root, 'reports'));
      writeFileSync(join(root, 'reports/nutrition'), 'occupying file');
      const before = snapshot(root);

      const error = await rejection(saveWeekReport('2026-02-09', { root }));

      expect(error).toMatchObject({ code: 'io', fileType: 'report' });
      expect(error.path).toBe(join(root, REPORT));
      expect(exitCodeFor(error)).toBe(1);
      expect(snapshot(root)).toEqual(before);
      expect(readFileSync(join(root, 'reports/nutrition'), 'utf-8')).toBe('occupying file');
    });

    it('keeps an existing report and leaves no temp file when it cannot be replaced', async () => {
      // A directory occupying the report path: the existence check sees it, the rename fails.
      mkdirSync(join(root, REPORT), { recursive: true });
      const before = snapshot(root);

      const error = await rejection(saveWeekReport('2026-02-09', { root }));

      expect(error).toMatchObject({ code: 'io', fileType: 'report' });
      expect(snapshot(root)).toEqual(before);
    });
  });
});

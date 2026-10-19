import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { fetchWeekData } from '../../../src/intervals/fetch-week-data.js';
import { analyzeWeek } from '../../../src/intervals/analyze-week.js';
import type { WeeklyAnalysis } from '../../../src/types/intervals-types.js';
import fixture from '../../fixtures/intervals/weekly-storage.json';

describe('fetched weekly data used by analysis', () => {
  let output: string;
  let exitSpy: MockInstance<typeof process.exit>;

  beforeEach(() => {
    output = mkdtempSync(join(tmpdir(), 'weekly-seam-'));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('Command exited');
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    rmSync(output, { recursive: true, force: true });
  });

  it('runs the real fetch parser, client, storage and analysis with pinned training and wellness results', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.stubEnv('INTERVALS_API_KEY', 'dummy-local-key');
    vi.stubEnv('INTERVALS_ATHLETE_ID', 'storage-athlete');
    vi.stubEnv('INTERVALS_BASE_URL', 'http://127.0.0.1:1');
    vi.spyOn(process, 'argv', 'get').mockReturnValue([
      'node',
      'fetch-week-data.ts',
      '--date',
      '2026-01-12',
      '--output',
      output,
    ]);
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) => {
        const endpoint = new URL(input).pathname.split('/').pop();
        const data =
          endpoint === 'activities'
            ? fixture.activities
            : endpoint === 'wellness'
              ? fixture.wellness
              : endpoint === 'events'
                ? fixture.events
                : fixture.athlete;
        return Promise.resolve(Response.json(data));
      })
    );
    const fetchResult = fetchWeekData();
    await vi.runAllTimersAsync();
    await fetchResult;
    vi.useRealTimers();

    await analyzeWeek({ date: '2026-01-12', output });
    const analysis = JSON.parse(
      readFileSync(join(output, '2026-01-12_weekly-analysis.json'), 'utf8')
    ) as WeeklyAnalysis;
    expect(analysis.training_summary).toMatchObject({
      total_load_tss: 180,
      total_hours: 3,
      total_distance_km: 60,
      activities_count: 2,
      ctl: 6.5,
      atl: 9.8,
      previous_week_load: null,
    });
    expect(analysis.wellness_summary).toMatchObject({
      avg_hrv_rmssd: 62,
      avg_sleep_hours: 7.5,
      avg_resting_hr: 46,
      days_with_data: 2,
    });
    expect(analysis).toMatchObject({
      plan_comparison: { adherence_summary: { total_planned: 1, matched: 1 } },
    });
    expect(readFileSync(join(output, 'reports/2026-01-12_recovery-summary.md'), 'utf8')).toContain(
      '2026-01-12'
    );
    expect(
      readFileSync(join(output, 'reports/2026-01-12_plan-comparison-summary.md'), 'utf8')
    ).toContain('Easy run');
  });

  it('analyzes pinned legacy files with an absent optional plan', async () => {
    for (const kind of ['wellness', 'activities']) {
      copyFileSync(
        join('tests/fixtures/intervals/legacy-week', `2026-01-12_${kind}.json`),
        join(output, `2026-01-12_${kind}.json`)
      );
    }
    await analyzeWeek({ date: '2026-01-12', output });
    const analysis = JSON.parse(
      readFileSync(join(output, '2026-01-12_weekly-analysis.json'), 'utf8')
    ) as WeeklyAnalysis;
    expect(analysis).toMatchObject({ plan_comparison: null });
    expect(analysis.training_summary.total_load_tss).toBe(180);
    expect(vi.mocked(console.log)).toHaveBeenCalledWith(
      '   Plan vs Actual comparison will be skipped.\n'
    );
  });

  it.each([
    ['wellness', 'missing'],
    ['activities', 'missing'],
    ['wellness', 'corrupt'],
    ['activities', 'corrupt'],
    ['events', 'corrupt'],
    ['wellness', 'invalid-envelope'],
    ['activities', 'invalid-envelope'],
    ['events', 'invalid-envelope'],
  ])('rejects %s %s before replacing any report or input', async (kind, failure) => {
    for (const collection of ['wellness', 'activities', 'events']) {
      copyFileSync(
        join('tests/fixtures/intervals/legacy-week', `2026-01-12_${collection}.json`),
        join(output, `2026-01-12_${collection}.json`)
      );
    }
    await analyzeWeek({ date: '2026-01-12', output });
    const analysisPath = join(output, '2026-01-12_weekly-analysis.json');
    const recoveryPath = join(output, 'reports/2026-01-12_recovery-summary.md');
    const planPath = join(output, 'reports/2026-01-12_plan-comparison-summary.md');
    const before = [analysisPath, recoveryPath, planPath].map((file) => readFileSync(file));
    const file = join(output, `2026-01-12_${kind}.json`);
    if (failure === 'missing') unlinkSync(file);
    else writeFileSync(file, failure === 'corrupt' ? '{broken json' : '{}');
    await expect(analyzeWeek({ date: '2026-01-12', output })).rejects.toThrow('Command exited');
    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(vi.mocked(console.error)).toHaveBeenCalledWith(
      expect.stringContaining(
        `${failure === 'missing' ? 'Weekly data not found' : 'Invalid weekly data'}: ${file}`
      )
    );
    expect([analysisPath, recoveryPath, planPath].map((report) => readFileSync(report))).toEqual(
      before
    );
  });
});

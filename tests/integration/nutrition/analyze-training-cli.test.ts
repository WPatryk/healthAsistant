import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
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
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';

const fixtureData = resolve('tests/fixtures/nutrition/weekly/data');
const cli = resolve('src/nutrition/analyze-cli.ts');
const analysisIndex = resolve('src/analysis/index.ts');
const tsx = resolve('node_modules/tsx/dist/cli.mjs');
const subprocessTimeoutMs = 15_000;
const WEEK = '2026-03-23';
const REPORT = `reports/nutrition/${WEEK}_nutrition-week-report.md`;
const ACTIVITIES = `data/training/analysis/${WEEK}_activities.json`;
const MARKER = `data/training/analysis/${WEEK}_publication.json`;
const target = { target_kcal: 2000, protein_g: 150, carbs_g: 200, fat_g: 60 };

/** Every file and directory under `directory` with its SHA-256, so any write or new entry shows up. */
function snapshot(directory: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    const path = join(entry.parentPath, entry.name);
    const key = relative(directory, path).replaceAll('\\', '/');
    files[key] = entry.isFile()
      ? createHash('sha256').update(readFileSync(path)).digest('hex')
      : '<dir>';
  }
  return files;
}

const withoutTimestamp = (markdown: string): string =>
  markdown
    .split('\n')
    .filter((line) => !line.startsWith('- Generated: '))
    .join('\n');

const run = (id: string | number, start: string, extra: Record<string, unknown> = {}) => ({
  id,
  start_date_local: start,
  type: 'Run',
  ...extra,
});

describe('nutrition:analyze --week --training', () => {
  let cwd: string;

  beforeEach(() => {
    cwd = mkdtempSync(join(tmpdir(), 'nutrition-analyze-training-cli-'));
    cpSync(fixtureData, join(cwd, 'data'), { recursive: true });
  });

  afterEach(() => {
    rmSync(cwd, { recursive: true, force: true });
  });

  const put = (relativePath: string, content: string | object): void => {
    const path = join(cwd, relativePath);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, typeof content === 'string' ? content : JSON.stringify(content));
  };

  const putActivities = (activities: unknown[]): void =>
    put(ACTIVITIES, { week_start: WEEK, activities });

  /** The Warsaw clock-change week: sessions with and without a duration, an unplanned and a missed day. */
  function standardWeek(): void {
    put(`data/nutrition/plans/week-${WEEK}.json`, {
      week_start_date: WEEK,
      daily_plans: [
        {
          date: '2026-03-23',
          nutrition: target,
          training: { sessions: [{}], total_duration_min: 60 },
        },
        { date: '2026-03-24', nutrition: target, training: { sessions: [{}] } },
      ],
    });
    putActivities([
      run(123, '2026-03-24T07:00:00', { moving_time: 3600, icu_training_load: 50 }),
      run('b', '2026-03-24T18:00:00', { moving_time: null }),
      run('c', '2026-03-25T07:00:00'),
      run('d', '2026-03-29T23:30:00', { moving_time: 1800 }),
    ]);
  }

  /** Runs the CLI and returns the result plus the entries it added or changed. */
  function runCli(args: string[], extraEnv: Record<string, string> = {}) {
    const before = snapshot(cwd);
    const result = spawnSync(process.execPath, [tsx, cli, ...args], {
      cwd,
      encoding: 'utf8',
      timeout: subprocessTimeoutMs,
      env: {
        ...process.env,
        TZ: 'Europe/Warsaw',
        NODE_ENV: 'development',
        VITEST: 'false',
        ...extraEnv,
      },
    });
    const after = snapshot(cwd);
    const changed = Object.keys(after)
      .filter((key) => before[key] !== after[key])
      .sort();
    expect(
      Object.keys(before).filter((key) => !(key in after)),
      'the command must not delete anything'
    ).toEqual([]);
    expect(existsSync(join(cwd, 'logs')), 'the command must not create a logs directory').toBe(
      false
    );
    return { ...result, changed };
  }

  it('prints and saves the comparison, then replaces it (T1, T2)', () => {
    standardWeek();

    const first = runCli(['--week', '2026-03-25', '--training']);

    expect(first.stderr).toBe('');
    expect(first.status).toBe(0);
    expect(first.stdout).toContain('Nutrition week 2026-03-23 to 2026-03-29 · 1 of 7 days logged');
    expect(first.stdout).toContain('Training: planned versus recorded');
    expect(first.stdout).toMatch(/Tue 2026-03-24 .* 2 +60 \(1 of 2 activities\)/);
    expect(first.stdout).toMatch(/Tue 2026-03-24 .* 1 +unknown +2 /);
    expect(first.stdout).toMatch(/Wed 2026-03-25 .*recorded, not planned/);
    expect(first.stdout).toMatch(/Mon 2026-03-23 .*planned, not recorded/);
    expect(first.stdout).toMatch(/Sun 2026-03-29 .* 1 +30 \(1 of 1 activity\)/);
    expect(first.stdout.trimEnd().endsWith(`Saved ${REPORT}`)).toBe(true);
    expect(first.changed).toEqual(['reports', 'reports/nutrition', REPORT]);
    const report = readFileSync(join(cwd, REPORT), 'utf-8');
    expect(report).toContain('## Training: planned versus recorded');
    expect(report).toMatch(/- Generated: \d{4}-\d{2}-\d{2}T[\d:.]+Z\n$/);

    const second = runCli(['--week', '2026-03-25', '--training']);

    expect(second.status).toBe(0);
    expect(second.stdout.trimEnd().endsWith(`Replaced existing report ${REPORT}`)).toBe(true);
    expect(second.changed).toEqual([REPORT]);
    expect(readdirSync(join(cwd, 'reports/nutrition'))).toEqual([
      `${WEEK}_nutrition-week-report.md`,
    ]);
  });

  it('--no-save writes nothing (T3)', () => {
    standardWeek();

    const result = runCli(['--week', '2026-03-25', '--training', '--no-save']);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Training: planned versus recorded');
    expect(result.stdout).not.toContain('Saved');
    expect(result.changed).toEqual([]);
    expect(existsSync(join(cwd, 'reports'))).toBe(false);
  });

  it('saves a no-training-data notice when there is no activities file (T4)', () => {
    const result = runCli(['--week', '2026-03-25', '--training']);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('No training data: no activities file at');
    expect(result.stdout.trimEnd().endsWith(`Saved ${REPORT}`)).toBe(true);
  });

  it('distinguishes an empty activities array from no training data (T5)', () => {
    putActivities([]);

    const result = runCli(['--week', '2026-03-25', '--training']);

    expect(result.status).toBe(0);
    expect(result.stdout).not.toContain('No training data');
    expect(result.stdout).toMatch(/Tue 2026-03-24 .* 0 +0 +0 /);
    expect(result.stdout.trimEnd().endsWith(`Saved ${REPORT}`)).toBe(true);
  });

  it('prints but saves nothing when no nutrition days are logged (T6)', () => {
    rmSync(join(cwd, 'data/nutrition/logs/2026-03-23_nutrition.json'));
    standardWeek();

    const result = runCli(['--week', '2026-03-25', '--training']);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('no logged days');
    expect(result.stdout).toContain('Training: planned versus recorded');
    expect(result.stdout.trimEnd().endsWith('Nothing saved: no logged days.')).toBe(true);
    expect(result.changed).toEqual([]);
  });

  it('without --training ignores a corrupt activities file and keeps the NI-02 report (T7)', () => {
    const reference = runCli(['--week', '2026-03-25']);
    const referenceReport = readFileSync(join(cwd, REPORT), 'utf-8');
    rmSync(join(cwd, 'reports'), { recursive: true });
    put(ACTIVITIES, '{corrupt');
    put(MARKER, { state: 'pending' });

    const result = runCli(['--week', '2026-03-25']);

    expect(reference.status).toBe(0);
    expect(result.status).toBe(0);
    expect(result.stdout).not.toContain('Training');
    expect(withoutTimestamp(readFileSync(join(cwd, REPORT), 'utf-8'))).toBe(
      withoutTimestamp(referenceReport)
    );
  });

  describe('rejections leave the report and inputs byte-identical (R1 to R7)', () => {
    const good = [run('a1', '2026-03-24T07:00:00')];

    it.each([
      ['malformed JSON', () => put(ACTIVITIES, '{broken')],
      [
        'a wrongly typed field',
        () => putActivities([run('a1', '2026-03-24T07:00:00', { moving_time: '3600' })]),
      ],
      ['an activity outside the week', () => putActivities([run('a1', '2026-03-30T00:00:00')])],
      [
        'a mismatched envelope week',
        () => put(ACTIVITIES, { week_start: '2026-03-16', activities: good }),
      ],
      [
        'duplicate ids 123 and "123"',
        () => putActivities([run(123, '2026-03-24T07:00:00'), run('123', '2026-03-25T07:00:00')]),
      ],
      [
        'a pending publication marker',
        () => {
          putActivities(good);
          put(MARKER, { state: 'pending' });
        },
      ],
      [
        'a publication hash mismatch',
        () => {
          putActivities(good);
          put(`data/health/wellness/${WEEK}_wellness.json`, { wellness: [] });
          put(`data/training/analysis/${WEEK}_events.json`, { events: [] });
          put(MARKER, {
            state: 'complete',
            sha256: { wellness: 'a', activities: 'b', events: 'c' },
          });
        },
      ],
    ])('%s', (_label, corrupt) => {
      standardWeek();
      expect(runCli(['--week', '2026-03-25', '--training']).status).toBe(0);
      corrupt();
      const before = snapshot(cwd);

      const result = runCli(['--week', '2026-03-25', '--training']);

      expect(result.status).toBe(1);
      expect(result.stdout).toBe('');
      expect(result.stderr).toMatch(
        /^Error: Invalid activities file .*2026-03-23_activities\.json/
      );
      expect(result.changed).toEqual([]);
      expect(snapshot(cwd)).toEqual(before);
    });
  });

  it('exits 1 and keeps the file when reports/nutrition is a regular file (R8)', () => {
    standardWeek();
    put('reports/nutrition', 'not a directory');
    const before = snapshot(cwd);

    const result = runCli(['--week', '2026-03-25', '--training']);

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/^Error: Cannot write report /);
    expect(snapshot(cwd)).toEqual(before);
    expect(readFileSync(join(cwd, 'reports/nutrition'), 'utf-8')).toBe('not a directory');
  });

  describe('argument errors exit 2 with the usage and change nothing (U1 to U5)', () => {
    it.each([
      ['--training alone', ['--training']],
      ['--training with --date', ['--date', '2026-03-25', '--training']],
      ['--training with an invalid week reference', ['--week', 'bogus', '--training']],
      ['--no-save --training without --week', ['--no-save', '--training']],
      ['an unknown flag', ['--week', '2026-03-25', '--training', '--bogus']],
    ])('%s', (_label, args) => {
      standardWeek();

      const result = runCli(args);

      expect(result.status).toBe(2);
      expect(result.stdout).toBe('');
      expect(result.stderr).toContain('Usage: npm run nutrition:analyze --');
      expect(result.stderr).toContain('--training');
      expect(result.changed).toEqual([]);
    });
  });

  it('documents --training in --help', () => {
    const result = runCli(['--help']);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('--training');
    expect(result.stdout).toContain('data/training/analysis/<monday>_activities.json');
  });

  it('importing the analysis facade creates no logs directory', () => {
    const result = spawnSync(
      process.execPath,
      [tsx, '-e', `import(${JSON.stringify(`file:///${analysisIndex.replaceAll('\\', '/')}`)})`],
      { cwd, encoding: 'utf8', timeout: subprocessTimeoutMs }
    );

    expect(result.status).toBe(0);
    expect(existsSync(join(cwd, 'logs'))).toBe(false);
  });
});

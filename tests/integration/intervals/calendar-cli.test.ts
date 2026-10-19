import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const tsx = resolve('node_modules/tsx/dist/cli.mjs');
const subprocessTimeoutMs = 15_000;
const previousIntake = '{"source":"previous synthetic intake"}\n';
const previousReport = 'Previous synthetic report\n';
const dummyLoopbackEnv = {
  INTERVALS_API_KEY: 'dummy-local-key',
  INTERVALS_ATHLETE_ID: 'dummy-athlete',
  INTERVALS_BASE_URL: 'http://127.0.0.1:1',
};

function childEnv(timezone: string): NodeJS.ProcessEnv {
  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith('INTERVALS_'))
  );
  return {
    ...inherited,
    ...dummyLoopbackEnv,
    TZ: timezone,
    NODE_ENV: 'development',
    VITEST: 'false',
  };
}

describe.each(['Europe/Budapest', 'America/New_York'])('calendar commands in %s', (timezone) => {
  let directory: string;
  let intakePath: string;
  let reportPath: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'calendar-cli-'));
    mkdirSync(join(directory, 'data/nutrition/logs'), { recursive: true });
    intakePath = join(directory, 'data/nutrition/logs/2026-03-02_nutrition.json');
    reportPath = join(directory, '2026-03-02_weekly-analysis.json');
    writeFileSync(intakePath, previousIntake);
    writeFileSync(reportPath, previousReport);
    writeFileSync(join(directory, '2026-03-02_wellness.json'), '{"wellness":[]}');
    writeFileSync(join(directory, '2026-03-02_activities.json'), '{"activities":[]}');
    writeFileSync(
      join(directory, 'input.csv'),
      'Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g)\n08.03.2026;Obiad;Synthetic Sunday;450;15;65;12\n'
    );
  });

  afterEach(() => rmSync(directory, { recursive: true, force: true }));

  it.each([
    [
      'src/nutrition/import-cli.ts',
      ['--file', 'input.csv'],
      'data/nutrition/logs/2026-03-02_nutrition.json',
      previousIntake,
    ],
    [
      'src/intervals/analyze-week.ts',
      ['--output', '.'],
      '2026-03-02_weekly-analysis.json',
      previousReport,
    ],
    ['src/intervals/fetch-week-data.ts', ['--output', '.'], undefined, ''],
  ])(
    'rejects invalid selection before overwriting the Monday file in %s',
    (command, extraArgs, guardedFile, guardedContent) => {
      for (const args of [
        ['--date', '2026-02-30'],
        ['--date', '2026-02-30T00:00:00'],
        ['--date', 'Tue Feb 30 2026'],
        ['--week', '2garbage'],
        ['--week', '1.9'],
      ]) {
        const result = spawnSync(process.execPath, [tsx, resolve(command), ...extraArgs, ...args], {
          cwd: directory,
          encoding: 'utf8',
          timeout: subprocessTimeoutMs,
          env: childEnv(timezone),
        });
        expect(result.status).toBe(1);
        expect(result.stdout + result.stderr).toMatch(
          /Invalid calendar date|Could not parse date|Invalid week value/
        );
        expect(result.stderr).not.toMatch(/\n\s+at /);
        if (guardedFile) {
          expect(readFileSync(join(directory, guardedFile), 'utf8')).toBe(guardedContent);
        }
      }
    }
  );

  it.each([
    [
      ['--from', '2999-01-01'],
      /must not be after today \(\d{4}-\d{2}-\d{2}\) when --to is omitted/,
    ],
    [['--from', '2026-03-30', '--to', '2026-03-29'], /--from date must be before --to date\./],
  ])('names only the flags the user passed for a reversed range %j', (args, message) => {
    const result = spawnSync(
      process.execPath,
      [tsx, resolve('src/intervals/fetch-week-data.ts'), ...args, '--output', '.'],
      { cwd: directory, encoding: 'utf8', timeout: subprocessTimeoutMs, env: childEnv(timezone) }
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(message);
  });

  it('rejects an impossible date with --compare without a stack trace', () => {
    const result = spawnSync(
      process.execPath,
      [
        tsx,
        resolve('src/intervals/analyze-week.ts'),
        '--compare',
        '2',
        '--date',
        '2026-02-30',
        '--output',
        '.',
      ],
      {
        cwd: directory,
        encoding: 'utf8',
        timeout: subprocessTimeoutMs,
        env: childEnv(timezone),
      }
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Invalid calendar date');
    expect(result.stderr).not.toMatch(/\n\s+at /);
  });

  it('imports Sunday intake into the Monday week across the spring clock change', () => {
    const result = spawnSync(
      process.execPath,
      [tsx, resolve('src/nutrition/import-cli.ts'), '--file', 'input.csv', '--date', '2026-03-02'],
      {
        cwd: directory,
        encoding: 'utf8',
        timeout: subprocessTimeoutMs,
        env: childEnv(timezone),
      }
    );
    expect(result.status).toBe(0);
    const stored = JSON.parse(readFileSync(intakePath, 'utf8')) as {
      weekStart: string;
      weekEnd: string;
      days: { date: string; totals: { calories: number } }[];
    };
    expect(stored.weekStart).toBe('2026-03-02');
    expect(stored.weekEnd).toBe('2026-03-08');
    expect(stored.days[0].date).toBe('2026-03-08');
    expect(stored.days[0].totals.calories).toBe(450);
  });

  it('analyzes Monday through Sunday without shifting the saved week', () => {
    const result = spawnSync(
      process.execPath,
      [tsx, resolve('src/intervals/analyze-week.ts'), '--output', '.', '--date', '2026-03-02'],
      {
        cwd: directory,
        encoding: 'utf8',
        timeout: subprocessTimeoutMs,
        env: childEnv(timezone),
      }
    );
    expect(result.status).toBe(0);
    const stored = JSON.parse(readFileSync(reportPath, 'utf8')) as {
      week_start_date: string;
      week_end_date: string;
      wellness_summary: { missing_days: string[] };
    };
    expect(stored.week_start_date).toBe('2026-03-02');
    expect(stored.week_end_date).toBe('2026-03-08');
    expect(stored.wellness_summary.missing_days).toEqual([
      '2026-03-02',
      '2026-03-03',
      '2026-03-04',
      '2026-03-05',
      '2026-03-06',
      '2026-03-07',
      '2026-03-08',
    ]);
  });

  it('rejects incomplete, fractional and unrepresentable comparison counts', () => {
    for (const count of ['2garbage', '2.9', '9007199254740991']) {
      const result = spawnSync(
        process.execPath,
        [tsx, resolve('src/intervals/analyze-week.ts'), `--compare=${count}`, '--output', '.'],
        {
          cwd: directory,
          encoding: 'utf8',
          timeout: subprocessTimeoutMs,
          env: childEnv(timezone),
        }
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('--compare requires a whole number >= 2');
      expect(readFileSync(reportPath, 'utf8')).toBe(previousReport);
    }
  });
});

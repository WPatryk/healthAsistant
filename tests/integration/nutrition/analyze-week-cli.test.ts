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
import { join, relative, resolve } from 'node:path';

const fixtureData = resolve('tests/fixtures/nutrition/weekly/data');
const cli = resolve('src/nutrition/analyze-cli.ts');
const tsx = resolve('node_modules/tsx/dist/cli.mjs');
const subprocessTimeoutMs = 15_000;
const REPORT = 'reports/nutrition/2026-02-09_nutrition-week-report.md';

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

describe('nutrition:analyze --week', () => {
  let cwd: string;

  beforeEach(() => {
    cwd = mkdtempSync(join(tmpdir(), 'nutrition-analyze-week-cli-'));
    cpSync(fixtureData, join(cwd, 'data'), { recursive: true });
  });

  afterEach(() => {
    rmSync(cwd, { recursive: true, force: true });
  });

  /** Runs the CLI and returns the result plus the entries it added or changed. */
  function run(args: string[]) {
    const before = snapshot(cwd);
    const result = spawnSync(process.execPath, [tsx, cli, ...args], {
      cwd,
      encoding: 'utf8',
      timeout: subprocessTimeoutMs,
      env: { ...process.env, TZ: 'Europe/Warsaw', NODE_ENV: 'development', VITEST: 'false' },
    });
    const after = snapshot(cwd);
    const changed = Object.keys(after)
      .filter((key) => before[key] !== after[key])
      .sort();
    const removed = Object.keys(before).filter((key) => !(key in after));
    expect(removed, 'the command must not delete anything').toEqual([]);
    expect(existsSync(join(cwd, 'logs')), 'the command must not create a logs directory').toBe(
      false
    );
    return { ...result, changed };
  }

  it('prints the week, saves the report and then replaces it (S14, S18)', () => {
    const first = run(['--week', '2026-02-09']);

    expect(first.stderr).toBe('');
    expect(first.status).toBe(0);
    expect(first.stdout).toContain('Nutrition week 2026-02-09 to 2026-02-15 · 5 of 7 days logged');
    expect(first.stdout).toMatch(/Calories\s+1960 kcal/);
    expect(first.stdout).toContain('Best day (calories closest to target): Mon 2026-02-09');
    expect(first.stdout.trimEnd().endsWith(`Saved ${REPORT}`)).toBe(true);
    expect(first.changed).toEqual(['reports', 'reports/nutrition', REPORT]);
    const report = readFileSync(join(cwd, REPORT), 'utf-8');
    expect(
      report.startsWith('# Nutrition week 2026-02-09 to 2026-02-15 · 5 of 7 days logged\n')
    ).toBe(true);
    expect(report).toMatch(/- Generated: \d{4}-\d{2}-\d{2}T[\d:.]+Z\n$/);

    const second = run(['--week', '2026-02-12']);

    expect(second.status).toBe(0);
    expect(second.stdout.trimEnd().endsWith(`Replaced existing report ${REPORT}`)).toBe(true);
    expect(second.changed).toEqual([REPORT]);
    expect(readdirSync(join(cwd, 'reports/nutrition'))).toEqual([
      '2026-02-09_nutrition-week-report.md',
    ]);
  });

  it('shows the previous week as unavailable with its reason (S16)', () => {
    const missing = run(['--week', '2026-02-02', '--no-save']);
    const empty = run(['--week', '2026-02-23', '--no-save']);

    expect(missing.stdout).toContain('Previous week (starting 2026-01-26)');
    expect(missing.stdout).toContain(
      'Unavailable: no nutrition log at data/nutrition/logs/2026-01-26_nutrition.json'
    );
    expect(empty.stdout).toContain(
      'Unavailable: no logged days in data/nutrition/logs/2026-02-16_nutrition.json'
    );
  });

  it('shows both logged-day counts against a partial previous week (S17)', () => {
    const result = run(['--week', '2026-02-09', '--no-save']);

    expect(result.stdout).toContain('Logged days: 1 previous week · 5 this week.');
    expect(result.stdout).toMatch(/Calories\s+1960 kcal\s+450 kcal\s+\+1510 kcal/);
  });

  it.each(['2026-03-09', '2026-02-16'])(
    'reports no logged days for %s with exit 0 and saves nothing (S15)',
    (ref) => {
      const result = run(['--week', ref]);

      expect(result.stderr).toBe('');
      expect(result.status).toBe(0);
      expect(result.stdout).toContain('no logged days');
      expect(result.stdout).toContain('Nothing saved');
      expect(result.changed).toEqual([]);
    }
  );

  it('prints only and writes nothing, not even directories, with --no-save (S20)', () => {
    const result = run(['--week', '2026-02-09', '--no-save']);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('5 of 7 days logged');
    expect(result.stdout).not.toContain('Saved');
    expect(result.stdout).not.toContain('Replaced');
    expect(result.changed).toEqual([]);
    expect(existsSync(join(cwd, 'reports'))).toBe(false);
  });

  it('keeps the existing report and every input byte-identical on a corrupt log (S19)', () => {
    run(['--week', '2026-02-09']);
    const logPath = join(cwd, 'data/nutrition/logs/2026-02-09_nutrition.json');
    writeFileSync(logPath, '{ not json');
    const reportBefore = readFileSync(join(cwd, REPORT));

    const result = run(['--week', '2026-02-09']);

    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain(logPath);
    expect(result.stderr).toContain('not valid JSON');
    expect(result.changed).toEqual([]);
    expect(readFileSync(join(cwd, REPORT)).equals(reportBefore)).toBe(true);
    expect(readdirSync(join(cwd, 'reports/nutrition'))).toEqual([
      '2026-02-09_nutrition-week-report.md',
    ]);
  });

  it('exits 1 and creates nothing when reports/nutrition is a regular file (S23)', () => {
    mkdirSync(join(cwd, 'reports'));
    writeFileSync(join(cwd, 'reports/nutrition'), 'occupying file');

    const result = run(['--week', '2026-02-09']);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Cannot write report');
    expect(result.stderr).toContain(join(cwd, REPORT));
    expect(result.changed).toEqual([]);
    expect(readFileSync(join(cwd, 'reports/nutrition'), 'utf-8')).toBe('occupying file');
    expect(readdirSync(join(cwd, 'reports'))).toEqual(['nutrition']);
  });

  it.each([
    ['2026-01-01', '2025-12-29 to 2026-01-04', 'Previous week (starting 2025-12-22)'],
    ['2026-03-29', '2026-03-23 to 2026-03-29', 'Previous week (starting 2026-03-16)'],
  ])('resolves the calendar boundary week of %s (S24)', (ref, range, previous) => {
    const result = run(['--week', ref, '--no-save']);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`Nutrition week ${range} · 1 of 7 days logged`);
    expect(result.stdout).toContain(previous);
  });

  it.each(['current', 'last', '0', '1', '12'])('accepts the relative reference %s', (ref) => {
    const result = run(['--week', ref, '--no-save']);

    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/^Nutrition week \d{4}-\d{2}-\d{2} to \d{4}-\d{2}-\d{2}/);
  });

  it.each([
    [['--week'], '--week'],
    [['--week', 'foo'], 'Invalid week reference "foo"'],
    [['--week', ''], 'Invalid week reference ""'],
    [['--week', '1.5'], 'Invalid week reference "1.5"'],
    [['--week', '2026-02-30'], 'Invalid week reference "2026-02-30"'],
    [['--week', '2026-02-09T10:00Z'], 'Invalid week reference'],
    [['--date', '2026-01-20', '--week', '2026-02-09'], 'either --date or --week'],
    [['--no-save'], '--no-save'],
    [['--date', '2026-01-20', '--no-save'], '--no-save'],
    [['--week', '2026-02-09', 'extra'], 'extra'],
    [['--week', '2026-02-09', '--bogus'], '--bogus'],
  ])('rejects %j with a usage error, exit 2 and no writes (S24)', (args, diagnostic) => {
    const result = run(args);

    expect(result.status).toBe(2);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain(diagnostic);
    expect(result.stderr).toContain('Usage: npm run nutrition:analyze');
    expect(result.changed).toEqual([]);
  });

  it('saves finite averages, shares and SD for valid inputs whose sums overflow (R1-1)', () => {
    const path = join(cwd, 'data/nutrition/logs/2026-02-09_nutrition.json');
    const log = JSON.parse(readFileSync(path, 'utf-8')) as { days: { meals: object[] }[] };
    log.days = log.days.slice(0, 2).map((day) => {
      const intake = { calories: 1e308, protein_g: 1e308, carbs_g: 0, fat_g: 0, fiber_g: 0 };
      return { ...day, meals: [{ ...day.meals[0], ...intake }], totals: intake, mealCount: 1 };
    });
    writeFileSync(path, JSON.stringify(log));

    const result = run(['--week', '2026-02-09']);

    expect(result.status).toBe(0);
    const saved = readFileSync(join(cwd, REPORT), 'utf-8');
    for (const text of [result.stdout, saved]) {
      expect(text).not.toMatch(/Infinity|NaN/);
      expect(text).toContain('1e+308');
    }
    expect(saved).toContain('protein 100% · carbs 0% · fat 0%');
    expect(saved).toContain('SD 0 kcal');
  });

  it('saves the maximum finite mean for three maximum days (R2-1)', () => {
    const path = join(cwd, 'data/nutrition/logs/2026-02-09_nutrition.json');
    const log = JSON.parse(readFileSync(path, 'utf-8')) as { days: { meals: object[] }[] };
    log.days = log.days.slice(0, 3).map((day) => {
      const intake = {
        calories: Number.MAX_VALUE,
        protein_g: Number.MAX_VALUE,
        carbs_g: 0,
        fat_g: 0,
        fiber_g: 0,
      };
      return { ...day, meals: [{ ...day.meals[0], ...intake }], totals: intake, mealCount: 1 };
    });
    writeFileSync(path, JSON.stringify(log));

    const result = run(['--week', '2026-02-09']);

    expect(result.status).toBe(0);
    const saved = readFileSync(join(cwd, REPORT), 'utf-8');
    for (const text of [result.stdout, saved]) {
      expect(text).not.toMatch(/Infinity|NaN/);
      expect(text).toContain('1.7976931348623157e+308');
    }
    expect(saved).toContain('protein 100% · carbs 0% · fat 0%');
    expect(saved).toContain('SD 0 kcal');
  });

  it('saves a 100% protein share for a tiny positive protein intake (R2-2)', () => {
    const path = join(cwd, 'data/nutrition/logs/2026-02-09_nutrition.json');
    const log = JSON.parse(readFileSync(path, 'utf-8')) as { days: { meals: object[] }[] };
    log.days = log.days.slice(0, 2).map((day, index) => {
      const intake = {
        calories: 1,
        protein_g: index === 0 ? Number.MIN_VALUE : 0,
        carbs_g: 0,
        fat_g: 0,
        fiber_g: 0,
      };
      return { ...day, meals: [{ ...day.meals[0], ...intake }], totals: intake, mealCount: 1 };
    });
    writeFileSync(path, JSON.stringify(log));

    const result = run(['--week', '2026-02-09']);

    expect(result.status).toBe(0);
    const saved = readFileSync(join(cwd, REPORT), 'utf-8');
    for (const text of [result.stdout, saved]) {
      expect(text).not.toMatch(/Infinity|NaN/);
      expect(text).toContain('protein 100% · carbs 0% · fat 0%');
    }
  });

  it('documents --week, --no-save and the report path in --help', () => {
    const result = run(['--help']);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('--week <ref>');
    expect(result.stdout).toContain('--no-save');
    expect(result.stdout).toContain('reports/nutrition/<monday>_nutrition-week-report.md');
    expect(result.changed).toEqual([]);
  });
});

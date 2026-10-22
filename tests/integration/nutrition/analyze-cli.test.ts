import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

const fixtureData = resolve('tests/fixtures/nutrition/analysis/data');
const cli = resolve('src/nutrition/analyze-cli.ts');
const tsx = resolve('node_modules/tsx/dist/cli.mjs');
const subprocessTimeoutMs = 15_000;

/** Every file under `directory` with its SHA-256, so any write or new file shows up. */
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

describe('nutrition:analyze command', () => {
  let cwd: string;

  beforeEach(() => {
    cwd = mkdtempSync(join(tmpdir(), 'nutrition-analyze-cli-'));
    cpSync(fixtureData, join(cwd, 'data'), { recursive: true });
  });

  afterEach(() => {
    rmSync(cwd, { recursive: true, force: true });
  });

  function run(args: string[]) {
    const before = snapshot(cwd);
    const result = spawnSync(process.execPath, [tsx, cli, ...args], {
      cwd,
      encoding: 'utf8',
      timeout: subprocessTimeoutMs,
      env: { ...process.env, TZ: 'Europe/Warsaw', NODE_ENV: 'development', VITEST: 'false' },
    });
    expect(snapshot(cwd), 'the command must not create, change or delete any file').toEqual(before);
    return result;
  }

  it('prints a logged day compared with its target and exits 0 (S1)', () => {
    const result = run(['--date', '2026-01-20']);

    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    const out = result.stdout;
    expect(out).toContain('Nutrition · Tue 2026-01-20 · logged · 3 meals · source: Fitatu import');
    expect(out).toMatch(/Calories\s+2000 kcal\s+2100 kcal\s+-100 kcal \(-5%\)\s+on target/);
    expect(out).toMatch(/Protein\s+120\.0 g\s+150\.0 g\s+-30\.0 g \(-20%\)\s+under/);
    expect(out).toMatch(/Carbs\s+220\.0 g\s+200\.0 g\s+\+20\.0 g \(\+10%\)\s+on target/);
    expect(out).toMatch(/Fat\s+65\.0 g\s+55\.0 g\s+\+10\.0 g \(\+18%\)\s+over/);
    expect(out).toMatch(/Fiber\s+14\.0 g/);
    expect(out).toContain('Macro energy share: protein 25% · carbs 45% · fat 30%');
    expect(out).toContain(
      'Tolerance ±10% · target from data/nutrition/plans/week-2026-01-19.json · day type: training'
    );
    expect(out).not.toContain('Warnings');
  });

  it('prints intake with no target set and the stored-value warnings (S3, S9, S11b(c))', () => {
    const result = run(['--date', '2026-01-21']);

    expect(result.status).toBe(0);
    const out = result.stdout;
    expect(out).toMatch(/Calories\s+1500 kcal\s*\n/);
    expect(out).toMatch(/Fiber\s+not recorded/);
    expect(out).toContain(
      'No target set: data/nutrition/plans/week-2026-01-19.json has no entry for 2026-01-21'
    );
    expect(out).toContain('! Stored meal count 2 differs from the 3 meals; using 3');
    expect(out).toContain(
      '! Stored calories 1505 kcal differs from the meal sum 1500 kcal; using the meal sum'
    );
  });

  it('reports a missing plan file as no target set (S3)', () => {
    const result = run(['--date', '2026-02-03']);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain(
      'No target set: no nutrition plan at data/nutrition/plans/week-2026-02-02.json'
    );
  });

  it.each([
    [
      '2026-01-27',
      'Nutrition · Tue 2026-01-27 · not logged: no nutrition log at data/nutrition/logs/2026-01-26_nutrition.json (intake unknown, not zero)',
    ],
    [
      '2026-01-24',
      'Nutrition · Sat 2026-01-24 · not logged: no meal rows for this day in data/nutrition/logs/2026-01-19_nutrition.json (intake unknown, not zero)',
    ],
  ])('reports %s as not logged and exits 0 (S4)', (date, line) => {
    const result = run(['--date', date]);

    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe(line);
  });

  it.each([
    [['--date', '2026-02-30'], 'Invalid calendar date "2026-02-30"'],
    [['--date', 'foo'], 'Invalid calendar date "foo"'],
    [['--date', '2026-01-20T10:00Z'], 'Invalid calendar date "2026-01-20T10:00Z"'],
    [[], '--date is required'],
    [['--date'], '--date'],
    [['--week', 'last'], '--week'],
    [['--date', '2026-01-20', '--week', 'last'], '--week'],
    [['--date', '2026-01-20', 'extra'], 'extra'],
  ])('rejects %j with a usage error and exit 2 (S6)', (args, diagnostic) => {
    const result = run(args);

    expect(result.status).toBe(2);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain(diagnostic);
    expect(result.stderr).toContain('Usage: npm run nutrition:analyze -- --date YYYY-MM-DD');
  });

  it.each([
    ['invalid JSON', '{"weekStart": ', 'Invalid nutrition log'],
    [
      'a meal failing the schema',
      JSON.stringify({
        weekStart: '2026-01-19',
        weekEnd: '2026-01-25',
        importedAt: 'x',
        source: 'fitatu-csv',
        days: [
          {
            date: '2026-01-20',
            meals: [
              {
                date: '2026-01-20',
                mealType: 'lunch',
                name: 'x',
                calories: '450',
                protein_g: 1,
                carbs_g: 1,
                fat_g: 1,
              },
            ],
            totals: { calories: 450, protein_g: 1, carbs_g: 1, fat_g: 1 },
            mealCount: 1,
          },
        ],
        averages: { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
        totalMeals: 1,
      }),
      'days[0].meals[0].calories',
    ],
  ])(
    'rejects a nutrition log with %s, exits 1 and leaves every file unchanged (S11)',
    (_label, content, diagnostic) => {
      const logPath = join(cwd, 'data/nutrition/logs/2026-01-19_nutrition.json');
      writeFileSync(logPath, content);

      const result = run(['--date', '2026-01-20']);

      expect(result.status).toBe(1);
      expect(result.stdout).toBe('');
      expect(result.stderr).toContain(logPath);
      expect(result.stderr).toContain(diagnostic);
    }
  );

  it('rejects a log whose meal date contradicts its day, exits 1 (S11b(b))', () => {
    const logPath = join(cwd, 'data/nutrition/logs/2026-01-19_nutrition.json');
    const log = JSON.parse(readFileSync(logPath, 'utf8')) as {
      days: Array<{ meals: Array<{ date: string }> }>;
    };
    log.days[0].meals[1].date = '2026-01-21';
    writeFileSync(logPath, JSON.stringify(log));

    const result = run(['--date', '2026-01-20']);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain(logPath);
    expect(result.stderr).toContain('days[0].meals[1].date');
  });

  it('rejects a plan with a duplicate date, exits 1 (S12)', () => {
    const planPath = join(cwd, 'data/nutrition/plans/week-2026-01-19.json');
    const nutrition = { target_kcal: 2000, protein_g: 1, carbs_g: 1, fat_g: 1 };
    writeFileSync(
      planPath,
      JSON.stringify({
        week_start_date: '2026-01-19',
        daily_plans: [
          { date: '2026-01-20', nutrition },
          { date: '2026-01-20', nutrition },
        ],
      })
    );

    const result = run(['--date', '2026-01-20']);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain(planPath);
    expect(result.stderr).toContain('daily_plans[1].date');
  });

  it('prints usage with --help and exits 0', () => {
    const result = run(['--help']);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Usage: npm run nutrition:analyze -- --date YYYY-MM-DD');
    expect(result.stderr).toBe('');
  });
});

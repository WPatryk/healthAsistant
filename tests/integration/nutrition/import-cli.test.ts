import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const fixtureDirectory = resolve('tests/fixtures/nutrition/validation');
const nutritionFixtureDirectory = resolve('tests/fixtures/nutrition');
const cli = resolve('src/nutrition/import-cli.ts');
const tsx = resolve('node_modules/tsx/dist/cli.mjs');
const previousIntake = '{"source":"previous synthetic intake","totalMeals":7}\n';
const subprocessTimeoutMs = 10_000;

describe('nutrition import command', () => {
  let directory: string;
  let outputPath: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'nutrition-cli-test-'));
    const logs = join(directory, 'data/nutrition/logs');
    mkdirSync(logs, { recursive: true });
    outputPath = join(logs, '2026-01-19_nutrition.json');
    writeFileSync(outputPath, previousIntake);
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  function runImport(fixture: string, extraArgs: string[] = ['--date', '2026-01-20']) {
    const fixturePath =
      fixture.includes('/') || fixture.includes('\\')
        ? resolve(fixture)
        : resolve(fixtureDirectory, fixture);
    return spawnSync(process.execPath, [tsx, cli, '--file', fixturePath, ...extraArgs], {
      cwd: directory,
      encoding: 'utf8',
      timeout: subprocessTimeoutMs,
      env: { ...process.env, NODE_ENV: 'development', VITEST: 'false' },
    });
  }

  it('preserves stored intake when the selected week is absent', () => {
    const result = runImport('absent.csv');

    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).toContain(
      'No valid entries for selected week 2026-01-19 to 2026-01-25'
    );
    expect(result.stdout + result.stderr).toContain('Check --date/--week or export that week');
    expect(readFileSync(outputPath)).toEqual(Buffer.from(previousIntake));
  });

  it('selects and saves valid intake with zero and comma decimals', () => {
    const result = runImport('valid.csv');

    expect(result.status).toBe(0);
    const stored = JSON.parse(readFileSync(outputPath, 'utf8')) as Record<string, unknown>;
    expect(stored['importedAt']).toEqual(expect.any(String));
    delete stored['importedAt'];
    expect(stored).toEqual(
      JSON.parse(readFileSync(join(fixtureDirectory, 'expected-valid.json'), 'utf8'))
    );
  });

  it.each([
    ['missing-header.csv', 'Missing required numeric column: Kalorie / Calories / kcal'],
    ['malformed.csv', 'Invalid numeric value: "450kcal"'],
    ['fully-rejected-selection.csv', 'No valid entries for selected week 2026-01-19'],
  ])('preserves stored intake after rejecting %s', (fixture, diagnostic) => {
    const result = runImport(fixture);

    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).toContain(diagnostic);
    expect(readFileSync(outputPath)).toEqual(Buffer.from(previousIntake));
  });

  it('skips invalid rows and persists only valid selected intake', () => {
    const result = runImport('mixed.csv');

    expect(result.status).toBe(0);
    expect(result.stdout + result.stderr).toContain('Entries skipped: 1');
    expect(result.stdout + result.stderr).toContain('Row 4: Invalid numeric value: "BAD"');
    const stored = JSON.parse(readFileSync(outputPath, 'utf8')) as Record<string, unknown>;
    delete stored['importedAt'];
    expect(stored).toEqual(
      JSON.parse(readFileSync(join(fixtureDirectory, 'expected-valid.json'), 'utf8'))
    );
  });

  it.each(['Kalorie', 'Białko (g)', 'Węglowodany (g)', 'Tłuszcz (g)'])(
    'rejects a missing required %s header before saving',
    (header) => {
      const rows = readFileSync(join(fixtureDirectory, 'valid.csv'), 'utf8')
        .trim()
        .split('\n')
        .map((row) => row.split(';'));
      const column = rows[0].indexOf(header);
      const inputPath = join(directory, 'missing-column.csv');
      writeFileSync(
        inputPath,
        rows.map((row) => row.filter((_, index) => index !== column).join(';')).join('\n')
      );

      const result = runImport(inputPath);

      expect(result.status).toBe(1);
      expect(result.stdout + result.stderr).toContain(`Missing required numeric column: ${header}`);
      expect(readFileSync(outputPath)).toEqual(Buffer.from(previousIntake));
    }
  );

  it.each([
    ['450kcal', '15', '65', '12'],
    ['450', '', '65', '12'],
    ['450', '15', '1,2,3', '12'],
    ['450', '15', '65', 'NaN'],
  ])('rejects malformed required intake %s/%s/%s/%s', (...values) => {
    const inputPath = join(directory, 'invalid-number.csv');
    writeFileSync(
      inputPath,
      `Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g)\n20.01.2026;Obiad;Invalid;${values.join(';')}`
    );

    const result = runImport(inputPath);

    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).toContain('Row 2: Invalid numeric value:');
    expect(result.stdout + result.stderr).toContain('Entries skipped: 1');
    expect(readFileSync(outputPath)).toEqual(Buffer.from(previousIntake));
  });

  it('imports every represented week by default and avoids empty gap files', () => {
    const multiWeekFixture = join(nutritionFixtureDirectory, 'multi-week.csv');
    const result = runImport(multiWeekFixture, []);

    expect(result.status).toBe(0);

    const logsDir = join(directory, 'data/nutrition/logs');
    const weekOnePath = join(logsDir, '2026-01-19_nutrition.json');
    const weekTwoPath = join(logsDir, '2026-02-09_nutrition.json');
    const gapWeek1Path = join(logsDir, '2026-01-26_nutrition.json');
    const gapWeek2Path = join(logsDir, '2026-02-02_nutrition.json');

    // Both represented weeks must be saved
    expect(existsSync(weekOnePath)).toBe(true);
    expect(existsSync(weekTwoPath)).toBe(true);

    // No empty gap files
    expect(existsSync(gapWeek1Path)).toBe(false);
    expect(existsSync(gapWeek2Path)).toBe(false);

    // Verify pinned exact meals and values in week 1 (2026-01-19 to 2026-01-25)
    const week1Data = JSON.parse(readFileSync(weekOnePath, 'utf8')) as Record<string, unknown>;
    expect(week1Data['weekStart']).toBe('2026-01-19');
    expect(week1Data['weekEnd']).toBe('2026-01-25');
    expect(week1Data['totalMeals']).toBe(2);
    const week1Days = week1Data['days'] as Array<{ date: string; meals: Array<{ name: string }> }>;
    expect(week1Days).toHaveLength(2);
    expect(week1Days[0].date).toBe('2026-01-20');
    expect(week1Days[0].meals[0].name).toBe('Oatmeal');
    expect(week1Days[1].date).toBe('2026-01-25');
    expect(week1Days[1].meals[0].name).toBe('Sunday Salmon');

    // Verify pinned exact meals and values in week 2 (2026-02-09 to 2026-02-15)
    const week2Data = JSON.parse(readFileSync(weekTwoPath, 'utf8')) as Record<string, unknown>;
    expect(week2Data['weekStart']).toBe('2026-02-09');
    expect(week2Data['weekEnd']).toBe('2026-02-15');
    expect(week2Data['totalMeals']).toBe(2);
    const week2Days = week2Data['days'] as Array<{ date: string; meals: Array<{ name: string }> }>;
    expect(week2Days).toHaveLength(2);
    expect(week2Days[0].date).toBe('2026-02-09');
    expect(week2Days[0].meals[0].name).toBe('Eggs and Toast');
    expect(week2Days[1].date).toBe('2026-02-10');
    expect(week2Days[1].meals[0].name).toBe('Chicken and Rice');
  });

  it('limits explicit week selection to the requested week and reports excluded valid entries', () => {
    const multiWeekFixture = join(nutritionFixtureDirectory, 'multi-week.csv');
    const result = runImport(multiWeekFixture, ['--date', '2026-01-20']);

    expect(result.status).toBe(0);

    const logsDir = join(directory, 'data/nutrition/logs');
    const weekOnePath = join(logsDir, '2026-01-19_nutrition.json');
    const weekTwoPath = join(logsDir, '2026-02-09_nutrition.json');

    // Only selected week must be saved
    expect(existsSync(weekOnePath)).toBe(true);
    expect(existsSync(weekTwoPath)).toBe(false);

    // Must clearly report valid entries excluded by selection
    const output = result.stdout + result.stderr;
    expect(output).toContain('Excluded by selection: 2');
  });
});

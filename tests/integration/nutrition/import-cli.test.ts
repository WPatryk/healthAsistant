import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const fixtureDirectory = resolve('tests/fixtures/nutrition/validation');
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

  function runImport(fixture: string) {
    return spawnSync(
      process.execPath,
      [tsx, cli, '--file', resolve(fixtureDirectory, fixture), '--date', '2026-01-20'],
      {
        cwd: directory,
        encoding: 'utf8',
        timeout: subprocessTimeoutMs,
        env: { ...process.env, NODE_ENV: 'development', VITEST: 'false' },
      }
    );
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
});

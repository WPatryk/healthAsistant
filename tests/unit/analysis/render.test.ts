/**
 * Facade tests for text rendering and error mapping (NI-01).
 * Display rounding (A1): kcal as integers, grams to 1 decimal, percentages as integers.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  AnalysisError,
  analyzeDay,
  exitCodeFor,
  httpStatusFor,
  render,
} from '../../../src/analysis/index.js';

const fixtureData = resolve('tests/fixtures/nutrition/analysis/data');

describe('render (text)', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'analysis-render-'));
    cpSync(fixtureData, join(root, 'data'), { recursive: true });
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('renders a logged day with a target as a table with rounded values', async () => {
    expect(render(await analyzeDay('2026-01-20', { root }))).toBe(
      [
        'Nutrition · Tue 2026-01-20 · logged · 3 meals · source: Fitatu import',
        '',
        '  Nutrient  Intake     Target     Difference       Status',
        '  Calories  2000 kcal  2100 kcal  -100 kcal (-5%)  on target',
        '  Protein   120.0 g    150.0 g    -30.0 g (-20%)   under',
        '  Carbs     220.0 g    200.0 g    +20.0 g (+10%)   on target',
        '  Fat       65.0 g     55.0 g     +10.0 g (+18%)   over',
        '  Fiber     14.0 g',
        '',
        '  Macro energy share: protein 25% · carbs 45% · fat 30% (of 4P+4C+9F energy, not of total kcal)',
        '  Tolerance ±10% · target from data/nutrition/plans/week-2026-01-19.json · day type: training',
        '',
      ].join('\n')
    );
  });

  it('renders intake only, the no-target reason and the warnings', async () => {
    expect(render(await analyzeDay('2026-01-21', { root }))).toBe(
      [
        'Nutrition · Wed 2026-01-21 · logged · 3 meals · source: Fitatu import',
        '',
        '  Nutrient  Intake',
        '  Calories  1500 kcal',
        '  Protein   90.0 g',
        '  Carbs     150.0 g',
        '  Fat       50.0 g',
        '  Fiber     not recorded',
        '',
        '  Macro energy share: protein 26% · carbs 43% · fat 32% (of 4P+4C+9F energy, not of total kcal)',
        '  No target set: data/nutrition/plans/week-2026-01-19.json has no entry for 2026-01-21',
        '',
        'Warnings:',
        '  ! Stored meal count 2 differs from the 3 meals; using 3',
        '  ! Stored calories 1505 kcal differs from the meal sum 1500 kcal; using the meal sum',
        '',
      ].join('\n')
    );
  });

  it('renders a zero difference without a sign and a zero target without a percentage', async () => {
    writeFileSync(
      join(root, 'data/nutrition/plans/week-2026-01-19.json'),
      JSON.stringify({
        week_start_date: '2026-01-19',
        daily_plans: [
          {
            date: '2026-01-22',
            nutrition: { target_kcal: 1000, protein_g: 60.5, carbs_g: 110, fat_g: 0 },
          },
        ],
      })
    );

    const text = render(await analyzeDay('2026-01-22', { root }));

    expect(text).toContain('  Calories  1000 kcal  1000 kcal  0 kcal (0%)    on target\n');
    expect(text).toContain('  Protein   60.5 g     60.5 g     0.0 g (0%)     on target\n');
    expect(text).toContain('  Fat       35.0 g     0.0 g      +35.0 g (n/a)  over\n');
    expect(text).toContain('  Fiber     6.0 g\n');
    expect(text).toContain(
      '  Tolerance ±10% · target from data/nutrition/plans/week-2026-01-19.json\n'
    );
  });

  it('renders a missing plan file as no target set', async () => {
    expect(render(await analyzeDay('2026-02-03', { root }))).toContain(
      '\n  No target set: no nutrition plan at data/nutrition/plans/week-2026-02-02.json\n'
    );
  });

  it('renders a one-meal day in the singular', async () => {
    expect(render(await analyzeDay('2026-02-03', { root }))).toContain(
      'Nutrition · Tue 2026-02-03 · logged · 1 meal · source: Fitatu import\n'
    );
  });

  it.each([
    [
      '2026-01-27',
      'Nutrition · Tue 2026-01-27 · not logged: no nutrition log at data/nutrition/logs/2026-01-26_nutrition.json (intake unknown, not zero)\n',
    ],
    [
      '2026-01-23',
      'Nutrition · Fri 2026-01-23 · not logged: no meal rows for this day in data/nutrition/logs/2026-01-19_nutrition.json (intake unknown, not zero)\n',
    ],
  ])('renders %s as not logged, never as zero', async (date, line) => {
    expect(render(await analyzeDay(date, { root }))).toBe(line);
  });
});

describe('error mapping', () => {
  it.each([
    [new AnalysisError('invalid_input', 'bad date'), 2, 400],
    [
      new AnalysisError('invalid_file', 'broken', { fileType: 'nutrition_log', path: '/x' }),
      1,
      500,
    ],
    [new AnalysisError('io', 'locked'), 1, 500],
    [new Error('unexpected'), 1, 500],
    ['not an error', 1, 500],
  ])('maps %s to exit %d and HTTP %d', (error, exitCode, status) => {
    expect(exitCodeFor(error)).toBe(exitCode);
    expect(httpStatusFor(error)).toBe(status);
  });
});

/**
 * Rendering of the training comparison (NI-03): coverage, unknown values, mismatch wording,
 * the footer sources and the absence of energy, score and advice output (ADR 0003, ADR 0005).
 * Inputs are built through the facade from a temporary data root.
 */

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { analyzeWeek, compareTraining, render } from '../../../src/analysis/index.js';

const fixtureData = resolve('tests/fixtures/nutrition/weekly/data');
const originalTz = process.env.TZ;
const WEEK = '2026-03-23';
const GENERATED = new Date('2026-03-30T08:30:00.000Z');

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

const target = { target_kcal: 2000, protein_g: 150, carbs_g: 200, fat_g: 60 };

describe('training comparison rendering', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'render-training-'));
    cpSync(fixtureData, join(root, 'data'), { recursive: true });
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  const put = (relative: string, content: object): void => {
    const path = join(root, relative);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify(content));
  };

  function withTraining(): void {
    put(`data/nutrition/plans/week-${WEEK}.json`, {
      week_start_date: WEEK,
      daily_plans: [
        {
          date: '2026-03-23',
          nutrition: target,
          training: { sessions: [{}], total_duration_min: 60.4 },
        },
        { date: '2026-03-24', nutrition: target, training: { sessions: [{}, {}] } },
        { date: '2026-03-26', nutrition: target, training: { sessions: [] } },
        { date: '2026-03-29', nutrition: target },
      ],
    });
    put(`data/training/analysis/${WEEK}_activities.json`, {
      week_start: WEEK,
      activities: [
        {
          id: 123,
          start_date_local: '2026-03-24T07:00:00',
          type: 'Run',
          moving_time: 3600,
          icu_training_load: 50,
        },
        {
          id: 'b',
          start_date_local: '2026-03-24T18:00:00',
          type: 'Ride',
          moving_time: null,
          icu_training_load: 70,
        },
        { id: 'c', start_date_local: '2026-03-25T07:00:00', type: 'Run' },
        { id: 'd', start_date_local: '2026-03-29T23:30:00', type: 'Run' },
      ],
    });
  }

  /** The training-table row of `date`: the last line that starts with it. */
  const rowFor = (text: string, date: string): string => {
    const rows = text.split('\n').filter((line) => new RegExp(`^ {2}\\w{3} ${date} `).test(line));
    if (rows.length === 0) throw new Error(`no row for ${date}`);
    return rows[rows.length - 1];
  };

  it('prints the nutrition sections, then the training table, then the sources', async () => {
    withTraining();
    const text = render(await compareTraining(WEEK, { root }));

    expect(text.indexOf('Nutrition week 2026-03-23 to 2026-03-29')).toBe(0);
    expect(text.indexOf('Observations')).toBeLessThan(
      text.indexOf('Training: planned versus recorded')
    );
    expect(text.indexOf('Training: planned versus recorded')).toBeLessThan(
      text.indexOf('Sources:')
    );
    expect(text).toContain(
      'Sources: data/nutrition/logs/2026-03-23_nutrition.json, data/nutrition/plans/week-2026-03-23.json, data/nutrition/logs/2026-03-16_nutrition.json, data/training/analysis/2026-03-23_activities.json'
    );
  });

  it('shows coverage as "N of M activities" and unknown values as unknown', async () => {
    withTraining();
    const text = render(await compareTraining(WEEK, { root }));

    expect(text).toMatch(
      /Tue 2026-03-24 .* 2 +60 \(1 of 2 activities\) +120 \(2 of 2 activities\)/
    );
    expect(text).toMatch(
      /Wed 2026-03-25 .* 1 +unknown \(0 of 1 activity\) +unknown \(0 of 1 activity\)/
    );
    expect(text).toMatch(/Mon 2026-03-23 .* 1 +60 +0 +0 +0 +planned, not recorded/);
    expect(text).toMatch(/Tue 2026-03-24 .* 2 +unknown +2 /);
  });

  it('states every mismatch in words, and a missing plan entry', async () => {
    withTraining();
    const text = render(await compareTraining(WEEK, { root }));

    expect(rowFor(text, '2026-03-25')).toContain('no plan entry');
    expect(rowFor(text, '2026-03-25')).toContain('recorded, not planned');
    expect(rowFor(text, '2026-03-26')).toContain('0 ');
    expect(rowFor(text, '2026-03-29')).toContain('unknown (plan entry states no sessions)');
    expect(text).toContain('planned, not recorded');
  });

  it('shows "no target set" next to the training of a logged day without a target', async () => {
    withTraining();
    rmPlan();
    const text = render(await compareTraining(WEEK, { root }));

    expect(rowFor(text, '2026-03-29')).toContain('no target set');
    expect(rowFor(text, '2026-03-29')).toContain('no plan file');
    expect(rowFor(text, '2026-03-29')).toContain('recorded, not planned');

    function rmPlan(): void {
      rmSync(join(root, `data/nutrition/plans/week-${WEEK}.json`));
    }
  });

  it('prints no training data distinctly from known zeros', async () => {
    const none = render(await compareTraining(WEEK, { root }));
    put(`data/training/analysis/${WEEK}_activities.json`, { week_start: WEEK, activities: [] });
    const empty = render(await compareTraining(WEEK, { root }));

    expect(none).toContain(
      'No training data: no activities file at data/training/analysis/2026-03-23_activities.json (recorded training unknown, not zero)'
    );
    expect(none).not.toContain('Planned sessions');
    expect(empty).toContain('Planned sessions');
    expect(empty).not.toContain('No training data');
    expect(none).toContain('Sources: data/nutrition/logs/2026-03-23_nutrition.json');
  });

  it('renders the markdown report with a table, the generation time and the activities source', async () => {
    withTraining();
    const markdown = render(await compareTraining(WEEK, { root }), 'markdown', {
      generatedAt: GENERATED,
    });

    expect(
      markdown.startsWith('# Nutrition week 2026-03-23 to 2026-03-29 · 1 of 7 days logged\n')
    ).toBe(true);
    expect(markdown).toContain('## Training: planned versus recorded');
    expect(markdown).toContain(
      '| Date | Nutrition | Planned sessions | Planned min | Activities | Moving min | Training load | Mismatch |'
    );
    expect(markdown).toContain('- Sources: ');
    expect(markdown).toContain('data/training/analysis/2026-03-23_activities.json');
    expect(markdown.endsWith('- Generated: 2026-03-30T08:30:00.000Z\n')).toBe(true);
  });

  it('keeps the nutrition-only week rendering free of training', async () => {
    withTraining();
    const text = render(await analyzeWeek(WEEK, { root }));

    expect(text).not.toContain('Training');
    expect(text).not.toContain('activities');
  });

  it('shows the training section for a week with no logged days', async () => {
    withTraining();
    rmSync(join(root, 'data/nutrition/logs/2026-03-23_nutrition.json'));
    const text = render(await compareTraining(WEEK, { root }));

    expect(text).toContain('Nutrition week 2026-03-23 to 2026-03-29 · no logged days');
    expect(text).toContain('Training: planned versus recorded');
  });

  it('contains no energy-expenditure, net-energy, fueling, score or advice wording (ADR 0003, ADR 0005)', async () => {
    withTraining();
    const comparison = await compareTraining(WEEK, { root });
    for (const text of [
      render(comparison),
      render(comparison, 'markdown', { generatedAt: GENERATED }),
    ]) {
      expect(text).not.toMatch(
        /burn|expenditure|net (energy|calories)|energy balance|\bBMR\b|fuel|\bscore\b|recommend|should|advice|deficit|surplus/i
      );
      // The existing dietary lines remain.
      expect(text).toMatch(/Calories/);
      expect(text).toMatch(/\d+ kcal/);
    }
  });
});

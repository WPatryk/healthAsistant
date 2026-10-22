/**
 * Rendering tests for week analyses (NI-02). The S14 documents are pinned line by line;
 * every number in them was checked by hand against tests/fixtures/nutrition/weekly.
 */

import { afterAll, beforeAll, beforeEach, afterEach, describe, expect, it } from 'vitest';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { analyzeWeek, render } from '../../../src/analysis/index.js';

const fixtureData = resolve('tests/fixtures/nutrition/weekly/data');
const generatedAt = new Date('2026-02-16T08:30:00.000Z');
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

const S14_MARKDOWN = [
  '# Nutrition week 2026-02-09 to 2026-02-15 · 5 of 7 days logged',
  '',
  '| Date | Logged | Meals | Calories | Protein | Carbs | Fat | Fiber | Status |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  '| Mon 2026-02-09 | yes | 2 | 2000 kcal | 150.0 g | 200.0 g | 60.0 g | 8.0 g | calories on target, protein on target, carbs on target, fat on target |',
  '| Tue 2026-02-10 | yes | 2 | 1500 kcal | 100.0 g | 150.0 g | 50.0 g | not recorded | calories under, protein under, carbs under, fat under |',
  '| Wed 2026-02-11 | yes | 2 | 2400 kcal | 150.0 g | 300.0 g | 80.0 g | 12.0 g | calories over, protein on target, carbs over, fat over |',
  '| Thu 2026-02-12 | no | - | - | - | - | - | - | not logged (no meal rows) |',
  '| Fri 2026-02-13 | yes | 2 | 2100 kcal | 120.0 g | 250.0 g | 70.0 g | not recorded | calories on target, protein under, carbs over, fat over |',
  '| Sat 2026-02-14 | no | - | - | - | - | - | - | not logged (no meal rows) |',
  '| Sun 2026-02-15 | yes | 2 | 1800 kcal | 90.0 g | 200.0 g | 60.0 g | 5.0 g | no target set |',
  '',
  '## Averages over 5 logged days',
  '',
  '| Nutrient | Average |',
  '| --- | --- |',
  '| Calories | 1960 kcal |',
  '| Protein | 122.0 g |',
  '| Carbs | 220.0 g |',
  '| Fat | 64.0 g |',
  '',
  'Macro energy share (pooled over the logged days): protein 25% · carbs 45% · fat 30% (of 4P+4C+9F energy, not of total kcal)',
  '',
  'Fiber recorded on 3 of 5 logged days',
  '',
  '## Status counts (4 days with a target)',
  '',
  '| Nutrient | Under | On target | Over | Compared |',
  '| --- | --- | --- | --- | --- |',
  '| Calories | 1 | 2 | 1 | 4 |',
  '| Protein | 2 | 2 | 0 | 4 |',
  '| Carbs | 1 | 1 | 2 | 4 |',
  '| Fat | 1 | 1 | 2 | 4 |',
  '',
  'Calorie spread over the logged days: min 1500 kcal · max 2400 kcal · SD 301 kcal',
  '',
  'Best day (calories closest to target): Mon 2026-02-09 · worst day (furthest from target): Tue 2026-02-10',
  '',
  '## Previous week (starting 2026-02-02)',
  '',
  "Logged days: 1 previous week · 5 this week. Change = this week's average − the previous week's average.",
  '',
  '| Nutrient | This week | Previous week | Change |',
  '| --- | --- | --- | --- |',
  '| Calories | 1960 kcal | 450 kcal | +1510 kcal |',
  '| Protein | 122.0 g | 25.0 g | +97.0 g |',
  '| Carbs | 220.0 g | 50.0 g | +170.0 g |',
  '| Fat | 64.0 g | 15.0 g | +49.0 g |',
  '',
  '## Observations',
  '',
  '- Calories under target on 1 of 4 compared days',
  '- Calories over target on 1 of 4 compared days',
  '- Protein under target on 2 of 4 compared days',
  '- Carbs under target on 1 of 4 compared days',
  '- Carbs over target on 2 of 4 compared days',
  '- Fat under target on 1 of 4 compared days',
  '- Fat over target on 2 of 4 compared days',
  '- Not logged: 2026-02-12, 2026-02-14 (intake unknown, not zero)',
  '- Stored totals differ from the meal sums on: 2026-02-13',
  '',
  '## Warnings',
  '',
  '- 2026-02-13: Stored calories 2110 kcal differs from the meal sum 2100 kcal; using the meal sum',
  '',
  '---',
  '',
  '- Sources: data/nutrition/logs/2026-02-09_nutrition.json, data/nutrition/plans/week-2026-02-09.json, data/nutrition/logs/2026-02-02_nutrition.json',
  '- Tolerance: ±10% of target; the boundary counts as on target',
  '- Generated: 2026-02-16T08:30:00.000Z',
];

const S14_TEXT = [
  'Nutrition week 2026-02-09 to 2026-02-15 · 5 of 7 days logged',
  '',
  '  Date            Logged  Meals  Calories   Protein  Carbs    Fat     Fiber         Status',
  '  Mon 2026-02-09  yes     2      2000 kcal  150.0 g  200.0 g  60.0 g  8.0 g         calories on target, protein on target, carbs on target, fat on target',
  '  Tue 2026-02-10  yes     2      1500 kcal  100.0 g  150.0 g  50.0 g  not recorded  calories under, protein under, carbs under, fat under',
  '  Wed 2026-02-11  yes     2      2400 kcal  150.0 g  300.0 g  80.0 g  12.0 g        calories over, protein on target, carbs over, fat over',
  '  Thu 2026-02-12  no      -      -          -        -        -       -             not logged (no meal rows)',
  '  Fri 2026-02-13  yes     2      2100 kcal  120.0 g  250.0 g  70.0 g  not recorded  calories on target, protein under, carbs over, fat over',
  '  Sat 2026-02-14  no      -      -          -        -        -       -             not logged (no meal rows)',
  '  Sun 2026-02-15  yes     2      1800 kcal  90.0 g   200.0 g  60.0 g  5.0 g         no target set',
  '',
  'Averages over 5 logged days',
  '  Nutrient  Average',
  '  Calories  1960 kcal',
  '  Protein   122.0 g',
  '  Carbs     220.0 g',
  '  Fat       64.0 g',
  '',
  'Macro energy share (pooled over the logged days): protein 25% · carbs 45% · fat 30% (of 4P+4C+9F energy, not of total kcal)',
  '',
  'Fiber recorded on 3 of 5 logged days',
  '',
  'Status counts (4 days with a target)',
  '  Nutrient  Under  On target  Over  Compared',
  '  Calories  1      2          1     4',
  '  Protein   2      2          0     4',
  '  Carbs     1      1          2     4',
  '  Fat       1      1          2     4',
  '',
  'Calorie spread over the logged days: min 1500 kcal · max 2400 kcal · SD 301 kcal',
  '',
  'Best day (calories closest to target): Mon 2026-02-09 · worst day (furthest from target): Tue 2026-02-10',
  '',
  'Previous week (starting 2026-02-02)',
  "Logged days: 1 previous week · 5 this week. Change = this week's average − the previous week's average.",
  '',
  '  Nutrient  This week  Previous week  Change',
  '  Calories  1960 kcal  450 kcal       +1510 kcal',
  '  Protein   122.0 g    25.0 g         +97.0 g',
  '  Carbs     220.0 g    50.0 g         +170.0 g',
  '  Fat       64.0 g     15.0 g         +49.0 g',
  '',
  'Observations',
  '  - Calories under target on 1 of 4 compared days',
  '  - Calories over target on 1 of 4 compared days',
  '  - Protein under target on 2 of 4 compared days',
  '  - Carbs under target on 1 of 4 compared days',
  '  - Carbs over target on 2 of 4 compared days',
  '  - Fat under target on 1 of 4 compared days',
  '  - Fat over target on 2 of 4 compared days',
  '  - Not logged: 2026-02-12, 2026-02-14 (intake unknown, not zero)',
  '  - Stored totals differ from the meal sums on: 2026-02-13',
  '',
  'Warnings',
  '  - 2026-02-13: Stored calories 2110 kcal differs from the meal sum 2100 kcal; using the meal sum',
  '',
  'Sources: data/nutrition/logs/2026-02-09_nutrition.json, data/nutrition/plans/week-2026-02-09.json, data/nutrition/logs/2026-02-02_nutrition.json',
  'Tolerance: ±10% of target; the boundary counts as on target',
];

describe('render (week)', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'render-week-'));
    cpSync(fixtureData, join(root, 'data'), { recursive: true });
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('renders the S14 partial week as the markdown report of CONTRACTS §4', async () => {
    const week = await analyzeWeek('2026-02-09', { root });

    expect(render(week, 'markdown', { generatedAt })).toBe(`${S14_MARKDOWN.join('\n')}\n`);
  });

  it('renders the S14 partial week as terminal text without a timestamp', async () => {
    const week = await analyzeWeek('2026-02-09', { root });

    expect(render(week, 'text')).toBe(`${S14_TEXT.join('\n')}\n`);
    expect(render(week)).toBe(render(week, 'text'));
  });

  it('shows "Previous week unavailable" with its reason (S16)', async () => {
    const missing = render(await analyzeWeek('2026-02-02', { root }), 'markdown', { generatedAt });
    const empty = render(await analyzeWeek('2026-02-23', { root }), 'markdown', { generatedAt });

    expect(missing).toContain('## Previous week (starting 2026-01-26)');
    expect(missing).toContain(
      'Unavailable: no nutrition log at data/nutrition/logs/2026-01-26_nutrition.json'
    );
    expect(empty).toContain(
      'Unavailable: no logged days in data/nutrition/logs/2026-02-16_nutrition.json'
    );
  });

  it('shows both logged-day counts and the changes for a partial previous week (S17)', async () => {
    const markdown = render(await analyzeWeek('2026-02-09', { root }), 'markdown', { generatedAt });

    expect(markdown).toContain('Logged days: 1 previous week · 5 this week.');
    expect(markdown).toContain('| Calories | 1960 kcal | 450 kcal | +1510 kcal |');
  });

  it('says there is no best or worst day when no day has a target', async () => {
    const markdown = render(await analyzeWeek('2026-02-23', { root }), 'markdown', { generatedAt });

    expect(markdown).toContain('Best and worst day: not available (no logged day has a target)');
    expect(markdown).toContain('## Status counts (0 days with a target)');
  });

  it('renders a week with no logged days with its reason and no statistics (S15)', async () => {
    const markdown = render(await analyzeWeek('2026-03-09', { root }), 'markdown', { generatedAt });

    expect(markdown).toContain('# Nutrition week 2026-03-09 to 2026-03-15 · no logged days');
    expect(markdown).toContain(
      'No logged days: no nutrition log at data/nutrition/logs/2026-03-09_nutrition.json (intake unknown, not zero)'
    );
    expect(markdown).not.toContain('## Averages');
  });

  it('refuses markdown for a day and unknown formats', async () => {
    const week = await analyzeWeek('2026-02-09', { root });

    expect(() => render(week.days[0] as never, 'markdown' as never)).toThrow(
      /Unsupported render format/
    );
    expect(() => render(week, 'html' as never)).toThrow(/Unsupported render format/);
  });
});

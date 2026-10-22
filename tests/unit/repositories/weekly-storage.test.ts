import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'fs';
import { createHash } from 'crypto';
import { tmpdir } from 'os';
import { join } from 'path';
import {
  assertWeekPublication,
  getWeekDataPaths,
  hasWeekData,
  loadActivitiesData,
  loadWellnessData,
  loadEventsData,
  saveActivitiesData,
  saveWellnessData,
  saveEventsData,
} from '../../../src/repositories/weekly-storage.js';
import fixture from '../../fixtures/intervals/weekly-storage.json';

describe('weekly storage reads', () => {
  let output: string;

  beforeEach(() => {
    output = mkdtempSync(join(tmpdir(), 'weekly-storage-'));
  });

  afterEach(() => {
    rmSync(output, { recursive: true, force: true });
  });

  it('keeps the established default and custom weekly paths', () => {
    expect(getWeekDataPaths('2026-01-12')).toEqual({
      wellness: join('data/health/wellness', '2026-01-12_wellness.json'),
      activities: join('data/training/analysis', '2026-01-12_activities.json'),
      events: join('data/training/analysis', '2026-01-12_events.json'),
    });
    expect(getWeekDataPaths('2026-01-12', output)).toEqual({
      wellness: join(output, '2026-01-12_wellness.json'),
      activities: join(output, '2026-01-12_activities.json'),
      events: join(output, '2026-01-12_events.json'),
    });
  });

  it('writes envelopes that keep counts and collections together', async () => {
    saveActivitiesData(fixture.activities, '2026-01-12', output);
    saveWellnessData(fixture.wellness, '2026-01-12', output);
    saveEventsData(fixture.events, '2026-01-12', output);
    for (const [kind, count] of [
      ['activities', 2],
      ['wellness', 2],
      ['events', 1],
    ] as const) {
      const content: unknown = JSON.parse(
        readFileSync(join(output, `2026-01-12_${kind}.json`), 'utf8')
      );
      expect(content).toMatchObject({ week_start: '2026-01-12', count });
    }
    expect((await loadActivitiesData(join(output, '2026-01-12_activities.json')))[1]).toMatchObject(
      {
        id: 'storage-ride',
        moving_time: 7200,
        icu_training_load: 120,
      }
    );
    expect((await loadWellnessData(join(output, '2026-01-12_wellness.json')))[0]).toMatchObject({
      id: '2026-01-12',
      hrvRMSSD: 60,
    });
    expect((await loadEventsData(join(output, '2026-01-12_events.json')))[0]).toMatchObject({
      id: 'storage-plan',
      start_date_local: '2026-01-12T10:00:00',
    });
  });

  it('reuses only weeks with all three filenames, including valid empty weeks', async () => {
    saveActivitiesData([], '2026-01-12', output);
    saveWellnessData([], '2026-01-12', output);
    expect(hasWeekData('2026-01-12', output)).toBe(false);
    saveEventsData([], '2026-01-12', output);
    expect(hasWeekData('2026-01-12', output)).toBe(true);
    expect(await loadActivitiesData(join(output, '2026-01-12_activities.json'))).toEqual([]);
    expect(await loadWellnessData(join(output, '2026-01-12_wellness.json'))).toEqual([]);
    expect(await loadEventsData(join(output, '2026-01-12_events.json'))).toEqual([]);
  });

  it.each([
    ['wellness', 'invalid'],
    ['activities', 'invalid'],
    ['events', 'invalid'],
    ['wellness', 'missing'],
    ['activities', 'missing'],
    ['events', 'missing'],
  ])('does not skip a legacy week with %s %s content', (kind, failure) => {
    for (const collection of ['wellness', 'activities', 'events']) {
      copyFileSync(
        join('tests/fixtures/intervals/legacy-week', `2026-01-12_${collection}.json`),
        join(output, `2026-01-12_${collection}.json`)
      );
    }
    const file = join(output, `2026-01-12_${kind}.json`);
    if (failure === 'missing') unlinkSync(file);
    else writeFileSync(file, '{}');
    expect(hasWeekData('2026-01-12', output)).toBe(false);
  });

  describe.each([
    ['activities', loadActivitiesData],
    ['wellness', loadWellnessData],
    ['events', loadEventsData],
  ] as const)('%s collection', (kind, load) => {
    it('accepts pinned legacy envelopes without changing the file', async () => {
      const file = join(output, `2026-01-12_${kind}.json`);
      copyFileSync(join('tests/fixtures/intervals/legacy-week', `2026-01-12_${kind}.json`), file);
      const before = readFileSync(file);
      expect((await load(file))[0].id).toBe(
        kind === 'activities' ? 'storage-run' : kind === 'wellness' ? '2026-01-12' : 'storage-plan'
      );
      expect(readFileSync(file)).toEqual(before);
    });

    it('reports an absent file with its path', async () => {
      const file = join(output, `2026-01-12_${kind}.json`);
      await expect(load(file)).rejects.toThrow(`Weekly data not found: ${file}`);
    });

    it.each([
      '{broken json',
      '{}',
      'null',
      '[]',
      '{"activities":null,"wellness":false,"events":{}}',
    ])('rejects corrupt data %s instead of reporting an empty week', async (content) => {
      const file = join(output, `2026-01-12_${kind}.json`);
      writeFileSync(file, content);
      await expect(load(file)).rejects.toThrow(`Invalid weekly data: ${file}`);
      expect(readFileSync(file, 'utf8')).toBe(content);
    });
  });
});

describe('weekly storage root option (NI-03)', () => {
  let root: string;
  const week = '2026-01-12';

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'weekly-storage-root-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('splits the default layout under the root', () => {
    expect(getWeekDataPaths(week, undefined, { root })).toEqual({
      wellness: join(root, 'data/health/wellness', `${week}_wellness.json`),
      activities: join(root, 'data/training/analysis', `${week}_activities.json`),
      events: join(root, 'data/training/analysis', `${week}_events.json`),
    });
  });

  it('ignores the root when an output directory is given', () => {
    expect(getWeekDataPaths(week, 'custom', { root })).toEqual(getWeekDataPaths(week, 'custom'));
  });

  it('keeps calls without the option unchanged', () => {
    expect(getWeekDataPaths(week, undefined, {})).toEqual(getWeekDataPaths(week));
  });

  it('finds the publication marker beside the activities under the root', () => {
    const paths = getWeekDataPaths(week, undefined, { root });
    for (const file of Object.values(paths)) {
      mkdirSync(join(file, '..'), { recursive: true });
      writeFileSync(file, '{}');
    }
    const marker = join(root, 'data/training/analysis', `${week}_publication.json`);

    writeFileSync(marker, JSON.stringify({ state: 'pending' }));
    expect(() => assertWeekPublication(week, undefined, { root })).toThrow(
      `Incomplete weekly publication: ${marker}`
    );

    writeFileSync(
      marker,
      JSON.stringify({
        state: 'complete',
        sha256: Object.fromEntries(
          Object.entries(paths).map(([kind, file]) => [
            kind,
            createHash('sha256').update(readFileSync(file)).digest('hex'),
          ])
        ),
      })
    );
    expect(() => assertWeekPublication(week, undefined, { root })).not.toThrow();

    writeFileSync(paths.activities, '{"changed":true}');
    expect(() => assertWeekPublication(week, undefined, { root })).toThrow(
      `Incomplete weekly publication: ${marker}`
    );
  });

  it('treats a week without a marker under the root as legacy', () => {
    expect(() => assertWeekPublication(week, undefined, { root })).not.toThrow();
  });
});

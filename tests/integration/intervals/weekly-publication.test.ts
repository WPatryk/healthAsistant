import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as fs from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { IntervalsApiClient } from '../../../src/clients/intervals-client.js';
import { fetchSingleWeek } from '../../../src/intervals/fetch-week-data.js';
import { analyzeWeek } from '../../../src/intervals/analyze-week.js';
import {
  assertWeekPublication,
  hasWeekData,
  publishWeekData,
} from '../../../src/repositories/weekly-storage.js';
import fixture from '../../fixtures/intervals/weekly-storage.json';

vi.mock('fs', async (importOriginal) => ({ ...(await importOriginal<typeof fs>()) }));

describe('complete weekly publication', () => {
  let output: string;
  const week = '2026-01-12';
  const nextWeek = {
    wellness: [{ ...fixture.wellness[0], athlete_id: 'refresh-athlete', hrvRMSSD: 70 }],
    activities: [{ ...fixture.activities[0], id: 'refresh-run', icu_training_load: 90 }],
    events: [{ ...fixture.events[0], id: 'refresh-plan' }],
  };

  beforeEach(() => {
    output = fs.mkdtempSync(join(tmpdir(), 'weekly-publication-'));
    for (const kind of ['wellness', 'activities', 'events']) {
      fs.copyFileSync(
        join('tests/fixtures/intervals/legacy-week', `${week}_${kind}.json`),
        join(output, `${week}_${kind}.json`)
      );
    }
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('Command exited');
    });
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string) => {
        const endpoint = new URL(input).pathname.split('/').pop();
        return Promise.resolve(
          Response.json(
            endpoint === 'wellness'
              ? nextWeek.wellness
              : endpoint === 'activities'
                ? nextWeek.activities
                : nextWeek.events
          )
        );
      })
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    fs.rmSync(output, { recursive: true, force: true });
  });

  it('rejects mixed files after a real disk fault and retries instead of skipping', async () => {
    const client = new IntervalsApiClient({
      api_key: 'dummy',
      athlete_id: 'storage-athlete',
      base_url: 'http://127.0.0.1:1',
    });
    const blocker = join(output, 'blocked-directory');
    fs.mkdirSync(blocker);
    const write = fs.writeFileSync;
    const rename = fs.renameSync;
    vi.spyOn(fs, 'writeFileSync').mockImplementation((file, ...args) => {
      if (String(file) === join(output, `${week}_activities.json`)) return write(blocker, ...args);
      return write(file, ...args);
    });
    vi.spyOn(fs, 'renameSync').mockImplementation((from, to) => {
      return rename(from, String(to) === join(output, `${week}_activities.json`) ? blocker : to);
    });
    await expect(fetchSingleWeek(client, week, { force: true, output })).rejects.toThrow();
    expect(
      JSON.parse(fs.readFileSync(join(output, `${week}_wellness.json`), 'utf8'))
    ).toMatchObject({ wellness: [{ athlete_id: 'refresh-athlete' }] });
    expect(
      JSON.parse(fs.readFileSync(join(output, `${week}_activities.json`), 'utf8'))
    ).toMatchObject({ activities: [{ id: 'storage-run' }, { id: 'storage-ride' }] });
    expect(hasWeekData(week, output)).toBe(false);
    await expect(analyzeWeek({ date: week, output })).rejects.toThrow('Command exited');
    vi.mocked(fs.writeFileSync).mockRestore();
    vi.mocked(fs.renameSync).mockRestore();
    await expect(fetchSingleWeek(client, week, { output })).resolves.toEqual({
      wellness: 1,
      activities: 1,
      events: 1,
    });
    expect(hasWeekData(week, output)).toBe(true);
    const analysis = await analyzeWeek({ date: week, output });
    expect(analysis).toMatchObject({
      activities: [{ id: 'refresh-run' }],
      daily_wellness: [{ athlete_id: 'refresh-athlete' }],
      training_summary: { total_load_tss: 90 },
    });
  });

  it.each([
    { operation: 'write', suffix: '_wellness.json.staged', shouldRemainReadable: true },
    { operation: 'write', suffix: '_activities.json.staged', shouldRemainReadable: true },
    { operation: 'write', suffix: '_events.json.staged', shouldRemainReadable: true },
    { operation: 'write', suffix: '_publication.json', shouldRemainReadable: true },
    { operation: 'rename', suffix: '_wellness.json', shouldRemainReadable: false },
    { operation: 'rename', suffix: '_activities.json', shouldRemainReadable: false },
    { operation: 'rename', suffix: '_events.json', shouldRemainReadable: false },
    { operation: 'write', suffix: '_publication.json.staged', shouldRemainReadable: false },
    { operation: 'rename', suffix: '_publication.json', shouldRemainReadable: false },
  ])(
    'recovers after $operation $suffix fails on disk',
    async ({ operation, suffix, shouldRemainReadable }) => {
      const originals = ['wellness', 'activities', 'events'].map((kind) =>
        fs.readFileSync(join(output, `${week}_${kind}.json`))
      );
      const blocker = join(output, 'blocked-directory');
      fs.mkdirSync(blocker);
      const target = join(output, `${week}${suffix}`);
      const write = fs.writeFileSync;
      const rename = fs.renameSync;
      vi.spyOn(fs, 'writeFileSync').mockImplementation((file, ...args) =>
        write(operation === 'write' && String(file) === target ? blocker : file, ...args)
      );
      vi.spyOn(fs, 'renameSync').mockImplementation((from, to) =>
        rename(from, operation === 'rename' && String(to) === target ? blocker : to)
      );
      expect(() => publishWeekData(nextWeek, week, output)).toThrow();
      if (shouldRemainReadable) {
        expect(hasWeekData(week, output)).toBe(true);
        expect(
          ['wellness', 'activities', 'events'].map((kind) =>
            fs.readFileSync(join(output, `${week}_${kind}.json`))
          )
        ).toEqual(originals);
      } else {
        expect(hasWeekData(week, output)).toBe(false);
        expect(() => assertWeekPublication(week, output)).toThrow('Incomplete weekly publication:');
        await expect(analyzeWeek({ date: week, output })).rejects.toThrow('Command exited');
      }
      vi.mocked(fs.writeFileSync).mockRestore();
      vi.mocked(fs.renameSync).mockRestore();
      publishWeekData(nextWeek, week, output);
      expect(hasWeekData(week, output)).toBe(true);
      expect(await analyzeWeek({ date: week, output })).toMatchObject({
        activities: [{ id: 'refresh-run' }],
        daily_wellness: [{ athlete_id: 'refresh-athlete' }],
      });
    }
  );

  it('does not reuse a published week after any required file is missing or changed', () => {
    publishWeekData(nextWeek, week, output);
    fs.unlinkSync(join(output, `${week}_events.json`));
    expect(hasWeekData(week, output)).toBe(false);
    expect(() => assertWeekPublication(week, output)).toThrow('Incomplete weekly publication:');
    publishWeekData(nextWeek, week, output);
    fs.copyFileSync(
      join('tests/fixtures/intervals/legacy-week', `${week}_activities.json`),
      join(output, `${week}_activities.json`)
    );
    expect(hasWeekData(week, output)).toBe(false);
    expect(() => assertWeekPublication(week, output)).toThrow('Incomplete weekly publication:');
  });

  it.each(['{broken', '{}', '{"state":"pending"}'])(
    'rejects an invalid completion record %s',
    (content) => {
      fs.writeFileSync(join(output, `${week}_publication.json`), content);
      expect(hasWeekData(week, output)).toBe(false);
      expect(() => assertWeekPublication(week, output)).toThrow('Incomplete weekly publication:');
    }
  );

  it('ignores incomplete history instead of adding its load or declaring a zero week', async () => {
    const priorWeek = '2026-01-05';
    fs.writeFileSync(
      join(output, `${priorWeek}_activities.json`),
      JSON.stringify({
        activities: [
          {
            ...fixture.activities[0],
            start_date_local: '2026-01-05T10:00:00',
            icu_training_load: 900,
          },
        ],
      })
    );
    fs.writeFileSync(join(output, `${priorWeek}_publication.json`), '{"state":"pending"}');
    const analysis = await analyzeWeek({ date: week, output });
    expect(analysis).toMatchObject({
      training_summary: { ctl: 6.5, atl: 9.8, previous_week_load: null, total_load_tss: 180 },
    });
  });
});

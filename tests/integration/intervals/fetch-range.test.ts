import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fetchWeekData } from '../../../src/intervals/fetch-week-data.js';

describe('historical fetch command', () => {
  let output: string;

  beforeEach(() => {
    output = mkdtempSync(join(tmpdir(), 'fetch-range-'));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.stubEnv('INTERVALS_API_KEY', 'dummy-local-key');
    vi.stubEnv('INTERVALS_ATHLETE_ID', 'dummy-athlete');
    vi.stubEnv('INTERVALS_BASE_URL', 'http://127.0.0.1:1');
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    rmSync(output, { recursive: true, force: true });
  });

  it.each([
    { name: 'one failed week', to: '2026-01-05', failed: ['2026-01-05'], fetched: 0, skipped: 0 },
    {
      name: 'total failure',
      to: '2026-01-12',
      failed: ['2026-01-05', '2026-01-12'],
      fetched: 0,
      skipped: 0,
    },
    {
      name: 'saved, failed and successful weeks',
      to: '2026-01-19',
      failed: ['2026-01-12'],
      fetched: 1,
      skipped: 1,
    },
    { name: 'successful empty weeks', to: '2026-01-12', failed: [], fetched: 2, skipped: 0 },
  ])(
    'reports $name accurately and preserves completed output',
    async ({ to, failed, fetched, skipped }) => {
      const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('Command exited');
      });
      const seed =
        '{"wellness":[],"activities":[],"events":[],"fixture":"previously saved week"}\n';
      if (skipped) {
        for (const kind of ['wellness', 'activities', 'events']) {
          writeFileSync(join(output, `2026-01-05_${kind}.json`), seed);
        }
      }
      writeFileSync(join(output, 'unrelated.txt'), 'keep this file\n');
      vi.spyOn(process, 'argv', 'get').mockReturnValue([
        'node',
        'fetch-week-data.ts',
        '--from',
        '2026-01-05',
        '--to',
        to,
        '--output',
        output,
      ]);
      vi.stubGlobal(
        'fetch',
        vi.fn().mockImplementation((input: string) => {
          const url = new URL(input);
          if (failed.includes(url.searchParams.get('oldest') || '')) {
            return Promise.resolve(new Response('Deliberate fixture rejection', { status: 401 }));
          }
          return Promise.resolve(
            Response.json(
              url.pathname.endsWith('/dummy-athlete')
                ? { id: 'dummy-athlete', name: 'Offline fixture' }
                : []
            )
          );
        })
      );

      const result = fetchWeekData().then(
        () => 'resolved',
        () => 'rejected'
      );
      await vi.runAllTimersAsync();
      expect(await result).toBe(failed.length ? 'rejected' : 'resolved');
      expect(console.log).toHaveBeenCalledWith(`   Weeks fetched: ${fetched}`);
      expect(console.log).toHaveBeenCalledWith(`   Weeks skipped: ${skipped}`);
      expect(console.log).toHaveBeenCalledWith(`   Weeks failed: ${failed.length}`);
      if (failed.length) {
        expect(console.log).toHaveBeenCalledWith(`   Failed weeks: ${failed.join(', ')}`);
        expect(exitSpy).toHaveBeenCalledWith(1);
        expect(console.log).not.toHaveBeenCalledWith('\n✅ Date range fetch complete!');
      } else {
        expect(exitSpy).not.toHaveBeenCalled();
      }
      for (const date of failed) {
        expect(readdirSync(output).filter((file) => file.startsWith(date))).toEqual([]);
      }
      if (fetched) {
        const goodDate = skipped ? '2026-01-19' : '2026-01-05';
        for (const kind of ['wellness', 'activities', 'events']) {
          expect(
            JSON.parse(readFileSync(join(output, `${goodDate}_${kind}.json`), 'utf8'))
          ).toMatchObject({
            week_start: goodDate,
            count: 0,
            [kind]: [],
          });
        }
      }
      if (skipped) {
        for (const kind of ['wellness', 'activities', 'events']) {
          expect(readFileSync(join(output, `2026-01-05_${kind}.json`), 'utf8')).toBe(seed);
        }
      }
      expect(readFileSync(join(output, 'unrelated.txt'), 'utf8')).toBe('keep this file\n');
    }
  );
});

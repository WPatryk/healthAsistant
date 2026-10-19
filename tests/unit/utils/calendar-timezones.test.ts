import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const subprocessTimeoutMs = 15_000;
const calendarWeeks = [
  ['2026-10-12', '2026-10-12', '2026-10-18'],
  ['2026-03-08', '2026-03-02', '2026-03-08'],
  ['2026-03-09', '2026-03-09', '2026-03-15'],
  ['2026-03-29', '2026-03-23', '2026-03-29'],
  ['2026-03-30', '2026-03-30', '2026-04-05'],
  ['2026-10-25', '2026-10-19', '2026-10-25'],
  ['2026-10-26', '2026-10-26', '2026-11-01'],
  ['2026-11-01', '2026-10-26', '2026-11-01'],
  ['2026-11-02', '2026-11-02', '2026-11-08'],
  ['2024-02-29', '2024-02-26', '2024-03-03'],
];

describe.each(['Europe/Budapest', 'America/New_York'])('local calendar in %s', (timezone) => {
  it('keeps selectors, remote ranges and daily analysis on the intended calendar days', () => {
    const output = execFileSync(
      process.execPath,
      ['--import', 'tsx', resolve('tests/fixtures/calendar/probe.ts')],
      {
        env: { ...process.env, TZ: timezone, NODE_ENV: 'test' },
        encoding: 'utf8',
        timeout: subprocessTimeoutMs,
      }
    );
    const result = JSON.parse(output.split('CALENDAR_RESULT=')[1]) as {
      selections: unknown;
      queries: string[];
      invalid: unknown;
      relative: unknown;
      missing: string[];
      restDays: number;
      timestamp: string;
      duration: number;
    };
    expect(result.selections).toEqual(
      calendarWeeks.map(([date, monday, sunday]) => ({ date, monday, range: { monday, sunday } }))
    );
    expect([...new Set(result.queries)]).toEqual([
      ...new Set(calendarWeeks.map(([, monday, sunday]) => `oldest=${monday}&newest=${sunday}`)),
    ]);
    expect(result.invalid).toEqual([
      ...[
        '2026-02-30',
        '2025-02-29',
        '2026-04-31',
        '2026-00-10',
        '2026-13-01',
        '2026-01-00',
        '',
      ].map((date) => ({ date, isRejected: true })),
      ...[
        '2garbage',
        '1.9',
        '2.0',
        '-1',
        '1e2',
        '0x2',
        'Infinity',
        '',
        ' ',
        '999999999999999999999',
        '100000000',
        '1000000',
      ].map((week) => ({ week, isRejected: true })),
    ]);
    expect(result.relative).toEqual([
      { week: 'current', monday: '2026-03-30' },
      { week: 'last', monday: '2026-03-23' },
      { week: '0', monday: '2026-03-30' },
      { week: '1', monday: '2026-03-23' },
      { week: '2', monday: '2026-03-16' },
      { week: '02', monday: '2026-03-16' },
    ]);
    expect(result.missing).toEqual([
      '2026-03-02',
      '2026-03-03',
      '2026-03-04',
      '2026-03-05',
      '2026-03-06',
      '2026-03-07',
      '2026-03-08',
    ]);
    expect(result.restDays).toBe(6);
    expect(result.timestamp).toBe('2026-03-30T00:30:00.000Z');
    expect(result.duration).toBe(90);
  });
});

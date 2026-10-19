import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const subprocessTimeoutMs = 15_000;
const targetMonday = '2026-10-12';
const windowStartLoad = '2026-08-31:100';
const mondayLoad = '2026-10-12:50';
const sundayLoad = '2026-10-18:200';

function fitnessIn(timezone: string, loads: string[]): { ctl: number; atl: number; tsb: number } {
  const output = execFileSync(
    process.execPath,
    [
      '--import',
      'tsx',
      resolve('tests/fixtures/calendar/fitness-probe.ts'),
      targetMonday,
      ...loads,
    ],
    {
      env: { ...process.env, TZ: timezone, NODE_ENV: 'test' },
      encoding: 'utf8',
      timeout: subprocessTimeoutMs,
    }
  );
  return JSON.parse(output.split('FITNESS_RESULT=')[1]) as {
    ctl: number;
    atl: number;
    tsb: number;
  };
}

// Expected values are hand-derived: CTL = sum(load * 2/43 * (41/43)^daysBeforeSunday),
// ATL = sum(load * 2/8 * (3/4)^daysBeforeSunday), window 2026-08-31..2026-10-18 (49 days).
describe.each(['Europe/Budapest', 'America/New_York'])('weekly fitness in %s', (timezone) => {
  it('counts a Sunday activity of the target week (a UTC-midnight comparison dropped it east of UTC)', () => {
    expect(fitnessIn(timezone, [sundayLoad])).toEqual({ ctl: 9.3, atl: 50, tsb: -40.7 });
  });

  it('counts an activity on the first day of the 42-day window (UTC-midnight bug dropped it west of UTC)', () => {
    expect(fitnessIn(timezone, [windowStartLoad])).toEqual({ ctl: 0.5, atl: 0, tsb: 0.5 });
  });

  it('combines window-start, Monday and Sunday activities', () => {
    expect(fitnessIn(timezone, [windowStartLoad, mondayLoad, sundayLoad])).toEqual({
      ctl: 11.5,
      atl: 52.2,
      tsb: -40.7,
    });
  });
});

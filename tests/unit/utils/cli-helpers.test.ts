import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { resolveWeekReference } from '../../../src/utils/cli-helpers.js';
import { formatDate } from '../../../src/utils/date-helpers.js';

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

/** Local Wednesday 2026-03-25 at noon, in the week that starts on Monday 2026-03-23. */
const wednesday = new Date(2026, 2, 25, 12, 0, 0);
/** Local Sunday 2026-03-29 (the clock-change day) at 23:30. */
const sunday = new Date(2026, 2, 29, 23, 30, 0);
/** Local Thursday 2026-01-01, inside the week that starts on Monday 2025-12-29. */
const newYear = new Date(2026, 0, 1, 9, 0, 0);

const monday = (ref: string, now: Date) => formatDate(resolveWeekReference(ref, now));

describe('resolveWeekReference', () => {
  it.each([
    ['current', wednesday, '2026-03-23'],
    ['0', wednesday, '2026-03-23'],
    ['last', wednesday, '2026-03-16'],
    ['1', wednesday, '2026-03-16'],
    ['5', wednesday, '2026-02-16'],
    ['current', sunday, '2026-03-23'],
    ['last', sunday, '2026-03-16'],
    ['current', newYear, '2025-12-29'],
    ['last', newYear, '2025-12-22'],
    ['1', newYear, '2025-12-22'],
    ['2', newYear, '2025-12-15'],
  ])('resolves %s relative to the pinned clock %#', (ref, now, expected) => {
    expect(monday(ref, now)).toBe(expected);
  });

  it.each([
    ['2026-03-23', '2026-03-23'],
    ['2026-03-26', '2026-03-23'],
    ['2026-03-29', '2026-03-23'],
    ['2026-03-30', '2026-03-30'],
    ['2025-12-31', '2025-12-29'],
    ['2026-01-04', '2025-12-29'],
    ['2024-02-29', '2024-02-26'],
  ])('resolves the strict date %s to its Monday %s whatever the clock says', (ref, expected) => {
    expect(monday(ref, wednesday)).toBe(expected);
  });

  it('returns local midnight', () => {
    const result = resolveWeekReference('2026-03-29', wednesday);
    expect([result.getHours(), result.getMinutes(), result.getSeconds()]).toEqual([0, 0, 0]);
  });

  it.each([
    '',
    ' ',
    'foo',
    'Last',
    ' last',
    'last ',
    '-1',
    '+1',
    '1.5',
    '1e2',
    '0x10',
    '2026-02-30',
    '2026-2-3',
    '2026-01-20T10:00Z',
    '2026-01-20T10:00:00.000Z',
    '20260120',
    '12345678901234567890',
    '99999999',
  ])('rejects %j', (ref) => {
    expect(() => resolveWeekReference(ref, wednesday)).toThrow(/^Invalid week reference/);
  });
});

import { mock } from 'node:test';
import { calculateMondayFromOptions } from '../../../src/utils/cli-helpers.js';
import {
  formatDate,
  parseDate,
  parseDuration,
  getWeekRange,
} from '../../../src/utils/date-helpers.js';
import { IntervalsApiClient } from '../../../src/clients/intervals-client.js';
import { analyzeWellness } from '../../../src/intervals/analyze-wellness.js';
import { analyzeTraining } from '../../../src/intervals/analyze-training.js';

mock.timers.enable({ apis: ['Date'], now: new Date('2026-03-30T12:00:00Z').getTime() });
const dates = [
  '2026-10-12',
  '2026-03-08',
  '2026-03-09',
  '2026-03-29',
  '2026-03-30',
  '2026-10-25',
  '2026-10-26',
  '2026-11-01',
  '2026-11-02',
  '2024-02-29',
];
const queries: string[] = [];
globalThis.fetch = (input) => {
  const url = input instanceof Request ? input.url : input.toString();
  queries.push(url.split('?')[1]);
  return Promise.resolve(new Response('[]', { headers: { 'content-type': 'application/json' } }));
};
const client = new IntervalsApiClient({
  athlete_id: 'calendar-fixture',
  api_key: 'dummy',
  base_url: 'http://127.0.0.1/calendar',
});
const selections = [];
for (const date of dates) {
  const monday = formatDate(calculateMondayFromOptions({ date }));
  const range = getWeekRange(date);
  await client.getWeekData(range.monday);
  selections.push({ date, monday, range });
}
const invalid = [];
for (const date of [
  '2026-02-30',
  '2025-02-29',
  '2026-04-31',
  '2026-00-10',
  '2026-13-01',
  '2026-01-00',
  '',
]) {
  try {
    calculateMondayFromOptions({ date });
    invalid.push({ date, isRejected: false });
  } catch {
    invalid.push({ date, isRejected: true });
  }
}
for (const week of [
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
]) {
  try {
    calculateMondayFromOptions({ week });
    invalid.push({ week, isRejected: false });
  } catch {
    invalid.push({ week, isRejected: true });
  }
}
const relative = ['current', 'last', '0', '1', '2', '02'].map((week) => ({
  week,
  monday: formatDate(calculateMondayFromOptions({ week })),
}));
const missing = analyzeWellness([], '2026-03-02').missing_days;
const training = analyzeTraining(
  [{ id: 'sunday', start_date_local: '2026-03-08T12:00:00', type: 'Run', icu_training_load: 60 }],
  '2026-03-02'
);
console.log(
  'CALENDAR_RESULT=' +
    JSON.stringify({
      selections,
      queries,
      invalid,
      relative,
      missing,
      restDays: training.rest_days,
      timestamp: parseDate('2026-03-30T00:30:00Z').toISOString(),
      duration: parseDuration('1h 30min'),
    })
);
mock.timers.reset();

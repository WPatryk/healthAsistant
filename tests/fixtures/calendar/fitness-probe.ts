import type { ActivityData } from '../../../src/types/intervals-types.js';
import { calculateFitnessWithHistory } from '../../../src/intervals/calculate-fitness.js';
import { parseDate } from '../../../src/utils/date-helpers.js';

const [targetMonday, ...loadArguments] = process.argv.slice(2);
const activities = loadArguments.map((argument) => {
  const [date, load] = argument.split(':');
  return { start_date_local: `${date}T08:00:00`, icu_training_load: Number(load) } as ActivityData;
});

console.log(
  `FITNESS_RESULT=${JSON.stringify(calculateFitnessWithHistory(activities, parseDate(targetMonday)))}`
);

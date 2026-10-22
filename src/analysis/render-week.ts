/**
 * Text and markdown rendering of a week analysis (CONTRACTS §4). Statuses and
 * observations are factual; no scores or advice (ADR 0003).
 */

import { getDayName, parseIsoDate } from '../utils/date-helpers.js';
import { LABEL, STATUS, amount, integer, table, warningText, withSign } from './format.js';
import { nutritionLogPath, nutritionPlanPath } from './sources.js';
import {
  NUTRIENTS,
  type DayAnalysis,
  type Nutrient,
  type Observation,
  type PreviousWeek,
  type WeekAnalysis,
} from './types.js';

export type WeekFormat = 'text' | 'markdown';

const count = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`;

const dayLabel = (date: string): string => `${getDayName(parseIsoDate(date)).slice(0, 3)} ${date}`;

/** Output primitives that differ between a terminal and a markdown file. */
interface Layout {
  title(text: string): string[];
  section(text: string): string[];
  table(rows: string[][]): string[];
  bullet(text: string): string;
}

const textLayout: Layout = {
  title: (text) => [text, ''],
  section: (text) => ['', text],
  table,
  bullet: (text) => `  - ${text}`,
};

const markdownLayout: Layout = {
  title: (text) => [`# ${text}`, ''],
  section: (text) => ['', `## ${text}`, ''],
  table: ([header, ...body]) => [
    `| ${header.join(' | ')} |`,
    `| ${header.map(() => '---').join(' | ')} |`,
    ...body.map((row) => `| ${row.join(' | ')} |`),
  ],
  bullet: (text) => `- ${text}`,
};

function statusCell(day: DayAnalysis): string {
  if (day.kind === 'not_logged') {
    return day.reason === 'no_week_file'
      ? 'not logged (no nutrition log)'
      : 'not logged (no meal rows)';
  }
  if (day.target.kind === 'no_target') {
    return 'no target set';
  }
  const comparisons = day.target.comparisons;
  return NUTRIENTS.map(
    (nutrient) => `${LABEL[nutrient].toLowerCase()} ${STATUS[comparisons[nutrient].status]}`
  ).join(', ');
}

function dayRow(day: DayAnalysis): string[] {
  const date = dayLabel(day.date);
  if (day.kind === 'not_logged') {
    return [date, 'no', '-', '-', '-', '-', '-', '-', statusCell(day)];
  }
  return [
    date,
    'yes',
    String(day.mealCount),
    ...NUTRIENTS.map((nutrient) => amount(nutrient, day.intake[nutrient])),
    day.fiber.kind === 'recorded' ? amount('fiber_g', day.fiber.grams) : 'not recorded',
    statusCell(day),
  ];
}

function describeObservation(observation: Observation): string {
  switch (observation.code) {
    case 'nutrient_under':
      return `${LABEL[observation.nutrient]} under target on ${observation.days} of ${count(observation.compared, 'compared day')}`;
    case 'nutrient_over':
      return `${LABEL[observation.nutrient]} over target on ${observation.days} of ${count(observation.compared, 'compared day')}`;
    case 'days_not_logged':
      return `Not logged: ${observation.dates.join(', ')} (intake unknown, not zero)`;
    case 'stored_totals_mismatch':
      return `Stored totals differ from the meal sums on: ${observation.dates.join(', ')}`;
  }
}

function previousSection(
  layout: Layout,
  previous: PreviousWeek,
  averages: Record<Nutrient, number>,
  loggedDays: number
): string[] {
  const heading = layout.section(`Previous week (starting ${previous.weekStart})`);
  if (previous.kind === 'unavailable') {
    const why =
      previous.reason === 'no_week_file'
        ? `no nutrition log at ${nutritionLogPath(previous.weekStart)}`
        : `no logged days in ${nutritionLogPath(previous.weekStart)}`;
    return [...heading, `Unavailable: ${why}`];
  }
  return [
    ...heading,
    `Logged days: ${previous.loggedDays} previous week · ${loggedDays} this week. Change = this week's average − the previous week's average.`,
    '',
    ...layout.table([
      ['Nutrient', 'This week', 'Previous week', 'Change'],
      ...NUTRIENTS.map((nutrient) => [
        LABEL[nutrient],
        amount(nutrient, averages[nutrient]),
        amount(nutrient, previous.averages[nutrient]),
        withSign(previous.deltas[nutrient], amount(nutrient, previous.deltas[nutrient])),
      ]),
    ]),
  ];
}

function analysedSections(layout: Layout, week: WeekAnalysis & { kind: 'analysed' }): string[] {
  const share = week.macroEnergyShare;
  const withTarget = week.statusCounts.calories.compared;
  const lines = [
    ...layout.section(`Averages over ${count(week.loggedDays, 'logged day')}`),
    ...layout.table([
      ['Nutrient', 'Average'],
      ...NUTRIENTS.map((nutrient) => [LABEL[nutrient], amount(nutrient, week.averages[nutrient])]),
    ]),
    '',
    `Macro energy share (pooled over the logged days): protein ${integer(share.protein)}% · carbs ${integer(share.carbs)}% · fat ${integer(share.fat)}% (of 4P+4C+9F energy, not of total kcal)`,
    '',
    `Fiber recorded on ${week.fiberRecordedDays} of ${count(week.loggedDays, 'logged day')}`,
    ...layout.section(`Status counts (${count(withTarget, 'day')} with a target)`),
    ...layout.table([
      ['Nutrient', 'Under', 'On target', 'Over', 'Compared'],
      ...NUTRIENTS.map((nutrient) => {
        const counts = week.statusCounts[nutrient];
        return [
          LABEL[nutrient],
          String(counts.under),
          String(counts.on_target),
          String(counts.over),
          String(counts.compared),
        ];
      }),
    ]),
    '',
    `Calorie spread over the logged days: min ${amount('calories', week.calorieSpread.min)} · max ${amount('calories', week.calorieSpread.max)} · SD ${amount('calories', week.calorieSpread.sd)}`,
    '',
    week.extremes.kind === 'available'
      ? `Best day (calories closest to target): ${dayLabel(week.extremes.best)} · worst day (furthest from target): ${dayLabel(week.extremes.worst)}`
      : 'Best and worst day: not available (no logged day has a target)',
    ...previousSection(layout, week.previous, week.averages, week.loggedDays),
    ...layout.section('Observations'),
    ...(week.observations.length === 0
      ? [layout.bullet('None')]
      : week.observations.map((observation) => layout.bullet(describeObservation(observation)))),
  ];
  return lines;
}

/**
 * Render a week analysis. Markdown is the saved-report format and ends with a footer
 * naming the source files, the tolerance and the generation timestamp (CONTRACTS §4).
 */
export function renderWeek(week: WeekAnalysis, format: WeekFormat, generatedAt: Date): string {
  const layout = format === 'markdown' ? markdownLayout : textLayout;
  const heading = `Nutrition week ${week.weekStart} to ${week.weekEnd}`;

  const lines = [
    ...layout.title(
      week.kind === 'analysed'
        ? `${heading} · ${week.loggedDays} of 7 days logged`
        : `${heading} · no logged days`
    ),
    ...layout.table([
      ['Date', 'Logged', 'Meals', 'Calories', 'Protein', 'Carbs', 'Fat', 'Fiber', 'Status'],
      ...week.days.map(dayRow),
    ]),
  ];

  const sources = [nutritionLogPath(week.weekStart), nutritionPlanPath(week.weekStart)];
  if (week.kind === 'analysed') {
    lines.push(...analysedSections(layout, week));
    sources.push(nutritionLogPath(week.previous.weekStart));
  } else {
    const why =
      week.reason === 'no_week_file'
        ? `no nutrition log at ${nutritionLogPath(week.weekStart)}`
        : `no meal rows in ${nutritionLogPath(week.weekStart)}`;
    lines.push('', `No logged days: ${why} (intake unknown, not zero)`);
  }

  if (week.warnings.length > 0) {
    lines.push(
      ...layout.section('Warnings'),
      ...week.warnings.map((warning) => layout.bullet(`${warning.date}: ${warningText(warning)}`))
    );
  }

  const footer = [
    `Sources: ${sources.join(', ')}`,
    'Tolerance: ±10% of target; the boundary counts as on target',
  ];
  if (format === 'markdown') {
    footer.push(`Generated: ${generatedAt.toISOString()}`);
    lines.push('', '---', '', ...footer.map((line) => layout.bullet(line)));
  } else {
    lines.push('', ...footer);
  }
  return `${lines.join('\n')}\n`;
}

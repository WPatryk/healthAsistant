/**
 * Rendering of analysis results. Rounding happens here only (A1); see format.ts.
 * Statuses and observations are factual; no scores or advice (ADR 0003).
 */

import { getDayName, parseIsoDate } from '../utils/date-helpers.js';
import { nutritionLogPath, nutritionPlanPath } from './sources.js';
import { LABEL, STATUS, amount, difference, integer, table, warningText } from './format.js';
import { renderWeek } from './render-week.js';
import {
  NUTRIENTS,
  type DayAnalysis,
  type TrainingComparison,
  type WeekAnalysis,
} from './types.js';

function renderDay(day: DayAnalysis): string {
  const heading = `Nutrition · ${getDayName(parseIsoDate(day.date)).slice(0, 3)} ${day.date}`;

  if (day.kind === 'not_logged') {
    const why =
      day.reason === 'no_week_file'
        ? `no nutrition log at ${nutritionLogPath(day.weekStart)}`
        : `no meal rows for this day in ${nutritionLogPath(day.weekStart)}`;
    return `${heading} · not logged: ${why} (intake unknown, not zero)\n`;
  }

  const lines = [
    `${heading} · logged · ${day.mealCount} ${day.mealCount === 1 ? 'meal' : 'meals'} · source: Fitatu import`,
    '',
  ];

  const fiber = day.fiber.kind === 'recorded' ? amount('fiber_g', day.fiber.grams) : 'not recorded';
  const target = day.target;
  if (target.kind === 'target_set') {
    lines.push(
      ...table([
        ['Nutrient', 'Intake', 'Target', 'Difference', 'Status'],
        ...NUTRIENTS.map((nutrient) => {
          const comparison = target.comparisons[nutrient];
          return [
            LABEL[nutrient],
            amount(nutrient, comparison.actual),
            amount(nutrient, comparison.target),
            difference(comparison),
            STATUS[comparison.status],
          ];
        }),
        ['Fiber', fiber],
      ])
    );
  } else {
    lines.push(
      ...table([
        ['Nutrient', 'Intake'],
        ...NUTRIENTS.map((nutrient) => [LABEL[nutrient], amount(nutrient, day.intake[nutrient])]),
        ['Fiber', fiber],
      ])
    );
  }

  const share = day.macroEnergyShare;
  lines.push(
    '',
    `  Macro energy share: protein ${integer(share.protein)}% · carbs ${integer(share.carbs)}% · fat ${integer(share.fat)}% (of 4P+4C+9F energy, not of total kcal)`
  );

  if (target.kind === 'target_set') {
    const dayType = target.dayType === undefined ? '' : ` · day type: ${target.dayType}`;
    lines.push(`  Tolerance ±10% · target from ${nutritionPlanPath(day.weekStart)}${dayType}`);
  } else if (target.reason === 'no_plan_file') {
    lines.push(`  No target set: no nutrition plan at ${nutritionPlanPath(day.weekStart)}`);
  } else {
    lines.push(`  No target set: ${nutritionPlanPath(day.weekStart)} has no entry for ${day.date}`);
  }

  if (day.warnings.length > 0) {
    lines.push('', 'Warnings:', ...day.warnings.map((warning) => `  ! ${warningText(warning)}`));
  }

  return `${lines.join('\n')}\n`;
}

export interface RenderOptions {
  /** Timestamp in the markdown footer; defaults to now. */
  generatedAt?: Date;
}

/**
 * Render an analysis result: a day or a week as text for a terminal, or a week as the
 * markdown report. A training comparison is the week followed by its training section.
 * A day has no markdown format.
 */
export function render(result: DayAnalysis, format?: 'text'): string;
export function render(
  result: WeekAnalysis | TrainingComparison,
  format?: 'text' | 'markdown',
  options?: RenderOptions
): string;
export function render(
  result: DayAnalysis | WeekAnalysis | TrainingComparison,
  format: 'text' | 'markdown' = 'text',
  options: RenderOptions = {}
): string {
  if (format !== 'text' && format !== 'markdown') {
    throw new Error(`Unsupported render format: ${String(format)}`);
  }
  if ('nutrition' in result) {
    return renderWeek(result.nutrition, format, options.generatedAt ?? new Date(), result);
  }
  if ('days' in result) {
    return renderWeek(result, format, options.generatedAt ?? new Date());
  }
  if (format !== 'text') {
    throw new Error(`Unsupported render format for a day: ${String(format)}`);
  }
  return renderDay(result);
}

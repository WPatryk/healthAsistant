/**
 * Plain-text rendering of analysis results. Rounding happens here only (A1):
 * kcal as integers, grams to 1 decimal place, percentages as integers.
 * Statuses and observations are factual; no scores or advice (ADR 0003).
 */

import { getDayName, parseIsoDate } from '../utils/date-helpers.js';
import { nutritionLogPath, nutritionPlanPath } from './sources.js';
import {
  NUTRIENTS,
  type DayAnalysis,
  type Nutrient,
  type NutrientComparison,
  type Warning,
} from './types.js';

const LABEL: Record<Nutrient | 'fiber_g', string> = {
  calories: 'Calories',
  protein_g: 'Protein',
  carbs_g: 'Carbs',
  fat_g: 'Fat',
  fiber_g: 'Fiber',
};

const STATUS: Record<NutrientComparison['status'], string> = {
  under: 'under',
  on_target: 'on target',
  over: 'over',
};

/** Avoid printing "-0" after rounding. */
const noNegativeZero = (value: number): number => (Object.is(value, -0) ? 0 : value);

const integer = (value: number): string => String(noNegativeZero(Math.round(value)));

function amount(field: Nutrient | 'fiber_g', value: number): string {
  return field === 'calories'
    ? `${integer(value)} kcal`
    : `${noNegativeZero(Number(value.toFixed(1))).toFixed(1)} g`;
}

/** Prefix "+" to a positive value unless it rounds to zero for display. */
const withSign = (value: number, text: string): string =>
  value > 0 && !/^0(\.0)?( |$)/.test(text) ? `+${text}` : text;

function difference(comparison: NutrientComparison): string {
  const { nutrient, delta, deltaPct } = comparison;
  const pct = deltaPct === null ? 'n/a' : `${withSign(deltaPct, integer(deltaPct))}%`;
  return `${withSign(delta, amount(nutrient, delta))} (${pct})`;
}

function table(rows: string[][]): string[] {
  const widths = rows[0].map((_, column) =>
    Math.max(...rows.map((row) => (row[column] ?? '').length))
  );
  return rows.map(
    (row) =>
      '  ' +
      row
        .map((cell, column) => (column === row.length - 1 ? cell : cell.padEnd(widths[column])))
        .join('  ')
  );
}

function warningLine(warning: Warning): string {
  if (warning.code === 'stored_count_mismatch') {
    return `  ! Stored meal count ${warning.stored} differs from the ${warning.recomputed} meals; using ${warning.recomputed}`;
  }
  const label = LABEL[warning.field].toLowerCase();
  return `  ! Stored ${label} ${amount(warning.field, warning.stored)} differs from the meal sum ${amount(warning.field, warning.recomputed)}; using the meal sum`;
}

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
    lines.push('', 'Warnings:', ...day.warnings.map(warningLine));
  }

  return `${lines.join('\n')}\n`;
}

/**
 * Render an analysis result for a terminal. NI-01 supports day results in text;
 * weekly results and markdown arrive with NI-02.
 */
export function render(result: DayAnalysis, format: 'text' = 'text'): string {
  if (format !== 'text') {
    throw new Error(`Unsupported render format: ${String(format)}`);
  }
  return renderDay(result);
}

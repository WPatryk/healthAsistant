/**
 * Number and table formatting shared by the day and week renderers. Rounding happens
 * here only (A1): kcal as integers, grams to 1 decimal place, percentages as integers.
 */

import { getDayName, parseIsoDate } from '../utils/date-helpers.js';
import {
  NUTRIENTS,
  type DayAnalysis,
  type Nutrient,
  type NutrientComparison,
  type Warning,
} from './types.js';

export const LABEL: Record<Nutrient | 'fiber_g', string> = {
  calories: 'Calories',
  protein_g: 'Protein',
  carbs_g: 'Carbs',
  fat_g: 'Fat',
  fiber_g: 'Fiber',
};

export const STATUS: Record<NutrientComparison['status'], string> = {
  under: 'under',
  on_target: 'on target',
  over: 'over',
};

/** Avoid printing "-0" after rounding. */
export const noNegativeZero = (value: number): number => (Object.is(value, -0) ? 0 : value);

export const integer = (value: number): string => String(noNegativeZero(Math.round(value)));

export function amount(field: Nutrient | 'fiber_g', value: number): string {
  return field === 'calories'
    ? `${integer(value)} kcal`
    : `${noNegativeZero(Number(value.toFixed(1))).toFixed(1)} g`;
}

/** Prefix "+" to a positive value unless it rounds to zero for display. */
export const withSign = (value: number, text: string): string =>
  value > 0 && !/^0(\.0)?( |$)/.test(text) ? `+${text}` : text;

export function difference(comparison: NutrientComparison): string {
  const { nutrient, delta, deltaPct } = comparison;
  const pct = deltaPct === null ? 'n/a' : `${withSign(deltaPct, integer(deltaPct))}%`;
  return `${withSign(delta, amount(nutrient, delta))} (${pct})`;
}

export function table(rows: string[][]): string[] {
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

/** The warning as a sentence, without bullet or date. */
export function warningText(warning: Warning): string {
  if (warning.code === 'stored_count_mismatch') {
    return `Stored meal count ${warning.stored} differs from the ${warning.recomputed} meals; using ${warning.recomputed}`;
  }
  const label = LABEL[warning.field].toLowerCase();
  return `Stored ${label} ${amount(warning.field, warning.stored)} differs from the meal sum ${amount(warning.field, warning.recomputed)}; using the meal sum`;
}

/** "Mon 2026-03-23" */
export const dayLabel = (date: string): string =>
  `${getDayName(parseIsoDate(date)).slice(0, 3)} ${date}`;

/** The day's nutrition state in one table cell. */
export function statusCell(day: DayAnalysis): string {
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

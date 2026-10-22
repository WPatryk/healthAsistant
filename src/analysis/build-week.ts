/**
 * Pure builder for one week's analysis (CONTRACTS §2.1, §2.2).
 */

import { macroEnergyShare } from './build-day.js';
import {
  NUTRIENTS,
  type DayAnalysis,
  type Nutrient,
  type Observation,
  type PreviousWeek,
  type StatusCount,
  type WeekAnalysis,
} from './types.js';

type LoggedDay = Extract<DayAnalysis, { kind: 'logged' }>;

const isLogged = (day: DayAnalysis): day is LoggedDay => day.kind === 'logged';

const total = (values: number[]): number => values.reduce((sum, value) => sum + value, 0);

/**
 * Mean of non-negative finite values that stays finite and inside [min, max]: the plain sum when it
 * does not overflow, otherwise the mean of the values normalized by the largest value, rescaled.
 */
function mean(values: number[]): number {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) return max;
  const sum = total(values);
  if (Number.isFinite(sum)) return Math.min(max, Math.max(min, sum / values.length));
  const normalized = total(values.map((value) => value / max)) / values.length;
  return Math.min(max, Math.max(min, normalized * max));
}

/**
 * Pooled macro energy shares over the logged days (A7). Each macro is normalized by the largest
 * daily macro first, so neither the sums overflow nor tiny positive totals underflow as means would.
 */
function pooledMacroEnergyShare(logged: LoggedDay[]): ReturnType<typeof macroEnergyShare> {
  const keys = ['protein_g', 'carbs_g', 'fat_g'] as const;
  const scale = Math.max(...logged.flatMap((day) => keys.map((key) => day.intake[key])));
  if (scale === 0) return macroEnergyShare({ protein_g: 0, carbs_g: 0, fat_g: 0 });
  const [protein_g, carbs_g, fat_g] = keys.map((key) =>
    total(logged.map((day) => day.intake[key] / scale))
  );
  return macroEnergyShare({ protein_g, carbs_g, fat_g });
}

/** Mean of each nutrient over the logged days (D11). */
function averages(logged: LoggedDay[]): Record<Nutrient, number> {
  const result = {} as Record<Nutrient, number>;
  for (const nutrient of NUTRIENTS) {
    result[nutrient] = mean(logged.map((day) => day.intake[nutrient]));
  }
  return result;
}

function statusCounts(logged: LoggedDay[]): Record<Nutrient, StatusCount> {
  const counts = {} as Record<Nutrient, StatusCount>;
  for (const nutrient of NUTRIENTS) {
    counts[nutrient] = { compared: 0, under: 0, on_target: 0, over: 0 };
  }
  for (const day of logged) {
    if (day.target.kind !== 'target_set') continue;
    for (const nutrient of NUTRIENTS) {
      const count = counts[nutrient];
      count.compared += 1;
      count[day.target.comparisons[nutrient].status] += 1;
    }
  }
  return counts;
}

/** Min, max and population SD (divide by n) of daily calories (D12, A3). */
function calorieSpread(logged: LoggedDay[]): { min: number; max: number; sd: number } {
  const calories = logged.map((day) => day.intake.calories);
  const center = mean(calories);
  const deviations = calories.map((value) => value - center);
  // Scale by the largest deviation so squaring cannot overflow when the SD itself is representable.
  const scale = Math.max(...deviations.map(Math.abs));
  const sd =
    scale === 0
      ? 0
      : scale * Math.sqrt(total(deviations.map((d) => (d / scale) ** 2)) / calories.length);
  return { min: Math.min(...calories), max: Math.max(...calories), sd };
}

/** Smallest and largest absolute calorie difference from target; ties go to the earliest date (A4). */
function extremes(
  logged: LoggedDay[]
): { kind: 'available'; best: string; worst: string } | { kind: 'no_targets' } {
  let best: { date: string; gap: number } | undefined;
  let worst: { date: string; gap: number } | undefined;
  for (const day of logged) {
    if (day.target.kind !== 'target_set') continue;
    const gap = Math.abs(day.target.comparisons.calories.delta);
    if (best === undefined || gap < best.gap) best = { date: day.date, gap };
    if (worst === undefined || gap > worst.gap) worst = { date: day.date, gap };
  }
  return best === undefined || worst === undefined
    ? { kind: 'no_targets' }
    : { kind: 'available', best: best.date, worst: worst.date };
}

function previousWeek(
  current: Record<Nutrient, number>,
  previous: { weekStart: string; days: DayAnalysis[] }
): PreviousWeek {
  const logged = previous.days.filter(isLogged);
  if (logged.length === 0) {
    return {
      kind: 'unavailable',
      weekStart: previous.weekStart,
      reason:
        previous.days[0]?.kind === 'not_logged' && previous.days[0].reason === 'no_week_file'
          ? 'no_week_file'
          : 'no_logged_days',
    };
  }
  const previousAverages = averages(logged);
  const deltas = {} as Record<Nutrient, number>;
  for (const nutrient of NUTRIENTS) {
    deltas[nutrient] = current[nutrient] - previousAverages[nutrient];
  }
  return {
    kind: 'available',
    weekStart: previous.weekStart,
    loggedDays: logged.length,
    averages: previousAverages,
    deltas,
  };
}

/** Factual statements generated from the counts; no advice (D14). */
function observations(days: DayAnalysis[], counts: Record<Nutrient, StatusCount>): Observation[] {
  const result: Observation[] = [];
  for (const nutrient of NUTRIENTS) {
    const { compared, under, over } = counts[nutrient];
    if (under > 0) result.push({ code: 'nutrient_under', nutrient, days: under, compared });
    if (over > 0) result.push({ code: 'nutrient_over', nutrient, days: over, compared });
  }
  const notLogged = days.filter((day) => day.kind === 'not_logged').map((day) => day.date);
  if (notLogged.length > 0) {
    result.push({ code: 'days_not_logged', dates: notLogged });
  }
  const mismatched = days
    .filter((day) => day.warnings.some((warning) => warning.code === 'stored_totals_mismatch'))
    .map((day) => day.date);
  if (mismatched.length > 0) {
    result.push({ code: 'stored_totals_mismatch', dates: mismatched });
  }
  return result;
}

/**
 * Build the analysis of the week starting `weekStart` from its seven day analyses
 * (Monday to Sunday) and the previous week's day analyses.
 */
export function buildWeek(
  weekStart: string,
  days: DayAnalysis[],
  previous: { weekStart: string; days: DayAnalysis[] }
): WeekAnalysis {
  const weekEnd = days[days.length - 1].date;
  const warnings = days.flatMap((day) => day.warnings);
  const logged = days.filter(isLogged);

  if (logged.length === 0) {
    const first = days[0];
    return {
      kind: 'no_logged_days',
      reason:
        first.kind === 'not_logged' && first.reason === 'no_week_file' ? 'no_week_file' : 'no_rows',
      weekStart,
      weekEnd,
      days,
      warnings,
    };
  }

  const averaged = averages(logged);
  const counts = statusCounts(logged);
  return {
    kind: 'analysed',
    weekStart,
    weekEnd,
    days,
    warnings,
    loggedDays: logged.length,
    averages: averaged,
    macroEnergyShare: pooledMacroEnergyShare(logged),
    fiberRecordedDays: logged.filter((day) => day.fiber.kind === 'recorded').length,
    statusCounts: counts,
    calorieSpread: calorieSpread(logged),
    extremes: extremes(logged),
    previous: previousWeek(averaged, previous),
    observations: observations(days, counts),
  };
}

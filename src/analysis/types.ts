/**
 * Result types of the analysis core (CONTRACTS §2.1, day parts).
 *
 * Results keep unrounded numbers; only `render` rounds for display (A1).
 */

export type Nutrient = 'calories' | 'protein_g' | 'carbs_g' | 'fat_g';

export const NUTRIENTS: readonly Nutrient[] = ['calories', 'protein_g', 'carbs_g', 'fat_g'];

/** Tolerance per nutrient as a fraction of the target; the boundary counts as on target (D6, D21). */
export const TOLERANCE: Readonly<Record<Nutrient, number>> = {
  calories: 0.1,
  protein_g: 0.1,
  carbs_g: 0.1,
  fat_g: 0.1,
};

export interface NutrientComparison {
  nutrient: Nutrient;
  actual: number;
  target: number;
  /** actual − target */
  delta: number;
  /** delta / target × 100; null when the target is 0 */
  deltaPct: number | null;
  /** Tolerance in percent (10) */
  tolerancePct: number;
  status: 'under' | 'on_target' | 'over';
}

export type Fiber = { kind: 'recorded'; grams: number } | { kind: 'not_recorded' };

export type Warning =
  | {
      code: 'stored_totals_mismatch';
      date: string;
      field: Nutrient | 'fiber_g';
      stored: number;
      recomputed: number;
    }
  | { code: 'stored_count_mismatch'; date: string; stored: number; recomputed: number };

export type TargetState =
  | { kind: 'target_set'; dayType?: string; comparisons: Record<Nutrient, NutrientComparison> }
  | { kind: 'no_target'; reason: 'no_plan_file' | 'no_plan_entry' };

/** Share of macro energy (4P, 4C, 9F) in percent; 0/0/0 when all macros are zero. */
export interface MacroEnergyShare {
  protein: number;
  carbs: number;
  fat: number;
}

export type DayAnalysis = { date: string; weekStart: string; warnings: Warning[] } & (
  | { kind: 'not_logged'; reason: 'no_week_file' | 'no_rows' }
  | {
      kind: 'logged';
      source: 'fitatu-csv';
      mealCount: number;
      intake: Record<Nutrient, number>;
      macroEnergyShare: MacroEnergyShare;
      fiber: Fiber;
      target: TargetState;
    }
);

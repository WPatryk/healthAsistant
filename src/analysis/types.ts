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

export type PreviousWeek =
  | { kind: 'unavailable'; weekStart: string; reason: 'no_week_file' | 'no_logged_days' }
  | {
      kind: 'available';
      weekStart: string;
      loggedDays: number;
      /** The previous week's averages over its logged days. */
      averages: Record<Nutrient, number>;
      /** This week's average − the previous week's average. */
      deltas: Record<Nutrient, number>;
    };

export type Observation =
  | { code: 'nutrient_under'; nutrient: Nutrient; days: number; compared: number }
  | { code: 'nutrient_over'; nutrient: Nutrient; days: number; compared: number }
  | { code: 'days_not_logged'; dates: string[] }
  | { code: 'stored_totals_mismatch'; dates: string[] };

export interface StatusCount {
  /** Logged days that also have a target. */
  compared: number;
  under: number;
  on_target: number;
  over: number;
}

/** `days` always holds the seven dates of the week, Monday to Sunday. */
export type WeekAnalysis = {
  weekStart: string;
  weekEnd: string;
  days: DayAnalysis[];
  warnings: Warning[];
} & (
  | { kind: 'no_logged_days'; reason: 'no_week_file' | 'no_rows' }
  | {
      kind: 'analysed';
      /** "N of 7 days logged" */
      loggedDays: number;
      /** Mean over logged days only. */
      averages: Record<Nutrient, number>;
      /** Pooled over all logged days (A7), not an average of daily shares. */
      macroEnergyShare: MacroEnergyShare;
      /** Logged days on which at least one meal recorded fiber (A7). */
      fiberRecordedDays: number;
      statusCounts: Record<Nutrient, StatusCount>;
      /** Population standard deviation (divides by n) of daily calories. */
      calorieSpread: { min: number; max: number; sd: number };
      extremes: { kind: 'available'; best: string; worst: string } | { kind: 'no_targets' };
      previous: PreviousWeek;
      observations: Observation[];
    }
);

export interface SavedReport {
  analysis: WeekAnalysis;
  /** Data-root-relative path of the report; the path it would have, when not saved. */
  path: string;
  replaced: boolean;
  /** False for a week with no logged days (D23). */
  saved: boolean;
}

/** Sum over the activities that supplied a number, and how many supplied one (O5). */
export interface Coverage {
  sum: number;
  known: number;
}

/** The nutritionist plan's training for a date. `null` means unknown, never 0 (O5, G1). */
export type PlannedTraining =
  | { kind: 'no_plan_entry'; reason: 'no_plan_file' | 'no_plan_entry' }
  | {
      kind: 'planned';
      sessions: number | null;
      durationMin: number | null;
      dayType?: string;
    };

/** Stored activities of one date. Zero activities is a known zero: sums 0 from 0 known. */
export interface RecordedTraining {
  count: number;
  movingTimeMin: Coverage;
  trainingLoad: Coverage;
}

export type TrainingMismatch =
  | 'none'
  | 'recorded_not_planned'
  | 'planned_not_recorded'
  /** The plan entry exists but states no sessions (G1). */
  | 'unknown';

export interface TrainingDay {
  date: string;
  intake: DayAnalysis;
  planned: PlannedTraining;
  recorded: RecordedTraining;
  mismatch: TrainingMismatch;
}

/** Planned versus recorded training beside the week's nutrition (ADR 0005, no energy estimates). */
export type TrainingComparison = { weekStart: string; nutrition: WeekAnalysis } & (
  | { kind: 'no_training_data' }
  | { kind: 'compared'; days: TrainingDay[] }
);

export interface SavedTrainingReport {
  comparison: TrainingComparison;
  /** Data-root-relative path of the report; the path it would have, when not saved. */
  path: string;
  replaced: boolean;
  /** False for a week with no logged nutrition days (D23). */
  saved: boolean;
}

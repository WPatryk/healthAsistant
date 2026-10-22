/**
 * The training section of the week rendering (CONTRACTS §4): planned versus recorded counts,
 * minutes and load, with coverage and unknown values stated. Rounding happens here only (A1).
 * No energy estimates, scores or advice (ADR 0003, ADR 0005).
 */

import { dayLabel, integer, statusCell } from './format.js';
import type { Layout } from './layout.js';
import { activitiesPath } from './sources.js';
import type {
  Coverage,
  PlannedTraining,
  RecordedTraining,
  TrainingComparison,
  TrainingDay,
  TrainingMismatch,
} from './types.js';

const MISMATCH: Record<TrainingMismatch, string> = {
  none: '-',
  recorded_not_planned: 'recorded, not planned',
  planned_not_recorded: 'planned, not recorded',
  unknown: 'unknown (plan entry states no sessions)',
};

function plannedCells(planned: PlannedTraining): [string, string] {
  if (planned.kind === 'no_plan_entry') {
    return [planned.reason === 'no_plan_file' ? 'no plan file' : 'no plan entry', '-'];
  }
  return [
    planned.sessions === null ? 'unknown' : String(planned.sessions),
    planned.durationMin === null ? 'unknown' : integer(planned.durationMin),
  ];
}

/** "60 (1 of 3 activities)"; "unknown (0 of 3 activities)" when no activity supplied a value. */
function coverageCell(coverage: Coverage, count: number): string {
  if (count === 0) {
    return '0';
  }
  const activities = `${coverage.known} of ${count} ${count === 1 ? 'activity' : 'activities'}`;
  return coverage.known === 0
    ? `unknown (${activities})`
    : `${integer(coverage.sum)} (${activities})`;
}

function recordedCells(recorded: RecordedTraining): [string, string, string] {
  return [
    String(recorded.count),
    coverageCell(recorded.movingTimeMin, recorded.count),
    coverageCell(recorded.trainingLoad, recorded.count),
  ];
}

function dayRow(day: TrainingDay): string[] {
  return [
    dayLabel(day.date),
    statusCell(day.intake),
    ...plannedCells(day.planned),
    ...recordedCells(day.recorded),
    MISMATCH[day.mismatch],
  ];
}

/** Section lines for `comparison`, to follow the nutrition sections. */
export function renderTrainingSection(layout: Layout, comparison: TrainingComparison): string[] {
  const heading = layout.section('Training: planned versus recorded');
  if (comparison.kind === 'no_training_data') {
    return [
      ...heading,
      `No training data: no activities file at ${activitiesPath(comparison.weekStart)} (recorded training unknown, not zero)`,
    ];
  }
  return [
    ...heading,
    ...layout.table([
      [
        'Date',
        'Nutrition',
        'Planned sessions',
        'Planned min',
        'Activities',
        'Moving min',
        'Training load',
        'Mismatch',
      ],
      ...comparison.days.map(dayRow),
    ]),
    '',
    'Planned: the nutritionist plan. Recorded: stored intervals.icu activities, dated by their local start date. A value no activity supplied is unknown, not zero.',
  ];
}

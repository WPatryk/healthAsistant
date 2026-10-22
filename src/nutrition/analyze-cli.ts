#!/usr/bin/env tsx
/**
 * Nutrition Analysis CLI
 *
 * Prints one day's or one week's imported intake compared with the nutrition plan's
 * targets. A week is also saved as a markdown report unless --no-save is given; with
 * --training the report also holds the planned-versus-recorded training comparison.
 * Reads data/ relative to the current working directory; the only file it ever writes
 * is the weekly report under reports/nutrition/.
 *
 * Usage:
 *   npm run nutrition:analyze -- --date 2026-01-20
 *   npm run nutrition:analyze -- --week last
 *   npm run nutrition:analyze -- --week 2026-01-20 --no-save
 *   npm run nutrition:analyze -- --week last --training
 *
 * Exit codes: 0 analysed, not logged or no logged days · 1 broken nutrition log, plan or
 * activities file, or the report cannot be written · 2 usage, date or week-reference error.
 *
 * This entry point deliberately does not use the shared logger, which creates a
 * logs/ directory in the working directory.
 */

import { parseArgs } from 'node:util';
import {
  analyzeDay,
  analyzeWeek,
  compareTraining,
  exitCodeFor,
  render,
  saveTrainingWeekReport,
  saveWeekReport,
} from '../analysis/index.js';

const USAGE =
  'Usage: npm run nutrition:analyze -- --date YYYY-MM-DD | --week <ref> [--training] [--no-save]';

const HELP = `
Nutrition Analysis

Prints one day's or one week's imported Fitatu intake compared with the nutritionist's
targets. A week is also saved as a markdown report unless --no-save is given. With
--training the week also shows planned versus recorded training.

${USAGE}

Options:
  -d, --date <YYYY-MM-DD>   Real local calendar date to analyse; prints only
  -w, --week <ref>          Week to analyse (Monday to Sunday), saved as a report:
                              YYYY-MM-DD  any day of the week
                              current     this week
                              last        last week
                              N           N weeks ago (0 is this week)
      --training            With --week: add the planned-versus-recorded training
                            comparison; it is printed and saved in the weekly report
      --no-save             With --week: print only, write nothing
  -h, --help                Show this help

Use either --date or --week.

Reads, relative to the current directory (the week is Monday to Sunday):
  data/nutrition/logs/<monday>_nutrition.json   imported intake (npm run fitatu:import)
  data/nutrition/plans/week-<monday>.json       nutrition targets (nutritionist plan)
  data/training/analysis/<monday>_activities.json
                                                recorded activities (npm run intervals:fetch);
                                                read only with --training

Writes only for --week without --no-save:
  reports/nutrition/<monday>_nutrition-week-report.md   replaced if it already exists

Results:
  logged       intake from the meal sum; per-nutrient status under / on target / over
               (tolerance ±10%), or "no target set" when the plan has no entry
  not logged   no imported meal rows for the day; intake unknown, never zero
  week         averages over the logged days, status counts, calorie spread, the previous
               week and factual observations; a week with no logged days saves nothing
  training     per day: planned sessions and minutes (nutritionist plan) against recorded
               activities, moving minutes and training load, flagged when recorded but not
               planned or planned but not recorded; a value that is missing is unknown,
               never zero, and sums say how many activities supplied one; no activities
               file prints "no training data"

Exit codes:
  0  analysed, not logged, or no logged days
  1  broken nutrition log, plan or activities file (the error names the file and field;
     an activity dated outside the week, a different week in the file or a duplicate
     activity id also counts), or the report cannot be written (an existing report is kept)
  2  missing, invalid, contradictory or unknown arguments
`;

class UsageError extends Error {}

interface CliOptions {
  date?: string;
  week?: string;
  isTraining: boolean;
  noSave: boolean;
  help: boolean;
}

function parseCliArgs(argv: string[]): CliOptions {
  try {
    const { values } = parseArgs({
      args: argv,
      options: {
        date: { type: 'string', short: 'd' },
        week: { type: 'string', short: 'w' },
        training: { type: 'boolean' },
        'no-save': { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
      strict: true,
      allowPositionals: false,
    });
    return {
      date: values.date,
      week: values.week,
      isTraining: values.training ?? false,
      noSave: values['no-save'] ?? false,
      help: values.help ?? false,
    };
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
}

function validate(options: CliOptions): void {
  if (options.date !== undefined && options.week !== undefined) {
    throw new UsageError('use either --date or --week, not both');
  }
  if (options.date === undefined && options.week === undefined) {
    throw new UsageError('--date or --week is required');
  }
  if (options.noSave && options.week === undefined) {
    throw new UsageError('--no-save is only valid with --week');
  }
  if (options.isTraining && options.week === undefined) {
    throw new UsageError('--training is only valid with --week');
  }
}

async function run(options: CliOptions): Promise<void> {
  if (options.date !== undefined) {
    process.stdout.write(render(await analyzeDay(options.date)));
    return;
  }

  const week = options.week as string;
  if (options.isTraining) {
    await runTraining(week, { isNoSave: options.noSave });
    return;
  }
  if (options.noSave) {
    process.stdout.write(render(await analyzeWeek(week)));
    return;
  }
  const saved = await saveWeekReport(week);
  process.stdout.write(render(saved.analysis));
  if (saved.saved) {
    process.stdout.write(
      `\n${saved.replaced ? 'Replaced existing report' : 'Saved'} ${saved.path}\n`
    );
  } else {
    process.stdout.write('\nNothing saved: no logged days.\n');
  }
}

async function runTraining(week: string, { isNoSave }: { isNoSave: boolean }): Promise<void> {
  if (isNoSave) {
    process.stdout.write(render(await compareTraining(week)));
    return;
  }
  const saved = await saveTrainingWeekReport(week);
  process.stdout.write(render(saved.comparison));
  if (saved.saved) {
    process.stdout.write(
      `\n${saved.replaced ? 'Replaced existing report' : 'Saved'} ${saved.path}\n`
    );
  } else {
    process.stdout.write('\nNothing saved: no logged days.\n');
  }
}

async function main(argv: string[]): Promise<number> {
  let options: CliOptions;
  try {
    options = parseCliArgs(argv);
    if (options.help) {
      process.stdout.write(HELP);
      return 0;
    }
    validate(options);
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`Error: ${error.message}\n${USAGE} (see --help)\n`);
      return 2;
    }
    throw error;
  }

  try {
    await run(options);
    return 0;
  } catch (error) {
    const code = exitCodeFor(error);
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error: ${message}\n${code === 2 ? `${USAGE} (see --help)\n` : ''}`);
    return code;
  }
}

main(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    process.stderr.write(`Unexpected error: ${String(error)}\n`);
    process.exitCode = 1;
  }
);

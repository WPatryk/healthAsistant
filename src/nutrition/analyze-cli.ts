#!/usr/bin/env tsx
/**
 * Nutrition Analysis CLI
 *
 * Prints one day's imported intake compared with the nutrition plan's target.
 * Reads data/ relative to the current working directory and writes nothing.
 *
 * Usage:
 *   npm run nutrition:analyze -- --date 2026-01-20
 *
 * Exit codes: 0 analysed or not logged · 1 broken nutrition log or plan · 2 usage or date error.
 *
 * This entry point deliberately does not use the shared logger, which creates a
 * logs/ directory in the working directory.
 */

import { parseArgs } from 'node:util';
import { analyzeDay, exitCodeFor, render } from '../analysis/index.js';

const USAGE = 'Usage: npm run nutrition:analyze -- --date YYYY-MM-DD';

const HELP = `
Nutrition Analysis

Prints one day's imported Fitatu intake compared with the nutritionist's target
for that date. Reads files only; writes nothing.

${USAGE}

Options:
  -d, --date <YYYY-MM-DD>   Real local calendar date to analyse (required)
  -h, --help                Show this help

Reads, relative to the current directory (the week is Monday to Sunday):
  data/nutrition/logs/<monday>_nutrition.json   imported intake (npm run fitatu:import)
  data/nutrition/plans/week-<monday>.json       nutrition targets (nutritionist plan)

Results:
  logged       intake from the meal sum; per-nutrient status under / on target / over
               (tolerance ±10%), or "no target set" when the plan has no entry
  not logged   no imported meal rows for the day; intake unknown, never zero

Exit codes:
  0  day analysed, or not logged
  1  broken nutrition log or plan (the error names the file and field)
  2  missing, invalid or unknown arguments
`;

class UsageError extends Error {}

function parseCliArgs(argv: string[]): { date?: string; help: boolean } {
  try {
    const { values } = parseArgs({
      args: argv,
      options: {
        date: { type: 'string', short: 'd' },
        help: { type: 'boolean', short: 'h' },
      },
      strict: true,
      allowPositionals: false,
    });
    return { date: values.date, help: values.help ?? false };
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
}

async function main(argv: string[]): Promise<number> {
  let options: { date?: string; help: boolean };
  try {
    options = parseCliArgs(argv);
    if (options.help) {
      process.stdout.write(HELP);
      return 0;
    }
    if (options.date === undefined) {
      throw new UsageError('--date is required');
    }
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`Error: ${error.message}\n${USAGE} (see --help)\n`);
      return 2;
    }
    throw error;
  }

  try {
    process.stdout.write(render(await analyzeDay(options.date)));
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

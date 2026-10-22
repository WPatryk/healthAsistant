/**
 * The subset of the stored activities file that training comparison reads (CONTRACTS §1.4).
 *
 * Validated against the actual producer, never narrower: `ActivityDataSchema` accepts `id`
 * as a string or a number, and `fetch-week-data.ts` stores the records in the envelope
 * `{ fetched_at, week_start, count, activities }`. Only `week_start` and `activities` are
 * read; `fetched_at` and `count` are not.
 */

import { z } from 'zod';
import { formatFieldPath, type FileValidation } from '../types/nutrition-types.js';
import { addDays, formatDate, isIsoDate, parseIsoDate } from '../utils/date-helpers.js';

/** Length of the `YYYY-MM-DD` prefix of `start_date_local`. */
const DATE_PREFIX_LENGTH = 10;

const OptionalNumber = z.number().finite().nullable().optional();

const ActivitySchema = z.object({
  id: z.union([z.string(), z.number()]).transform((value) => String(value)),
  start_date_local: z.string(),
  type: z.string(),
  /** Seconds */
  moving_time: OptionalNumber,
  icu_training_load: OptionalNumber,
});

const ActivitiesFileSchema = z.object({
  week_start: z.string(),
  activities: z.array(ActivitySchema),
});

export type Activity = z.infer<typeof ActivitySchema>;

/** The local calendar date of an activity: the `YYYY-MM-DD` prefix, no timezone conversion. */
export const activityDate = (activity: Pick<Activity, 'start_date_local'>): string =>
  activity.start_date_local.slice(0, DATE_PREFIX_LENGTH);

/**
 * Validate a stored activities file for the week starting `expectedWeekStart`. Rejects a
 * schema failure, a non-finite number, an envelope `week_start` other than the Monday in the
 * file name, an activity dated outside the week (or without a real date prefix) and
 * duplicate ids (compared as strings, so `123` and `"123"` are the same id).
 */
export function validateActivitiesFile(
  data: unknown,
  expectedWeekStart: string
): FileValidation<Activity[]> {
  const parsed = ActivitiesFileSchema.safeParse(data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      issue: {
        field: issue.path.length > 0 ? formatFieldPath(issue.path) : '(root)',
        message: issue.message,
      },
    };
  }
  const file = parsed.data;

  if (file.week_start !== expectedWeekStart) {
    return {
      ok: false,
      issue: {
        field: 'week_start',
        message: `expected ${expectedWeekStart} (from the file name), found "${file.week_start}"`,
      },
    };
  }

  const weekEnd = formatDate(addDays(parseIsoDate(expectedWeekStart), 6));
  const seen = new Set<string>();
  for (const [index, activity] of file.activities.entries()) {
    const date = activityDate(activity);
    if (!isIsoDate(date)) {
      return {
        ok: false,
        issue: {
          field: `activities[${index}].start_date_local`,
          message: `"${activity.start_date_local}" does not start with a real YYYY-MM-DD date`,
        },
      };
    }
    if (date < expectedWeekStart || date > weekEnd) {
      return {
        ok: false,
        issue: {
          field: `activities[${index}].start_date_local`,
          message: `${date} is outside the week ${expectedWeekStart} to ${weekEnd}`,
        },
      };
    }
    if (seen.has(activity.id)) {
      return {
        ok: false,
        issue: {
          field: `activities[${index}].id`,
          message: `"${activity.id}" appears more than once`,
        },
      };
    }
    seen.add(activity.id);
  }

  return { ok: true, data: file.activities };
}

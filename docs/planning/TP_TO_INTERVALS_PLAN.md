# Implementation Plan: TrainingPeaks to Intervals.icu Sync

## Coach parsing maintenance — 2026-10-18

Local tickets 03 and 16 on `fix/group-03-coach-workout-parsing` make unreadable or wrong-week calendar content abort before plan persistence and combined calendar sync. Confirmed rest days add no placeholder workout; compound text durations retain hours through conversion. An entirely empty week saves an empty workout list; existing sync rejects it before calendar access. See [Group 03 evidence](../../.planning/feature-hybrid-iteration-1/group-03/SUMMARY.md). Local browser fixture verification, focused checks and normal hooks (907 tests) pass; fresh independent review is CLEAR. [PR #23](https://github.com/WPatryk/healthAsistant/pull/23) is open and linked; merge remains pending. Live TrainingPeaks behavior is unverified. The design examples below remain historical proposals, not current scraper behavior.

**Version**: 2.4
**Date**: January 2026
**Status**: ✅ Feature Complete & Enhanced

**Last Updated**: 2026-01-08

## Current sync behavior — 2026-10-18

Local tickets 01 and 14 replace the positional fallback and the old equality check. Match by external ID, then by the same date and case-insensitive exact name; create a separate event when neither matches. Compare mapper-owned date, category, identity, name, duration, type, description and managed tags. Notes and zones are part of the description. Tag order and personal tags do not cause changes. Updates retain personal tags and leave unrelated metadata fields out of the update payload. Completed-session protection is unchanged.

See [group 01 evidence and review status](../../.planning/feature-hybrid-iteration-1/group-01/SUMMARY.md). The January status and implementation sketches below are historical; use current source signatures and tests rather than copying the sketches.

## Implementation Status

### ✅ Completed (Phases 1-6 + Enhancements)
- **Phase 1**: Research & Setup - API analysis, discipline mapping, test data
- **Phase 2**: Type Definitions - Extended EventData, added sync types & Zod schemas
- **Phase 3**: API Client Extension - createEvent(), updateEvent(), deleteEvent()
- **Phase 4**: Data Transformation - mapper.ts, conflict-resolver.ts
- **Phase 5**: Sync Logic - sync-week.ts, interactive.ts
- **Phase 6**: CLI Implementation - cli.ts, import-and-sync.ts, npm scripts, tested

### ✅ Recent Enhancements

**2026-01-08**:
- **Granular Tagging System**: Replaced single `trainingpeaks-sync` tag with multi-tag system
  - `tp-sync`: Base tag for all synced workouts (shorter, cleaner)
  - `tt-coach-plan`: Automatically added when workout has trainer notes
  - Activity type tags: `run`, `bike`, `swim`, `gym`, `yoga`, `rest`, `other`
  - Enables better filtering and organization in intervals.icu

**2026-01-07**:
- **Auto-Update Mode**: Added `--auto-update` / `-y` flag for non-interactive sync
- **Smart Workout Names**: Extract meaningful names from descriptions when title is "Untitled Workout"
- **Type Comparison**: Conflict detection now compares workout type (Run, Ride, Swim, etc.)
- **Schema Fixes**: Updated EventData schema to handle API color formats and numeric IDs
- **Discipline Inference**: Smart detection of workout type from content (spokojnie → Run, watts → Ride, etc.)

### 🧪 Testing Status

**✅ All Testing Complete**

- **Dry Run Testing**: ✅ Successful
  - 2025-12-22 week: 10 workouts detected, accurate preview
  - 2026-01-13 week: 7 workouts detected, accurate preview
  - API connection verified
  - Discipline mapping working (Strength→WeightTraining, Lap Swimming→Swim, etc.)

- **Live Sync Testing**: ✅ Successful
  - 2026-01-13 week: 7 events created in intervals.icu
  - Fixed EventData schema (id as number, nullable fields)
  - Events successfully uploaded and visible in intervals.icu calendar

- **Idempotency Testing**: ✅ Successful
  - Re-ran sync for 2026-01-13 week
  - Detected all 7 existing events (no duplicates created)
  - Prompted for conflict resolution on all 7 events
  - System correctly preserves user's choice

- **CLI Commands**: ✅ Both commands tested and working
  - `npm run intervals:sync` - ✅ Working (sync-only)
  - `npm run tp:import-and-sync` - ✅ Working (scrape + sync)
  - Help flags working correctly
  - Dry run mode working

- **Unit Tests**: ✅ All 470 tests passing (14 test files)
  - Type checking passing
  - ESLint passing
  - Pre-commit hooks working
  - Test coverage significantly improved beyond MVP requirements

### ✅ Feature Complete
- All phases (1-6) implemented and tested
- Documentation updated (README.md)
- Branch pushed to remote

**Quick Start**:
```bash
# Sunday evening workflow (scrape + sync)
npm run tp:import-and-sync -- --dry-run  # Preview first
npm run tp:import-and-sync                # Execute

# Sync only (if already scraped)
npm run intervals:sync -- --date 2026-01-13 --dry-run
npm run intervals:sync -- --date 2026-01-13

# Non-interactive sync (auto-update all conflicts)
npm run intervals:sync -- --date 2026-01-13 --auto-update
npm run intervals:sync -- --date 2026-01-13 -y  # Short form
```

**Files Created**:
- `src/types/intervals-types.ts` - Extended with sync types
- `src/types/intervals-schemas.ts` - Added validation schemas
- `src/clients/intervals-client.ts` - Added POST/PUT/DELETE methods
- `src/intervals/sync/mapper.ts` - TrainingPeaks → intervals.icu transformation
- `src/intervals/sync/conflict-resolver.ts` - Event matching & conflict detection
- `src/intervals/sync/sync-week.ts` - Main sync orchestration
- `src/intervals/sync/interactive.ts` - CLI conflict resolution prompts
- `src/intervals/sync/cli.ts` - intervals:sync CLI command
- `src/intervals/sync/import-and-sync.ts` - Combined scrape+sync workflow
- `package.json` - Added npm scripts: `intervals:sync`, `tp:import-and-sync`

---

## Goal

Enable **forward-looking** one-way synchronization of planned workouts from TrainingPeaks (scraped data) to intervals.icu, establishing intervals.icu as the central hub for training plans.

### Key Principles

1. **Forward-Looking Only**: Sync current week's plan (Monday-Sunday), primarily for upcoming days
2. **Preserve User Edits**: Never overwrite user's real-world adjustments in intervals.icu
3. **Idempotent**: Safe to re-run without creating duplicates
4. **Interactive**: Ask user for conflict resolution decisions
5. **Non-Destructive**: Skip completed workouts, preserve actual activity data

---

## Use Case & Typical Workflow

### Primary Use Case: Sunday Evening Planning

**When**: Sunday evening before the upcoming week
**Goal**: Import coach's plan from TrainingPeaks and sync to intervals.icu

**Workflow**:
```bash
# Step 1: Scrape next week's plan from TrainingPeaks
npm run scrape -- --date 2026-01-13

# Step 2: Sync the plan to intervals.icu
npm run tp:import-and-sync -- --date 2026-01-13

# This combined command will:
# - Scrape TrainingPeaks (if not already done)
# - Save to data/training/plans/trainer-plan-2026-01-13.json
# - Sync planned workouts to intervals.icu
# - Show summary of created/skipped events
```

**Result**: Coach's plan for Mon Jan 13 - Sun Jan 19 appears in intervals.icu calendar

---

## Design Decisions

All design decisions were made collaboratively to ensure the sync behavior matches real-world usage patterns.

### 1. Conflict Resolution

**Q: What happens if a workout already exists on the same day with similar name?**

**Decision**: **Interactive Mode** - Ask user for each conflict:
- Option A: Keep existing event (skip sync for this workout)
- Option B: Update existing event with TrainingPeaks data
- Option C: Create new event (keep both)

**Rationale**: User knows context (e.g., "I already adjusted this for injury recovery")

### 2. Workout Matching Logic

**Q: How do we match TrainingPeaks workouts to existing intervals.icu events?**

**Decision**: Multi-level matching strategy:

1. **Primary**: Match by `external_id` (e.g., `tp-sync-2026-01-13-am`)
2. **Secondary**: Match by date + name (case-insensitive)
3. **No identity match**: Create a separate event; date and position alone are insufficient.

**Name Matching**: Case-insensitive exact match
- ✅ "Easy Run" matches "easy run"
- ❌ "Easy Run" does NOT match "Easy Recovery Run"

### 3. Idempotency & Tracking

**Q: Can we safely re-run sync for the same week?**

**Decision**: **Yes** - Track synced events with both:
- `external_id`: `tp-sync-{date}-{am|pm|workout-index}`
- `tags`: Include `trainingpeaks-sync` tag

**Behavior on Re-run**:
- Events with matching `external_id`: Skip unchanged mapped content; resolve changed content interactively or with auto-update.
- Existing events without `external_id`: Match only by the same date and name; otherwise create separately.
- New workouts: Created

### 4. Batch vs Individual Operations

**Q: How to handle API calls for a full week?**

**Decision**: **Individual operations** (for MVP)
- Each workout = separate API call
- Simpler error handling
- Better progress reporting

**⚠️ Performance Note**: If sync is slow (>10 seconds for typical week), this will be **prioritized for optimization** in the immediate next iteration (batch operations or concurrent requests).

### 5. Error Handling During Sync

**Q: What if one workout fails to sync?**

**Decision**: **Continue with others, log errors**
- Skip the failed workout
- Continue syncing remaining workouts
- Report all failures at the end
- Save partial success results

**Rationale**: Partial success is better than all-or-nothing failure.

### 6. User Edits in intervals.icu

**Q: If user manually edited a workout in intervals.icu, what happens on re-sync?**

**Decision**: **intervals.icu wins** - Preserve user edits
- Never update events that exist (unless user explicitly chooses to in interactive mode)
- Only create missing planned workouts

**Rationale**: User's manual edits represent real-world adjustments (injury, fatigue, schedule changes) and should be preserved.

### 7. Completed Workouts

**Q: What about workouts that were already completed (actual activity exists)?**

**Decision**: **Skip entirely**
- Don't touch events that have actual activity data
- This shouldn't happen in normal workflow (we sync before the week starts)

**Detection**: If `event.category === 'ACTIVITY'` or has activity streams/data.

### 8. Rollback Capability

**Q: Should we support "undo sync"?**

**Decision**: **Not in MVP** - Add later if requested
- For MVP: Manual cleanup in intervals.icu if needed
- Future: Consider rollback command if users request it

### 9. Integration with Existing Workflows

**Q: Should sync trigger analysis or notify agents?**

**Decision**: **Just confirm success** - User controls when to run analysis
- After sync completes, show summary
- User manually runs `npm run intervals:analyze` when ready
- No automatic agent notifications

**Rationale**: User controls the workflow pace; automatic triggers could be surprising.

### 10. Workflow Integration

**Q: Should we combine scraping and syncing into one command?**

**Decision**: **Create new combined workflow** + keep individual commands

**New Command**: `npm run tp:import-and-sync`
- Automatically scrapes TrainingPeaks for specified week
- Saves JSON to data/training/plans/
- Syncs to intervals.icu
- Shows combined results

**Existing Commands** (still available):
- `npm run scrape -- --date 2026-01-13` (scrape only)
- `npm run intervals:sync -- --date 2026-01-13` (sync only, reads existing JSON)

### 11. Dry Run Output

**Q: How detailed should dry-run output be?**

**Decision**: **List each event**

**Example Output**:
```
Dry Run - No changes will be made
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Week: 2026-01-13 to 2026-01-19

Would CREATE:
  ✓ Mon 2026-01-13: Easy Run (40 min)
  ✓ Tue 2026-01-14: Bike Intervals (60 min)
  ✓ Wed 2026-01-15: Swim Technique (45 min)

Would SKIP (already exists):
  ⊘ Thu 2026-01-16: Tempo Run (already in calendar)

Would ASK (potential conflict):
  ? Fri 2026-01-17: Long Run (existing: "Long Run Modified")

Summary: 3 to create, 1 to skip, 1 conflict
```

### 12. Scope for MVP

**Q: Single week or multiple weeks?**

**Decision**: **Single week only**
- Sync one week at a time (Monday-Sunday)
- Future: Consider date range or multi-week if needed

---

## Historical proposed changes (January 2026)

### 1. Type Definitions

**File**: `src/types/intervals-types.ts`

```typescript
// ============================================================================
// Event Creation & Management Types
// ============================================================================

export interface CreateEventRequest {
  start_date_local: string; // YYYY-MM-DDTHH:mm:ss (e.g., "2026-01-13T00:00:00")
  category: 'WORKOUT';
  type: string; // Run, Ride, Swim, WeightTraining, etc.
  name: string;
  description?: string;
  moving_time?: number; // Duration in seconds
  distance?: number; // Distance in meters
  load_target?: number; // Target TSS/load
  color?: string; // Hex color code (e.g., "#4CAF50")
  external_id?: string; // For tracking TP sync (e.g., "tp-sync-2026-01-13-mon-am")
  tags?: string[]; // Include "trainingpeaks-sync"
}

export interface UpdateEventRequest extends Partial<CreateEventRequest> {
  id: string; // Event ID to update
}

export interface SyncResult {
  week_start: string;
  week_end: string;
  created: EventData[];
  updated: EventData[];
  skipped: Array<{ workout: Workout; reason: string }>;
  failed: Array<{ workout: Workout; error: string }>;
  conflicts: ConflictResolution[];
}

export interface ConflictResolution {
  workout: Workout;
  existingEvent: EventData;
  userChoice: 'keep_existing' | 'update' | 'create_new' | 'pending';
}

export interface SyncOptions {
  weekStartDate: string; // Monday YYYY-MM-DD
  isDryRun?: boolean;
  autoSkipCompleted?: boolean; // Default: true
  filePath?: string; // Optional: path to trainer-plan JSON file
}
```

**File**: `src/types/intervals-schemas.ts`

```typescript
import { z } from 'zod';

export const CreateEventRequestSchema = z.object({
  start_date_local: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/),
  category: z.literal('WORKOUT'),
  type: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  moving_time: z.number().int().positive().optional(),
  distance: z.number().positive().optional(),
  load_target: z.number().positive().optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  external_id: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

export const UpdateEventRequestSchema = CreateEventRequestSchema.partial().extend({
  id: z.string().min(1),
});

export const SyncOptionsSchema = z.object({
  weekStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  isDryRun: z.boolean().optional(),
  autoSkipCompleted: z.boolean().optional(),
  filePath: z.string().optional(),
});
```

### 2. Intervals API Client Extension

**File**: `src/clients/intervals-client.ts`

```typescript
/**
 * Create a new planned workout event
 */
public async createEvent(event: CreateEventRequest): Promise<EventData> {
  const validated = CreateEventRequestSchema.parse(event);

  const endpoint = `/athlete/${this.config.athlete_id}/events`;
  const response = await this.makeRequest<EventData>(
    endpoint,
    'POST',
    validated
  );

  return EventDataSchema.parse(response);
}

/**
 * Update an existing event
 */
public async updateEvent(id: string, event: UpdateEventRequest): Promise<EventData> {
  const validated = UpdateEventRequestSchema.parse(event);

  const endpoint = `/athlete/${this.config.athlete_id}/events/${id}`;
  const response = await this.makeRequest<EventData>(
    endpoint,
    'PUT',
    validated
  );

  return EventDataSchema.parse(response);
}

/**
 * Delete an event
 */
public async deleteEvent(id: string): Promise<void> {
  const endpoint = `/athlete/${this.config.athlete_id}/events/${id}`;
  await this.makeRequest<void>(endpoint, 'DELETE');
}

/**
 * Get events for a date range (for conflict detection)
 */
public async getEvents(
  startDate: string,
  endDate: string
): Promise<EventData[]> {
  const endpoint = `/athlete/${this.config.athlete_id}/events`;
  const params = {
    oldest: startDate,
    newest: endDate,
  };

  const response = await this.makeRequest<EventData[]>(endpoint, 'GET', undefined, params);
  return z.array(EventDataSchema).parse(response);
}
```

### 3. Data Transformation Layer

**File**: `src/intervals/sync/mapper.ts`

```typescript
import { Workout } from '../../scrapers/trainingpeaks-scraper.js';
import { CreateEventRequest } from '../../types/intervals-types.js';
import { formatDate } from '../../utils/date-helpers.js';

/**
 * Discipline mapping from TrainingPeaks to intervals.icu
 */
const DISCIPLINE_MAP: Record<string, string> = {
  Run: 'Run',
  Bike: 'Ride',
  Swim: 'Swim',
  Strength: 'WeightTraining',
  Yoga: 'Yoga',
  'Cross Training': 'Other',
  Rest: 'Rest',
};

/**
 * Generate external_id for tracking TrainingPeaks sync
 * Format: tp-sync-{date}-{time-of-day}
 *
 * @param date YYYY-MM-DD
 * @param index Workout index for the day (0, 1, 2...)
 */
export function generateExternalId(date: string, index: number): string {
  const timeOfDay = index === 0 ? 'am' : index === 1 ? 'pm' : `workout-${index}`;
  return `tp-sync-${date}-${timeOfDay}`;
}

/**
 * Map TrainingPeaks workout to intervals.icu event format
 *
 * @param workout TrainingPeaks workout data
 * @param index Workout index for the day (for external_id generation)
 * @returns intervals.icu event creation request
 */
export function mapTrainingPeaksToIntervals(
  workout: Workout,
  index: number
): CreateEventRequest {
  // Map discipline
  const type = DISCIPLINE_MAP[workout.discipline || 'Other'] || 'Other';

  // Generate name (use title or generate from type)
  const name = workout.description?.split('\n')[0] || `${type} Workout`;

  // Build description (combine all available info)
  const descriptionParts: string[] = [];
  if (workout.description) {
    descriptionParts.push(workout.description);
  }
  if (workout.trainer_notes) {
    descriptionParts.push(`\n**Coach Notes:**\n${workout.trainer_notes}`);
  }
  if (workout.zones) {
    descriptionParts.push(`\n**Zones:** ${workout.zones}`);
  }

  // Convert duration from minutes to seconds
  const moving_time = workout.duration_minutes
    ? workout.duration_minutes * 60
    : undefined;

  // Format start_date_local (intervals.icu expects ISO format with time)
  const start_date_local = `${workout.date}T00:00:00`;

  // Generate external_id for tracking
  const external_id = generateExternalId(workout.date, index);

  return {
    start_date_local,
    category: 'WORKOUT',
    type,
    name,
    description: descriptionParts.join('\n').trim() || undefined,
    moving_time,
    external_id,
    tags: ['trainingpeaks-sync'],
  };
}
```

### 4. Conflict Resolution

**File**: `src/intervals/sync/conflict-resolver.ts`

```typescript
import { Workout } from '../../scrapers/trainingpeaks-scraper.js';
import { EventData } from '../../types/intervals-types.js';
import { ConflictResolution } from '../../types/intervals-types.js';

/**
 * Match workouts to existing events
 *
 * Priority:
 * 1. Match by external_id
 * 2. Match by date + name (case-insensitive)
 * 3. Match by date + order
 */
export function findMatchingEvent(
  workout: Workout,
  workoutIndex: number,
  existingEvents: EventData[],
  externalId: string
): EventData | null {
  // Priority 1: Match by external_id
  const byExternalId = existingEvents.find(
    event => event.external_id === externalId
  );
  if (byExternalId) return byExternalId;

  // Get events for the same date
  const sameDate = existingEvents.filter(
    event => event.start_date_local.startsWith(workout.date)
  );

  if (sameDate.length === 0) return null;

  // Priority 2: Match by date + name (case-insensitive)
  const workoutName = workout.description?.split('\n')[0]?.toLowerCase() || '';
  const byName = sameDate.find(
    event => event.name?.toLowerCase() === workoutName
  );
  if (byName) return byName;

  // Priority 3: Match by date + order (if multiple workouts same day)
  if (workoutIndex < sameDate.length) {
    return sameDate[workoutIndex];
  }

  return null;
}

/**
 * Check if event is a completed workout (has actual activity data)
 */
export function isCompletedWorkout(event: EventData): boolean {
  // If category is ACTIVITY, it's completed
  if (event.category === 'ACTIVITY') return true;

  // If it has activity-specific data (actual moving_time, power, etc.)
  // Note: This is a heuristic - adjust based on actual intervals.icu API behavior
  return false; // For MVP, rely on category only
}

/**
 * Determine if two events are identical (no need to update)
 */
export function areEventsIdentical(
  workout: Workout,
  event: EventData
): boolean {
  // Simple comparison for MVP
  // Future: Deep comparison of all fields

  const workoutName = workout.description?.split('\n')[0] || '';
  const workoutDurationSec = workout.duration_minutes ? workout.duration_minutes * 60 : 0;

  return (
    event.name === workoutName &&
    event.moving_time === workoutDurationSec
  );
}
```

### 5. Sync Logic

**File**: `src/intervals/sync/sync-week.ts`

```typescript
import { IntervalsApiClient } from '../../clients/intervals-client.js';
import { Workout } from '../../scrapers/trainingpeaks-scraper.js';
import {
  SyncOptions,
  SyncResult,
  EventData,
  ConflictResolution
} from '../../types/intervals-types.js';
import { loadTrainerPlan } from '../../repositories/trainer-plan-repository.js';
import { getWeekDates, formatDate } from '../../utils/date-helpers.js';
import { mapTrainingPeaksToIntervals, generateExternalId } from './mapper.js';
import {
  findMatchingEvent,
  isCompletedWorkout,
  areEventsIdentical,
} from './conflict-resolver.js';
import { askUserForConflictResolution } from './interactive.js';
import { logger } from '../../utils/logger.js';

/**
 * Sync TrainingPeaks week to intervals.icu
 */
export async function syncWeek(
  client: IntervalsApiClient,
  options: SyncOptions
): Promise<SyncResult> {
  const { weekStartDate, isDryRun = false, autoSkipCompleted = true } = options;

  logger.info(`\nSyncing week: ${weekStartDate}`);
  if (isDryRun) {
    logger.info('DRY RUN - No changes will be made\n');
  }

  // Calculate week range
  const weekDates = getWeekDates(weekStartDate);
  const monday = formatDate(weekDates[0]);
  const sunday = formatDate(weekDates[6]);

  // Load TrainingPeaks plan
  logger.info(`Loading trainer plan for week ${monday}...`);
  const trainerPlan = await loadTrainerPlan(options.filePath || monday);

  if (!trainerPlan || trainerPlan.workouts.length === 0) {
    throw new Error(`No trainer plan found for week ${monday}`);
  }

  // Fetch existing events from intervals.icu
  logger.info(`Fetching existing events from intervals.icu...`);
  const existingEvents = await client.getEvents(monday, sunday);
  logger.info(`Found ${existingEvents.length} existing events\n`);

  // Process each workout
  const result: SyncResult = {
    week_start: monday,
    week_end: sunday,
    created: [],
    updated: [],
    skipped: [],
    failed: [],
    conflicts: [],
  };

  // Group workouts by date for proper ordering
  const workoutsByDate = new Map<string, Workout[]>();
  for (const workout of trainerPlan.workouts) {
    if (!workoutsByDate.has(workout.date)) {
      workoutsByDate.set(workout.date, []);
    }
    workoutsByDate.get(workout.date)!.push(workout);
  }

  // Process each day's workouts
  for (const [date, workouts] of workoutsByDate.entries()) {
    for (let i = 0; i < workouts.length; i++) {
      const workout = workouts[i];

      try {
        await processWorkout(
          client,
          workout,
          i,
          existingEvents,
          result,
          isDryRun,
          autoSkipCompleted
        );
      } catch (error) {
        result.failed.push({
          workout,
          error: error instanceof Error ? error.message : String(error),
        });
        logger.error(`Failed to sync ${workout.date} ${workout.description}: ${error}`);
      }
    }
  }

  // Print summary
  printSyncSummary(result, isDryRun);

  return result;
}

/**
 * Process a single workout
 */
async function processWorkout(
  client: IntervalsApiClient,
  workout: Workout,
  index: number,
  existingEvents: EventData[],
  result: SyncResult,
  isDryRun: boolean,
  autoSkipCompleted: boolean
): Promise<void> {
  // Generate external_id
  const externalId = generateExternalId(workout.date, index);

  // Find matching event
  const matchingEvent = findMatchingEvent(workout, index, existingEvents, externalId);

  // Skip completed workouts
  if (matchingEvent && autoSkipCompleted && isCompletedWorkout(matchingEvent)) {
    result.skipped.push({
      workout,
      reason: 'Already completed (has activity data)',
    });
    logger.info(`⊘ ${workout.date}: ${workout.description} (completed - skipping)`);
    return;
  }

  // Map workout to intervals.icu format
  const eventRequest = mapTrainingPeaksToIntervals(workout, index);

  // No matching event - CREATE
  if (!matchingEvent) {
    if (isDryRun) {
      logger.info(`✓ Would CREATE: ${workout.date} - ${eventRequest.name} (${workout.duration_minutes} min)`);
    } else {
      const created = await client.createEvent(eventRequest);
      result.created.push(created);
      logger.success(`✓ Created: ${workout.date} - ${eventRequest.name}`);
    }
    return;
  }

  // Matching event found - check if identical
  if (areEventsIdentical(workout, matchingEvent)) {
    result.skipped.push({
      workout,
      reason: 'Identical to existing event',
    });
    logger.info(`⊘ ${workout.date}: ${workout.description} (already exists - identical)`);
    return;
  }

  // Conflict detected - ask user
  if (!isDryRun) {
    const resolution = await askUserForConflictResolution(workout, matchingEvent);

    if (resolution === 'keep_existing') {
      result.skipped.push({
        workout,
        reason: 'User chose to keep existing event',
      });
      logger.info(`⊘ ${workout.date}: Keeping existing event`);
    } else if (resolution === 'update') {
      const updated = await client.updateEvent(matchingEvent.id, eventRequest);
      result.updated.push(updated);
      logger.success(`✓ Updated: ${workout.date} - ${eventRequest.name}`);
    } else if (resolution === 'create_new') {
      const created = await client.createEvent(eventRequest);
      result.created.push(created);
      logger.success(`✓ Created new: ${workout.date} - ${eventRequest.name}`);
    }
  } else {
    logger.warn(`? Would ASK: ${workout.date} - Conflict with "${matchingEvent.name}"`);
  }
}

/**
 * Print sync summary
 */
function printSyncSummary(result: SyncResult, isDryRun: boolean): void {
  const prefix = isDryRun ? 'Would have' : 'Completed';

  console.log('\n' + '═'.repeat(60));
  console.log(`Sync Summary (${result.week_start} to ${result.week_end})`);
  console.log('═'.repeat(60));
  console.log(`${prefix} created:  ${result.created.length} events`);
  console.log(`${prefix} updated:  ${result.updated.length} events`);
  console.log(`Skipped:           ${result.skipped.length} events`);
  console.log(`Failed:            ${result.failed.length} events`);
  console.log('═'.repeat(60) + '\n');

  if (result.failed.length > 0) {
    console.log('Failures:');
    for (const failure of result.failed) {
      console.log(`  ✗ ${failure.workout.date} ${failure.workout.description}: ${failure.error}`);
    }
    console.log();
  }
}
```

### 6. Interactive Conflict Resolution

**File**: `src/intervals/sync/interactive.ts`

```typescript
import readline from 'readline';
import { Workout } from '../../scrapers/trainingpeaks-scraper.js';
import { EventData } from '../../types/intervals-types.js';

/**
 * Ask user how to resolve a conflict
 */
export async function askUserForConflictResolution(
  workout: Workout,
  existingEvent: EventData
): Promise<'keep_existing' | 'update' | 'create_new'> {
  console.log('\n' + '─'.repeat(60));
  console.log('⚠️  CONFLICT DETECTED');
  console.log('─'.repeat(60));
  console.log(`Date: ${workout.date} (${workout.day})`);
  console.log();
  console.log('TrainingPeaks Workout:');
  console.log(`  Name: ${workout.description?.split('\n')[0] || 'N/A'}`);
  console.log(`  Duration: ${workout.duration_minutes || 'N/A'} min`);
  console.log(`  Type: ${workout.discipline || 'N/A'}`);
  console.log();
  console.log('Existing intervals.icu Event:');
  console.log(`  Name: ${existingEvent.name || 'N/A'}`);
  console.log(`  Duration: ${existingEvent.moving_time ? Math.round(existingEvent.moving_time / 60) : 'N/A'} min`);
  console.log(`  Type: ${existingEvent.type || 'N/A'}`);
  console.log('─'.repeat(60));
  console.log();
  console.log('What would you like to do?');
  console.log('  1) Keep existing event (skip this sync)');
  console.log('  2) Update existing event with TrainingPeaks data');
  console.log('  3) Create new event (keep both)');
  console.log();

  const answer = await askQuestion('Enter choice (1/2/3): ');

  switch (answer.trim()) {
    case '1':
      return 'keep_existing';
    case '2':
      return 'update';
    case '3':
      return 'create_new';
    default:
      console.log('Invalid choice, defaulting to keep existing event');
      return 'keep_existing';
  }
}

/**
 * Helper to ask a question and get user input
 */
function askQuestion(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}
```

### 7. CLI Implementation

**File**: `src/intervals/sync/cli.ts`

```typescript
#!/usr/bin/env node
/**
 * TrainingPeaks to intervals.icu Sync CLI
 *
 * Syncs planned workouts from TrainingPeaks (JSON files) to intervals.icu calendar.
 */

import { IntervalsApiClient } from '../../clients/intervals-client.js';
import { loadIntervalsConfig } from '../../utils/credentials.js';
import { syncWeek } from './sync-week.js';
import { calculateMondayFromOptions, BaseWeekOptions } from '../../utils/cli-helpers.js';
import { logger } from '../../utils/logger.js';

interface SyncCliOptions extends BaseWeekOptions {
  'dry-run'?: boolean;
  file?: string;
}

async function main() {
  const args = process.argv.slice(2);

  // Show help
  if (args.includes('--help') || args.includes('-h')) {
    showHelp();
    process.exit(0);
  }

  // Parse arguments
  const options: SyncCliOptions = {
    'dry-run': args.includes('--dry-run'),
  };

  // Parse date
  const dateIndex = args.findIndex(arg => arg === '--date');
  if (dateIndex !== -1 && args[dateIndex + 1]) {
    options.date = args[dateIndex + 1];
  }

  // Parse file
  const fileIndex = args.findIndex(arg => arg === '--file');
  if (fileIndex !== -1 && args[fileIndex + 1]) {
    options.file = args[fileIndex + 1];
  }

  // Parse week
  const weekIndex = args.findIndex(arg => arg === '--week');
  if (weekIndex !== -1 && args[weekIndex + 1]) {
    options.week = args[weekIndex + 1];
  }

  // Calculate Monday
  const monday = calculateMondayFromOptions(options);

  // Load intervals.icu config
  const config = loadIntervalsConfig();
  const client = new IntervalsApiClient(config);

  // Run sync
  try {
    const result = await syncWeek(client, {
      weekStartDate: monday,
      isDryRun: options['dry-run'],
      filePath: options.file,
    });

    // Exit with error code if there were failures
    if (result.failed.length > 0) {
      process.exit(1);
    }
  } catch (error) {
    logger.error(`Sync failed: ${error}`);
    process.exit(1);
  }
}

function showHelp() {
  console.log(`
TrainingPeaks to intervals.icu Sync

Usage:
  npm run intervals:sync [options]

Options:
  --date <YYYY-MM-DD>   Specific date (will find Monday of that week)
  --week <last|this|next>  Relative week (default: this)
  --file <path>         Path to trainer plan JSON file
  --dry-run             Preview changes without syncing
  -h, --help            Show this help

Examples:
  # Sync current week (dry run first)
  npm run intervals:sync -- --dry-run
  npm run intervals:sync

  # Sync specific week
  npm run intervals:sync -- --date 2026-01-13

  # Sync from specific file
  npm run intervals:sync -- --file data/training/plans/trainer-plan-2026-01-13.json

  # Sync next week (Sunday evening workflow)
  npm run intervals:sync -- --week next
`);
}

main();
```

### 8. Combined Workflow

**File**: `src/intervals/sync/import-and-sync.ts`

```typescript
#!/usr/bin/env node
/**
 * Combined TrainingPeaks Import and Sync Workflow
 *
 * 1. Scrapes TrainingPeaks for the specified week
 * 2. Saves to JSON file
 * 3. Syncs to intervals.icu
 */

import { scrapeTrainingPeaks } from '../../scrapers/trainingpeaks-scraper.js';
import { IntervalsApiClient } from '../../clients/intervals-client.js';
import { loadIntervalsConfig, loadTrainingPeaksCredentials } from '../../utils/credentials.js';
import { syncWeek } from './sync-week.js';
import { calculateMondayFromOptions, BaseWeekOptions } from '../../utils/cli-helpers.js';
import { logger } from '../../utils/logger.js';
import { PATHS } from '../../utils/config.js';
import { resolve } from 'path';

interface ImportSyncOptions extends BaseWeekOptions {
  'dry-run'?: boolean;
  'skip-scrape'?: boolean;
  headless?: boolean;
}

async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    showHelp();
    process.exit(0);
  }

  // Parse arguments
  const options: ImportSyncOptions = {
    'dry-run': args.includes('--dry-run'),
    'skip-scrape': args.includes('--skip-scrape'),
    headless: !args.includes('--no-headless'),
  };

  const dateIndex = args.findIndex(arg => arg === '--date');
  if (dateIndex !== -1 && args[dateIndex + 1]) {
    options.date = args[dateIndex + 1];
  }

  const weekIndex = args.findIndex(arg => arg === '--week');
  if (weekIndex !== -1 && args[weekIndex + 1]) {
    options.week = args[weekIndex + 1];
  }

  const monday = calculateMondayFromOptions(options);

  logger.info('═'.repeat(60));
  logger.info('TrainingPeaks Import & Sync to intervals.icu');
  logger.info('═'.repeat(60));
  logger.info(`Week: ${monday}`);
  logger.info(`Dry Run: ${options['dry-run'] ? 'Yes' : 'No'}`);
  logger.info('═'.repeat(60) + '\n');

  // Step 1: Scrape TrainingPeaks (if not skipped)
  let filePath = resolve(PATHS.TRAINING_PLANS_DIR, `trainer-plan-${monday}.json`);

  if (!options['skip-scrape']) {
    logger.info('Step 1: Scraping TrainingPeaks...\n');

    const tpCreds = loadTrainingPeaksCredentials();
    const weekData = await scrapeTrainingPeaks(monday, options.headless);

    if (!weekData) {
      logger.error('Failed to scrape TrainingPeaks');
      process.exit(1);
    }

    logger.success(`✓ Scraped ${weekData.workouts.length} workouts\n`);
  } else {
    logger.info('Step 1: Skipping scrape (using existing file)\n');
  }

  // Step 2: Sync to intervals.icu
  logger.info('Step 2: Syncing to intervals.icu...\n');

  const intervalsConfig = loadIntervalsConfig();
  const client = new IntervalsApiClient(intervalsConfig);

  try {
    const result = await syncWeek(client, {
      weekStartDate: monday,
      isDryRun: options['dry-run'],
      filePath,
    });

    logger.info('\n' + '═'.repeat(60));
    logger.success('✓ Import and sync completed successfully!');
    logger.info('═'.repeat(60) + '\n');

    if (result.failed.length > 0) {
      process.exit(1);
    }
  } catch (error) {
    logger.error(`\nSync failed: ${error}`);
    process.exit(1);
  }
}

function showHelp() {
  console.log(`
TrainingPeaks Import & Sync to intervals.icu

Combined workflow: Scrape TrainingPeaks + Sync to intervals.icu

Usage:
  npm run tp:import-and-sync [options]

Options:
  --date <YYYY-MM-DD>   Specific date (will find Monday of that week)
  --week <last|this|next>  Relative week (default: next)
  --skip-scrape         Skip scraping (use existing JSON file)
  --dry-run             Preview changes without syncing
  --no-headless         Show browser during scraping
  -h, --help            Show this help

Examples:
  # Sunday evening: Import next week's plan
  npm run tp:import-and-sync -- --week next

  # Import and sync specific week
  npm run tp:import-and-sync -- --date 2026-01-13

  # Dry run first to preview
  npm run tp:import-and-sync -- --week next --dry-run

  # Sync only (skip scraping if already done)
  npm run tp:import-and-sync -- --week next --skip-scrape
`);
}

main();
```

### 9. Package.json Scripts

**File**: `package.json`

```json
{
  "scripts": {
    "intervals:sync": "tsx src/intervals/sync/cli.ts",
    "tp:import-and-sync": "tsx src/intervals/sync/import-and-sync.ts"
  }
}
```

---

## Implementation Steps

### Phase 1: Research & Setup (2-3 hours)

1. **Research intervals.icu Events API**
   - Review Swagger docs: https://intervals.icu/api/v1/docs/swagger-ui/index.html
   - Document exact POST/PUT/DELETE endpoints
   - Verify event schema and required fields
   - Check rate limits

2. **Define Discipline Mapping**
   - Map all TrainingPeaks types to intervals.icu types
   - Test with sample data

3. **Setup Test Data**
   - Create sample trainer-plan JSON files for testing
   - Prepare test intervals.icu environment

### Phase 2: Type Definitions (1-2 hours)

4. **Add Event Types** (`src/types/intervals-types.ts`)
   - CreateEventRequest interface
   - UpdateEventRequest interface
   - SyncResult interface
   - ConflictResolution interface

5. **Add Zod Schemas** (`src/types/intervals-schemas.ts`)
   - Validation for all new types

### Phase 3: API Client Extension (3-4 hours)

6. **Implement createEvent()** in `intervals-client.ts`
7. **Implement updateEvent()** in `intervals-client.ts`
8. **Implement deleteEvent()** in `intervals-client.ts`
9. **Implement getEvents()** for conflict detection
10. **Add rate limit handling** (reuse existing retry logic)

### Phase 4: Data Transformation (2-3 hours)

11. **Create mapper.ts**
    - Implement mapTrainingPeaksToIntervals()
    - Implement generateExternalId()
    - Add discipline mapping

12. **Create conflict-resolver.ts**
    - Implement findMatchingEvent()
    - Implement isCompletedWorkout()
    - Implement areEventsIdentical()

### Phase 5: Sync Logic (4-5 hours)

13. **Create sync-week.ts**
    - Implement syncWeek() main function
    - Implement processWorkout() helper
    - Add progress logging
    - Add error handling

14. **Create interactive.ts**
    - Implement askUserForConflictResolution()
    - Format conflict display nicely

### Phase 6: CLI Implementation (2-3 hours)

15. **Create cli.ts** for intervals:sync command
16. **Create import-and-sync.ts** for combined workflow
17. **Add npm scripts** to package.json
18. **Test CLI argument parsing**

### Phase 7: Testing (4-5 hours)

19. **Unit Tests - Mapper**
    - Test all discipline mappings
    - Test external_id generation
    - Test edge cases

20. **Unit Tests - Conflict Resolver**
    - Test matching logic
    - Test completed workout detection

21. **Unit Tests - API Client**
    - Mock fetch for POST/PUT/DELETE
    - Test error handling

22. **Integration Test - Sync Logic**
    - Mock API client
    - Test full sync flow

23. **Manual Testing**
    - Dry run with real data
    - Live sync to test intervals.icu account
    - Verify calendar updates

### Phase 8: Documentation (1-2 hours)

24. **Update README.md** with sync commands
25. **Create SYNC_GUIDE.md** with usage examples
26. **Update agent context** if needed
27. **Add inline code documentation**

---

## Verification Plan

### Automated Tests

**Location**: `tests/unit/intervals/sync/`

#### 1. Mapper Tests (`mapper.test.ts`)
```typescript
describe('mapTrainingPeaksToIntervals', () => {
  it('should map Run discipline correctly', () => {});
  it('should convert duration from minutes to seconds', () => {});
  it('should generate external_id correctly', () => {});
  it('should handle missing optional fields', () => {});
});
```

**Run**: `npx vitest tests/unit/intervals/sync/mapper.test.ts`

#### 2. Conflict Resolver Tests (`conflict-resolver.test.ts`)
```typescript
describe('findMatchingEvent', () => {
  it('should match by external_id first', () => {});
  it('should fall back to name matching', () => {});
  it('should match by order for same-day workouts', () => {});
});
```

**Run**: `npx vitest tests/unit/intervals/sync/conflict-resolver.test.ts`

#### 3. API Client Tests (`intervals-client.test.ts`)
```typescript
describe('IntervalsApiClient - Events', () => {
  it('should create event with correct request', () => {});
  it('should update event with correct request', () => {});
  it('should handle API errors gracefully', () => {});
});
```

**Run**: `npx vitest tests/unit/clients/intervals-client.test.ts`

### Manual Verification

#### 1. Dry Run
```bash
npm run intervals:sync -- --date 2026-01-13 --dry-run
```

**Verify**:
- Lists events that would be created
- Shows conflicts that would require user input
- No actual API calls made

#### 2. Live Sync (Test Week)
```bash
# Use a test week in the future
npm run intervals:sync -- --date 2026-01-13
```

**Verify**:
- Events appear in intervals.icu calendar
- external_id and tags are set correctly
- Descriptions include all TrainingPeaks data

#### 3. Re-run Sync (Idempotency Test)
```bash
# Run again for same week
npm run intervals:sync -- --date 2026-01-13
```

**Verify**:
- No duplicates created
- All events skipped as "already exists"

#### 4. Combined Workflow
```bash
npm run tp:import-and-sync -- --week next
```

**Verify**:
- Scrapes TrainingPeaks
- Syncs to intervals.icu
- Shows combined summary

---

## Timeline Estimate

| Phase | Tasks | Estimated Time |
|-------|-------|----------------|
| **Phase 1**: Research & Setup | 1-3 | 2-3 hours |
| **Phase 2**: Type Definitions | 4-5 | 1-2 hours |
| **Phase 3**: API Client Extension | 6-10 | 3-4 hours |
| **Phase 4**: Data Transformation | 11-12 | 2-3 hours |
| **Phase 5**: Sync Logic | 13-14 | 4-5 hours |
| **Phase 6**: CLI Implementation | 15-18 | 2-3 hours |
| **Phase 7**: Testing | 19-23 | 4-5 hours |
| **Phase 8**: Documentation | 24-27 | 1-2 hours |
| **TOTAL** | **27 tasks** | **19-27 hours** |

---

## Performance Considerations

### Current Approach (MVP)

**Individual API calls** for each workout:
- Week with 7 workouts = 7+ API calls
- Expected time: ~5-10 seconds for typical week

**⚠️ If Performance is Slow**:
- This will be **prioritized for immediate optimization** in the next iteration
- Options:
  - Batch create operations (if API supports)
  - Concurrent requests with rate limiting
  - Caching and smart diffing

---

## Edge Cases & Error Handling

### Edge Cases Handled

1. **No trainer plan file**: Clear error message
2. **Empty week (rest week)**: Skip gracefully
3. **Multiple workouts same day**: Match by order
4. **Completed workout exists**: Skip (don't touch)
5. **API rate limit**: Retry with backoff
6. **Network failure mid-sync**: Report partial success
7. **Invalid workout data**: Skip, log error, continue

### Error Messages

All errors should be:
- **Clear**: Explain what went wrong
- **Actionable**: Suggest how to fix
- **Logged**: Save to log file for debugging

---

## Future Enhancements (Post-MVP)

### Short Term
- [ ] Batch create operations for better performance
- [ ] Rollback command (`npm run intervals:rollback -- --sync-id <id>`)
- [🚧] **Auto-detect changes and sync only modified workouts** (In Progress - branch: `feature/auto-detect-changes`)

### Medium Term
- [ ] Bi-directional sync (intervals.icu → TrainingPeaks notes)
- [ ] Sync multiple weeks at once
- [ ] Integration with `/plan-week` workflow

### Long Term
- [ ] Real-time sync via webhooks
- [ ] Conflict resolution presets (user preferences)
- [ ] Sync history and analytics

---

## Success Criteria

- [x] Can sync a week's plan from TrainingPeaks to intervals.icu
- [x] Events appear correctly in intervals.icu calendar with all metadata
- [x] Idempotent: Re-running doesn't create duplicates
- [x] Interactive conflict resolution works smoothly
- [x] Dry-run mode accurately previews changes
- [x] Skips completed workouts automatically
- [x] Combined workflow (`tp:import-and-sync`) works end-to-end
- [x] 80%+ test coverage on new code (470 tests passing - 14 test files)
- [x] Documentation is clear and comprehensive
- [x] Error messages are helpful
- [x] **ENHANCEMENT**: Auto-update mode (`-y`) for non-interactive sync
- [x] **ENHANCEMENT**: Smart workout name extraction from descriptions
- [x] **ENHANCEMENT**: Type comparison in conflict detection
- [x] **ENHANCEMENT**: Granular tagging system (tp-sync, tt-coach-plan, activity types)

---

## Notes

- **Sunday Evening Workflow**: This is the primary use case - importing next week's plan
- **Forward-Looking Only**: We sync current week's plan, primarily for upcoming days
- **Preserve User Edits**: intervals.icu is source of truth for actual training data
- **Interactive Mode**: User decides conflict resolution (not automatic overwrites)
- **Partial Success OK**: Better to sync 6 out of 7 workouts than fail entirely

---

**Last Updated**: January 8, 2026
**Status**: ✅ Feature Complete - Production Ready
**Version**: 2.4

**Current State**:
- All MVP requirements implemented and tested
- 4 bonus enhancements beyond original specification
- 470 tests passing across 14 test files
- Successfully used in production for weekly planning

**Next Steps** (Optional Enhancements):
- Consider implementing "Auto-detect changes" for optimized sync performance
- Evaluate need for batch operations if sync performance becomes an issue
- Explore bi-directional sync if user feedback indicates value

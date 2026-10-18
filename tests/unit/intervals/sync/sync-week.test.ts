import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IntervalsApiClient } from '../../../../src/clients/intervals-client.js';
import { syncWeek } from '../../../../src/intervals/sync/sync-week.js';
import { askUserForConflictResolution } from '../../../../src/intervals/sync/interactive.js';
import type {
  EventData,
  SyncOptions,
  TrainingPeaksWorkout,
} from '../../../../src/types/intervals-types.js';

vi.mock('../../../../src/intervals/sync/interactive.js', () => ({
  askUserForConflictResolution: vi.fn(),
}));
vi.mock('../../../../src/utils/logger.js', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  createLogger: () => ({ info: vi.fn() }),
}));

const getEvents = vi.fn<IntervalsApiClient['getEvents']>();
const createEvent = vi.fn<IntervalsApiClient['createEvent']>();
const updateEvent = vi.fn<IntervalsApiClient['updateEvent']>();

const workout: TrainingPeaksWorkout = {
  day: 'Monday',
  date: '2026-10-19',
  discipline: 'Running',
  description: 'Easy Run\nKeep it easy',
  duration_minutes: 40,
};
const unrelatedEvent: EventData = {
  id: 'manual-gym-77',
  athlete_id: 'athlete-test',
  start_date_local: '2026-10-19T18:00:00',
  category: 'WORKOUT',
  name: 'Gym',
  type: 'WeightTraining',
};
const expectedPayload = {
  start_date_local: '2026-10-19T00:00:00',
  category: 'WORKOUT',
  type: 'Run',
  name: 'Easy Run',
  description: 'Easy Run\nKeep it easy',
  moving_time: 2400,
  external_id: 'tp-sync-2026-10-19-am',
  tags: ['tp-sync', 'run'],
};
const matchingEvent: EventData = {
  id: 'coach-run-42',
  athlete_id: 'athlete-test',
  start_date_local: '2026-10-19T00:00:00',
  category: 'WORKOUT',
  external_id: 'tp-sync-2026-10-19-am',
  name: 'Old Run',
  type: 'Run',
  moving_time: 2400,
};

describe('weekly calendar sync', () => {
  let directory: string;
  let client: IntervalsApiClient;
  let plannedWorkout: TrainingPeaksWorkout;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'calendar-sync-'));
    plannedWorkout = { ...workout };
    client = new IntervalsApiClient({
      athlete_id: 'athlete-test',
      api_key: 'offline-test-key',
      base_url: 'https://offline.invalid',
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        throw new Error('Unexpected network request');
      })
    );
    vi.spyOn(console, 'log').mockImplementation(() => {});
    getEvents.mockResolvedValue([unrelatedEvent]);
    vi.spyOn(client, 'getEvents').mockImplementation(getEvents);
    createEvent.mockResolvedValue({ ...matchingEvent, id: 'new-run-99' });
    vi.spyOn(client, 'createEvent').mockImplementation(createEvent);
    updateEvent.mockResolvedValue(matchingEvent);
    vi.spyOn(client, 'updateEvent').mockImplementation(updateEvent);
    vi.mocked(askUserForConflictResolution).mockResolvedValue('update');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    rmSync(directory, { recursive: true, force: true });
  });

  function runSync(options: Partial<SyncOptions> = {}) {
    const filePath = join(directory, 'trainer-plan.json');
    writeFileSync(filePath, JSON.stringify({ workouts: [plannedWorkout] }));
    return syncWeek(client, { weekStartDate: '2026-10-19', filePath, ...options });
  }

  it.each([
    { mode: 'interactive', autoUpdate: false, isDryRun: false },
    { mode: 'automatic', autoUpdate: true, isDryRun: false },
    { mode: 'dry-run', autoUpdate: false, isDryRun: true },
  ])('creates separately from an unrelated event in $mode mode', async (options) => {
    const result = await runSync(options);

    expect(result.failed).toEqual([]);
    expect(result.created).toHaveLength(1);
    expect(result.updated).toEqual([]);
    expect(result.conflicts).toEqual([]);
    expect(updateEvent).not.toHaveBeenCalled();
    expect(askUserForConflictResolution).not.toHaveBeenCalled();
    if (options.isDryRun) {
      expect(createEvent).not.toHaveBeenCalled();
    } else {
      expect(createEvent).toHaveBeenCalledWith(expectedPayload);
    }
  });

  it.each([
    { mode: 'interactive', autoUpdate: false, isDryRun: false },
    { mode: 'automatic', autoUpdate: true, isDryRun: false },
    { mode: 'dry-run', autoUpdate: false, isDryRun: true },
  ])('targets the external identity ahead of unrelated events in $mode mode', async (options) => {
    getEvents.mockResolvedValue([unrelatedEvent, matchingEvent]);
    const result = await runSync(options);

    expect(result.failed).toEqual([]);
    expect(createEvent).not.toHaveBeenCalled();
    if (options.isDryRun) {
      expect(updateEvent).not.toHaveBeenCalled();
      expect(result.conflicts.map((conflict) => conflict.existingEvent.id)).toEqual([
        'coach-run-42',
      ]);
      expect(askUserForConflictResolution).not.toHaveBeenCalled();
    } else {
      expect(updateEvent).toHaveBeenCalledWith('coach-run-42', expectedPayload);
    }
  });

  it('keeps the accepted same-date name match', async () => {
    getEvents.mockResolvedValue([
      unrelatedEvent,
      { ...matchingEvent, external_id: undefined, name: 'easy run' },
    ]);
    await runSync({ autoUpdate: true });
    expect(updateEvent).toHaveBeenCalledWith('coach-run-42', expectedPayload);
    expect(createEvent).not.toHaveBeenCalled();
  });

  it.each([false, true])(
    'protects completed matching sessions with autoUpdate=%s',
    async (autoUpdate) => {
      getEvents.mockResolvedValue([unrelatedEvent, { ...matchingEvent, category: 'ACTIVITY' }]);
      const result = await runSync({ autoUpdate });
      expect(result.skipped.map((entry) => entry.reason)).toEqual([
        'Already completed (has activity data)',
      ]);
      expect(result.failed).toEqual([]);
      expect(createEvent).not.toHaveBeenCalled();
      expect(updateEvent).not.toHaveBeenCalled();
      expect(askUserForConflictResolution).not.toHaveBeenCalled();
    }
  );

  it.each([
    {
      change: 'description',
      changes: { description: 'Easy Run\nRun on trails' },
      expectedDescription: 'Easy Run\nRun on trails',
      expectedTags: ['tp-sync', 'run', 'personal'],
    },
    {
      change: 'coach notes',
      changes: { trainer_notes: 'Relax your shoulders' },
      expectedDescription: 'Easy Run\nKeep it easy\n\n**Coach Notes:**\nRelax your shoulders',
      expectedTags: ['tp-sync', 'tt-coach-plan', 'run', 'personal'],
    },
    {
      change: 'zones',
      changes: { zones: 'Zone 2' },
      expectedDescription: 'Easy Run\nKeep it easy\n\n**Zones:** Zone 2',
      expectedTags: ['tp-sync', 'run', 'personal'],
    },
  ])(
    'sends a $change-only change through interactive updates',
    async ({ changes, expectedDescription, expectedTags }) => {
      plannedWorkout = { ...workout, ...changes };
      getEvents.mockResolvedValue([
        unrelatedEvent,
        {
          ...matchingEvent,
          ...expectedPayload,
          tags: ['personal', 'run', 'tp-sync'],
          color: '#123456',
          load_target: 45,
        },
      ]);
      const result = await runSync();
      expect(result.failed).toEqual([]);
      expect(askUserForConflictResolution).toHaveBeenCalledTimes(1);
      expect(updateEvent).toHaveBeenCalledWith('coach-run-42', {
        ...expectedPayload,
        description: expectedDescription,
        tags: expectedTags,
      });
      expect(createEvent).not.toHaveBeenCalled();
    }
  );

  it('treats unchanged mapped content with reordered tags and personal metadata as a no-op', async () => {
    getEvents.mockResolvedValue([
      {
        ...matchingEvent,
        ...expectedPayload,
        tags: ['personal', 'run', 'tp-sync'],
        color: '#123456',
        load_target: 45,
      },
    ]);
    const result = await runSync({ autoUpdate: true });
    expect(result.skipped.map((entry) => entry.reason)).toEqual(['Identical to existing event']);
    expect(result.failed).toEqual([]);
    expect(updateEvent).not.toHaveBeenCalled();
    expect(createEvent).not.toHaveBeenCalled();
    expect(askUserForConflictResolution).not.toHaveBeenCalled();
  });

  it('protects completed sessions when only the coach note changes', async () => {
    plannedWorkout = { ...workout, trainer_notes: 'Relax your shoulders' };
    getEvents.mockResolvedValue([{ ...matchingEvent, ...expectedPayload, category: 'ACTIVITY' }]);
    const result = await runSync({ autoUpdate: true });
    expect(result.skipped.map((entry) => entry.reason)).toEqual([
      'Already completed (has activity data)',
    ]);
    expect(result.failed).toEqual([]);
    expect(updateEvent).not.toHaveBeenCalled();
    expect(createEvent).not.toHaveBeenCalled();
    expect(askUserForConflictResolution).not.toHaveBeenCalled();
  });

  it.each([
    { mode: 'automatic', autoUpdate: true, isDryRun: false },
    { mode: 'dry-run', autoUpdate: true, isDryRun: true },
  ])('detects a note-only change in $mode mode', async (options) => {
    plannedWorkout = { ...workout, trainer_notes: 'Relax your shoulders' };
    getEvents.mockResolvedValue([{ ...matchingEvent, ...expectedPayload }]);
    const result = await runSync(options);
    expect(result.failed).toEqual([]);
    expect(askUserForConflictResolution).not.toHaveBeenCalled();
    expect(createEvent).not.toHaveBeenCalled();
    if (options.isDryRun) {
      expect(result.conflicts.map((entry) => entry.existingEvent.id)).toEqual(['coach-run-42']);
      expect(updateEvent).not.toHaveBeenCalled();
    } else {
      expect(updateEvent).toHaveBeenCalledWith('coach-run-42', {
        ...expectedPayload,
        description: 'Easy Run\nKeep it easy\n\n**Coach Notes:**\nRelax your shoulders',
        tags: ['tp-sync', 'tt-coach-plan', 'run'],
      });
    }
  });

  it('keeps unchanged notes and zones as a no-op', async () => {
    plannedWorkout = { ...workout, trainer_notes: 'Relax your shoulders', zones: 'Zone 2' };
    getEvents.mockResolvedValue([
      {
        ...matchingEvent,
        ...expectedPayload,
        description:
          'Easy Run\nKeep it easy\n\n**Coach Notes:**\nRelax your shoulders\n\n**Zones:** Zone 2',
        tags: ['personal', 'run', 'tt-coach-plan', 'tp-sync'],
      },
    ]);
    const result = await runSync();
    expect(result.skipped.map((entry) => entry.reason)).toEqual(['Identical to existing event']);
    expect(result.failed).toEqual([]);
    expect(updateEvent).not.toHaveBeenCalled();
    expect(createEvent).not.toHaveBeenCalled();
    expect(askUserForConflictResolution).not.toHaveBeenCalled();
  });

  it('removes old notes and zones from the update payload', async () => {
    getEvents.mockResolvedValue([
      {
        ...matchingEvent,
        ...expectedPayload,
        description:
          'Easy Run\nKeep it easy\n\n**Coach Notes:**\nRelax your shoulders\n\n**Zones:** Zone 2',
        tags: ['personal', 'run', 'tt-coach-plan', 'tp-sync'],
      },
    ]);
    const result = await runSync({ autoUpdate: true });
    expect(result.failed).toEqual([]);
    expect(updateEvent).toHaveBeenCalledWith('coach-run-42', {
      ...expectedPayload,
      tags: ['tp-sync', 'run', 'personal'],
    });
  });

  it('explicitly clears a removed description', async () => {
    plannedWorkout = { ...workout, description: undefined };
    getEvents.mockResolvedValue([{ ...matchingEvent, ...expectedPayload }]);
    const result = await runSync({ autoUpdate: true });
    expect(result.failed).toEqual([]);
    expect(updateEvent).toHaveBeenCalledWith('coach-run-42', {
      ...expectedPayload,
      name: 'Run Workout',
      description: '',
    });
  });

  it.each([
    { change: 'missing managed tag', tags: ['personal', 'run'] },
    { change: 'stale managed tags', tags: ['personal', 'tp-sync', 'run', 'bike', 'tt-coach-plan'] },
  ])('refreshes $change without discarding personal tags', async ({ tags }) => {
    getEvents.mockResolvedValue([{ ...matchingEvent, ...expectedPayload, tags }]);
    const result = await runSync({ autoUpdate: true });
    expect(updateEvent).toHaveBeenCalledWith('coach-run-42', {
      ...expectedPayload,
      tags: ['tp-sync', 'run', 'personal'],
    });
    expect(result.failed).toEqual([]);
    expect(createEvent).not.toHaveBeenCalled();
  });
});

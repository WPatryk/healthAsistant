/**
 * Tests for src/intervals/sync/conflict-resolver.ts
 *
 * Tests conflict resolution logic for TrainingPeaks to intervals.icu sync.
 */
import { describe, it, expect } from 'vitest';
import {
  findMatchingEvent,
  isCompletedWorkout,
  areEventsIdentical,
} from '../../../../src/intervals/sync/conflict-resolver.js';
import type {
  TrainingPeaksWorkout,
  EventData,
  CreateEventRequest,
} from '../../../../src/types/intervals-types.js';

/**
 * Helper to create a minimal TrainingPeaksWorkout
 */
function createWorkout(overrides: Partial<TrainingPeaksWorkout> = {}): TrainingPeaksWorkout {
  return {
    day: 'Monday',
    date: '2026-01-13',
    ...overrides,
  };
}

/**
 * Helper to create a minimal EventData
 */
function createEvent(overrides: Partial<EventData> = {}): EventData {
  return {
    id: 'event-1',
    athlete_id: 'athlete-1',
    start_date_local: '2026-01-13T00:00:00',
    category: 'WORKOUT',
    ...overrides,
  };
}

describe('conflict-resolver', () => {
  describe('findMatchingEvent', () => {
    describe('Priority 1: external_id matching', () => {
      it('should match by external_id (highest priority)', () => {
        const workout = createWorkout({ date: '2026-01-13' });
        const externalId = 'tp-sync-2026-01-13-am';
        const existingEvents = [
          createEvent({ id: 'event-1', external_id: 'tp-sync-2026-01-13-am' }),
          createEvent({ id: 'event-2', external_id: 'tp-sync-2026-01-13-pm' }),
        ];

        const result = findMatchingEvent(workout, existingEvents, externalId);

        expect(result).not.toBeNull();
        expect(result?.id).toBe('event-1');
      });

      it('should return event with matching external_id regardless of date', () => {
        const workout = createWorkout({ date: '2026-01-13' });
        const externalId = 'tp-sync-2026-01-13-am';
        const existingEvents = [
          // Event has different date in start_date_local but matching external_id
          createEvent({
            id: 'event-1',
            start_date_local: '2026-01-14T00:00:00',
            external_id: 'tp-sync-2026-01-13-am',
          }),
        ];

        const result = findMatchingEvent(workout, existingEvents, externalId);

        expect(result).not.toBeNull();
        expect(result?.id).toBe('event-1');
      });

      it('should not match when external_id is different and date does not match', () => {
        const workout = createWorkout({ date: '2026-01-13' });
        const externalId = 'tp-sync-2026-01-13-am';
        const existingEvents = [
          createEvent({
            id: 'event-1',
            start_date_local: '2026-01-12T00:00:00', // Different date
            external_id: 'tp-sync-2026-01-12-am',
          }),
        ];

        const result = findMatchingEvent(workout, existingEvents, externalId);

        // external_id doesn't match, and date doesn't match, so returns null
        expect(result).toBeNull();
      });
    });

    describe('Priority 2: date + name matching', () => {
      it('should match by date and name (case-insensitive)', () => {
        const workout = createWorkout({
          date: '2026-01-13',
          description: 'Easy Run\nSome details',
        });
        const existingEvents = [
          createEvent({
            id: 'event-1',
            start_date_local: '2026-01-13T08:00:00',
            name: 'easy run', // lowercase should match
          }),
        ];

        const result = findMatchingEvent(workout, existingEvents, 'tp-sync-2026-01-13-am');

        expect(result).not.toBeNull();
        expect(result?.id).toBe('event-1');
      });

      it('should match first line of description to event name', () => {
        const workout = createWorkout({
          date: '2026-01-13',
          description: 'Tempo Run\nZone 3-4 intervals',
        });
        const existingEvents = [
          createEvent({
            id: 'event-1',
            start_date_local: '2026-01-13T06:00:00',
            name: 'Tempo Run',
          }),
        ];

        const result = findMatchingEvent(workout, existingEvents, 'tp-sync-2026-01-13-am');

        expect(result).not.toBeNull();
        expect(result?.id).toBe('event-1');
      });

      it('should not match if name is different', () => {
        const workout = createWorkout({
          date: '2026-01-13',
          description: 'Easy Run',
        });
        const existingEvents = [
          createEvent({
            id: 'event-1',
            start_date_local: '2026-01-13T08:00:00',
            name: 'Different Name',
          }),
        ];

        const result = findMatchingEvent(workout, existingEvents, 'tp-sync-2026-01-13-am');

        expect(result).toBeNull();
      });
    });

    describe('no match scenarios', () => {
      it('should return null when no events exist', () => {
        const workout = createWorkout({ date: '2026-01-13' });
        const result = findMatchingEvent(workout, [], 'tp-sync-2026-01-13-am');

        expect(result).toBeNull();
      });

      it('should return null when no events on same date', () => {
        const workout = createWorkout({ date: '2026-01-13' });
        const existingEvents = [
          createEvent({ id: 'event-1', start_date_local: '2026-01-14T00:00:00' }),
          createEvent({ id: 'event-2', start_date_local: '2026-01-12T00:00:00' }),
        ];

        const result = findMatchingEvent(workout, existingEvents, 'tp-sync-2026-01-13-am');

        expect(result).toBeNull();
      });

      it('should return null when workout has no description and no events at index', () => {
        const workout = createWorkout({
          date: '2026-01-13',
          description: undefined,
        });
        const existingEvents: EventData[] = [];

        const result = findMatchingEvent(workout, existingEvents, 'tp-sync-2026-01-13-am');

        expect(result).toBeNull();
      });
    });

    describe('edge cases', () => {
      it('should handle empty description string', () => {
        const workout = createWorkout({
          date: '2026-01-13',
          description: '',
        });
        const existingEvents = [
          createEvent({ id: 'event-1', start_date_local: '2026-01-13T00:00:00', name: 'Run' }),
        ];

        const result = findMatchingEvent(workout, existingEvents, 'tp-sync-2026-01-13-am');

        expect(result).toBeNull();
      });

      it('should handle event with null name', () => {
        const workout = createWorkout({
          date: '2026-01-13',
          description: 'Easy Run',
        });
        const existingEvents = [
          createEvent({ id: 'event-1', start_date_local: '2026-01-13T00:00:00', name: null }),
        ];

        const result = findMatchingEvent(workout, existingEvents, 'tp-sync-2026-01-13-am');

        expect(result).toBeNull();
      });

      it('should handle event with undefined name', () => {
        const workout = createWorkout({
          date: '2026-01-13',
          description: 'Easy Run',
        });
        const existingEvents = [
          createEvent({ id: 'event-1', start_date_local: '2026-01-13T00:00:00', name: undefined }),
        ];

        const result = findMatchingEvent(workout, existingEvents, 'tp-sync-2026-01-13-am');

        expect(result).toBeNull();
      });

      it('should filter events by date correctly with different time components', () => {
        const workout = createWorkout({ date: '2026-01-13', description: 'Easy Run' });
        const existingEvents = [
          createEvent({ id: 'event-1', start_date_local: '2026-01-13T06:00:00', name: 'Easy Run' }),
          createEvent({ id: 'event-2', start_date_local: '2026-01-13T23:59:59' }),
          createEvent({ id: 'event-3', start_date_local: '2026-01-14T00:00:00' }),
        ];

        const result = findMatchingEvent(workout, existingEvents, 'tp-sync-2026-01-13-am');

        expect(result).not.toBeNull();
        expect(result?.id).toBe('event-1');
      });
    });
  });

  describe('isCompletedWorkout', () => {
    it('should return true when category is "ACTIVITY"', () => {
      const event = createEvent({ category: 'ACTIVITY' });
      expect(isCompletedWorkout(event)).toBe(true);
    });

    it('should return false when category is "WORKOUT"', () => {
      const event = createEvent({ category: 'WORKOUT' });
      expect(isCompletedWorkout(event)).toBe(false);
    });

    it('should return false when category is other value', () => {
      const event = createEvent({ category: 'TARGET' });
      expect(isCompletedWorkout(event)).toBe(false);
    });

    it('should return false when category is empty string', () => {
      const event = createEvent({ category: '' });
      expect(isCompletedWorkout(event)).toBe(false);
    });

    it('should be case-sensitive for category comparison', () => {
      const event = createEvent({ category: 'activity' }); // lowercase
      expect(isCompletedWorkout(event)).toBe(false);
    });
  });

  describe('areEventsIdentical', () => {
    const expected: CreateEventRequest = {
      start_date_local: '2026-01-13T00:00:00',
      category: 'WORKOUT',
      external_id: 'tp-sync-2026-01-13-am',
      name: 'Easy Run',
      type: 'Run',
      moving_time: 3600,
      description: 'Easy Run\nStay relaxed',
      tags: ['tp-sync', 'run'],
    };
    const event = createEvent({
      start_date_local: '2026-01-13T00:00:00',
      category: 'WORKOUT',
      external_id: 'tp-sync-2026-01-13-am',
      name: 'Easy Run',
      type: 'Run',
      moving_time: 3600,
      description: 'Easy Run\nStay relaxed',
      tags: ['tp-sync', 'run'],
    });

    it('skips an unchanged mapped session', () => {
      expect(areEventsIdentical(expected, event)).toBe(true);
    });

    it.each([
      { name: 'Different Name' },
      { name: 'easy run' },
      { name: null },
      { moving_time: 3000 },
      { moving_time: null },
      { moving_time: undefined },
      { type: 'Ride' },
      { type: 'run' },
      { type: null },
      { description: 'Easy Run\nDifferent instructions' },
      { description: null },
      { tags: ['tp-sync'] },
      { tags: ['tp-sync', 'run', 'tt-coach-plan'] },
      { tags: null },
      { external_id: 'another-plan' },
      { start_date_local: '2026-01-13T06:00:00' },
      { category: 'TARGET' },
    ])('detects changed mapped fields: %j', (changes) => {
      expect(areEventsIdentical(expected, { ...event, ...changes })).toBe(false);
    });

    it('ignores personal metadata and tag order', () => {
      expect(
        areEventsIdentical(expected, {
          ...event,
          tags: ['personal', 'run', 'tp-sync'],
          color: '#123456',
          load_target: 45,
        })
      ).toBe(true);
    });

    it.each([null, undefined, 0])(
      'normalizes an absent duration to the calendar default %s',
      (moving_time) => {
        expect(
          areEventsIdentical({ ...expected, moving_time: undefined }, { ...event, moving_time })
        ).toBe(true);
      }
    );

    it.each([null, undefined, ''])(
      'normalizes an absent description to the calendar default %s',
      (description) => {
        expect(
          areEventsIdentical({ ...expected, description: undefined }, { ...event, description })
        ).toBe(true);
      }
    );
  });
});

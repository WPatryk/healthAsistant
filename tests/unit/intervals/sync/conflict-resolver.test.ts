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
import type { TrainingPeaksWorkout, EventData } from '../../../../src/types/intervals-types.js';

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

        const result = findMatchingEvent(workout, 0, existingEvents, externalId);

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

        const result = findMatchingEvent(workout, 0, existingEvents, externalId);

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

        const result = findMatchingEvent(workout, 0, existingEvents, externalId);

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

        const result = findMatchingEvent(workout, 0, existingEvents, 'tp-sync-2026-01-13-am');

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

        const result = findMatchingEvent(workout, 0, existingEvents, 'tp-sync-2026-01-13-am');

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

        const result = findMatchingEvent(workout, 0, existingEvents, 'tp-sync-2026-01-13-am');

        // Falls through to index matching - should return event at index 0
        expect(result).not.toBeNull();
        expect(result?.id).toBe('event-1');
      });
    });

    describe('Priority 3: date + order matching', () => {
      it('should match by date and order when no name match', () => {
        const workout = createWorkout({
          date: '2026-01-13',
          // No description, so can't match by name
        });
        const existingEvents = [
          createEvent({ id: 'event-1', start_date_local: '2026-01-13T06:00:00' }),
          createEvent({ id: 'event-2', start_date_local: '2026-01-13T18:00:00' }),
        ];

        const result = findMatchingEvent(workout, 0, existingEvents, 'tp-sync-2026-01-13-am');

        expect(result).not.toBeNull();
        expect(result?.id).toBe('event-1');
      });

      it('should match second workout to second event by index', () => {
        const workout = createWorkout({
          date: '2026-01-13',
        });
        const existingEvents = [
          createEvent({ id: 'event-1', start_date_local: '2026-01-13T06:00:00' }),
          createEvent({ id: 'event-2', start_date_local: '2026-01-13T18:00:00' }),
        ];

        const result = findMatchingEvent(workout, 1, existingEvents, 'tp-sync-2026-01-13-pm');

        expect(result).not.toBeNull();
        expect(result?.id).toBe('event-2');
      });

      it('should return null if index exceeds available events', () => {
        const workout = createWorkout({
          date: '2026-01-13',
        });
        const existingEvents = [
          createEvent({ id: 'event-1', start_date_local: '2026-01-13T06:00:00' }),
        ];

        // workoutIndex 1, but only one event exists
        const result = findMatchingEvent(workout, 1, existingEvents, 'tp-sync-2026-01-13-pm');

        expect(result).toBeNull();
      });
    });

    describe('no match scenarios', () => {
      it('should return null when no events exist', () => {
        const workout = createWorkout({ date: '2026-01-13' });
        const result = findMatchingEvent(workout, 0, [], 'tp-sync-2026-01-13-am');

        expect(result).toBeNull();
      });

      it('should return null when no events on same date', () => {
        const workout = createWorkout({ date: '2026-01-13' });
        const existingEvents = [
          createEvent({ id: 'event-1', start_date_local: '2026-01-14T00:00:00' }),
          createEvent({ id: 'event-2', start_date_local: '2026-01-12T00:00:00' }),
        ];

        const result = findMatchingEvent(workout, 0, existingEvents, 'tp-sync-2026-01-13-am');

        expect(result).toBeNull();
      });

      it('should return null when workout has no description and no events at index', () => {
        const workout = createWorkout({
          date: '2026-01-13',
          description: undefined,
        });
        const existingEvents: EventData[] = [];

        const result = findMatchingEvent(workout, 0, existingEvents, 'tp-sync-2026-01-13-am');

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

        const result = findMatchingEvent(workout, 0, existingEvents, 'tp-sync-2026-01-13-am');

        // Falls through to index matching
        expect(result).not.toBeNull();
        expect(result?.id).toBe('event-1');
      });

      it('should handle event with null name', () => {
        const workout = createWorkout({
          date: '2026-01-13',
          description: 'Easy Run',
        });
        const existingEvents = [
          createEvent({ id: 'event-1', start_date_local: '2026-01-13T00:00:00', name: null }),
        ];

        const result = findMatchingEvent(workout, 0, existingEvents, 'tp-sync-2026-01-13-am');

        // Can't match by name (null), falls through to index
        expect(result).not.toBeNull();
        expect(result?.id).toBe('event-1');
      });

      it('should handle event with undefined name', () => {
        const workout = createWorkout({
          date: '2026-01-13',
          description: 'Easy Run',
        });
        const existingEvents = [
          createEvent({ id: 'event-1', start_date_local: '2026-01-13T00:00:00', name: undefined }),
        ];

        const result = findMatchingEvent(workout, 0, existingEvents, 'tp-sync-2026-01-13-am');

        expect(result).not.toBeNull();
        expect(result?.id).toBe('event-1');
      });

      it('should filter events by date correctly with different time components', () => {
        const workout = createWorkout({ date: '2026-01-13' });
        const existingEvents = [
          createEvent({ id: 'event-1', start_date_local: '2026-01-13T06:00:00' }),
          createEvent({ id: 'event-2', start_date_local: '2026-01-13T23:59:59' }),
          createEvent({ id: 'event-3', start_date_local: '2026-01-14T00:00:00' }),
        ];

        // Should match first event on Jan 13 by index
        const result = findMatchingEvent(workout, 0, existingEvents, 'tp-sync-2026-01-13-am');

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
    it('should return true when name, duration, and type match', () => {
      const workout = createWorkout({
        duration_minutes: 60,
      });
      const event = createEvent({
        name: 'Easy Run',
        moving_time: 3600, // 60 minutes in seconds
        type: 'Run',
      });

      const result = areEventsIdentical(workout, event, 'Easy Run', 'Run');

      expect(result).toBe(true);
    });

    it('should return false when name differs', () => {
      const workout = createWorkout({
        duration_minutes: 60,
      });
      const event = createEvent({
        name: 'Different Name',
        moving_time: 3600,
        type: 'Run',
      });

      const result = areEventsIdentical(workout, event, 'Easy Run', 'Run');

      expect(result).toBe(false);
    });

    it('should return false when duration differs', () => {
      const workout = createWorkout({
        duration_minutes: 60,
      });
      const event = createEvent({
        name: 'Easy Run',
        moving_time: 3000, // 50 minutes, not 60
        type: 'Run',
      });

      const result = areEventsIdentical(workout, event, 'Easy Run', 'Run');

      expect(result).toBe(false);
    });

    it('should return false when type differs', () => {
      const workout = createWorkout({
        duration_minutes: 60,
      });
      const event = createEvent({
        name: 'Easy Run',
        moving_time: 3600,
        type: 'Ride', // Different type
      });

      const result = areEventsIdentical(workout, event, 'Easy Run', 'Run');

      expect(result).toBe(false);
    });

    it('should handle undefined duration_minutes', () => {
      const workout = createWorkout({
        duration_minutes: undefined,
      });
      const event = createEvent({
        name: 'Easy Run',
        moving_time: 0,
        type: 'Run',
      });

      const result = areEventsIdentical(workout, event, 'Easy Run', 'Run');

      expect(result).toBe(true);
    });

    it('should handle null moving_time in event', () => {
      const workout = createWorkout({
        duration_minutes: 60,
      });
      const event = createEvent({
        name: 'Easy Run',
        moving_time: null,
        type: 'Run',
      });

      const result = areEventsIdentical(workout, event, 'Easy Run', 'Run');

      expect(result).toBe(false);
    });

    it('should handle undefined moving_time in event', () => {
      const workout = createWorkout({
        duration_minutes: 60,
      });
      const event = createEvent({
        name: 'Easy Run',
        moving_time: undefined,
        type: 'Run',
      });

      const result = areEventsIdentical(workout, event, 'Easy Run', 'Run');

      expect(result).toBe(false);
    });

    it('should handle null name in event', () => {
      const workout = createWorkout({
        duration_minutes: 60,
      });
      const event = createEvent({
        name: null,
        moving_time: 3600,
        type: 'Run',
      });

      const result = areEventsIdentical(workout, event, 'Easy Run', 'Run');

      expect(result).toBe(false);
    });

    it('should handle null type in event', () => {
      const workout = createWorkout({
        duration_minutes: 60,
      });
      const event = createEvent({
        name: 'Easy Run',
        moving_time: 3600,
        type: null,
      });

      const result = areEventsIdentical(workout, event, 'Easy Run', 'Run');

      expect(result).toBe(false);
    });

    it('should handle zero duration correctly', () => {
      const workout = createWorkout({
        duration_minutes: 0,
      });
      const event = createEvent({
        name: 'Rest Day',
        moving_time: 0,
        type: 'Rest',
      });

      const result = areEventsIdentical(workout, event, 'Rest Day', 'Rest');

      expect(result).toBe(true);
    });

    it('should be case-sensitive for name comparison', () => {
      const workout = createWorkout({
        duration_minutes: 60,
      });
      const event = createEvent({
        name: 'easy run', // lowercase
        moving_time: 3600,
        type: 'Run',
      });

      const result = areEventsIdentical(workout, event, 'Easy Run', 'Run');

      expect(result).toBe(false);
    });

    it('should be case-sensitive for type comparison', () => {
      const workout = createWorkout({
        duration_minutes: 60,
      });
      const event = createEvent({
        name: 'Easy Run',
        moving_time: 3600,
        type: 'run', // lowercase
      });

      const result = areEventsIdentical(workout, event, 'Easy Run', 'Run');

      expect(result).toBe(false);
    });
  });
});

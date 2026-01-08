/**
 * Tests for src/intervals/sync/mapper.ts
 *
 * Tests TrainingPeaks to intervals.icu data transformation.
 */
import { describe, it, expect } from 'vitest';
import {
  generateExternalId,
  mapTrainingPeaksToIntervals,
} from '../../../../src/intervals/sync/mapper.js';
import type { TrainingPeaksWorkout } from '../../../../src/types/intervals-types.js';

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

describe('mapper', () => {
  describe('generateExternalId', () => {
    it('should generate "am" suffix for first workout (index 0)', () => {
      const result = generateExternalId('2026-01-13', 0);
      expect(result).toBe('tp-sync-2026-01-13-am');
    });

    it('should generate "pm" suffix for second workout (index 1)', () => {
      const result = generateExternalId('2026-01-13', 1);
      expect(result).toBe('tp-sync-2026-01-13-pm');
    });

    it('should generate "workout-N" suffix for third+ workouts (index >= 2)', () => {
      expect(generateExternalId('2026-01-13', 2)).toBe('tp-sync-2026-01-13-workout-2');
      expect(generateExternalId('2026-01-13', 3)).toBe('tp-sync-2026-01-13-workout-3');
      expect(generateExternalId('2026-01-13', 10)).toBe('tp-sync-2026-01-13-workout-10');
    });

    it('should include the date in the external ID', () => {
      const dates = ['2025-01-01', '2026-12-31', '2027-06-15'];
      dates.forEach((date) => {
        const result = generateExternalId(date, 0);
        expect(result).toContain(date);
      });
    });

    it('should always start with "tp-sync-" prefix', () => {
      const result = generateExternalId('2026-01-13', 0);
      expect(result.startsWith('tp-sync-')).toBe(true);
    });
  });

  describe('mapTrainingPeaksToIntervals', () => {
    describe('discipline mapping', () => {
      it('should map "Run" to "Run"', () => {
        const workout = createWorkout({ discipline: 'Run' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('Run');
      });

      it('should map "Running" to "Run"', () => {
        const workout = createWorkout({ discipline: 'Running' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('Run');
      });

      it('should map "Bike" to "Ride"', () => {
        const workout = createWorkout({ discipline: 'Bike' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('Ride');
      });

      it('should map "Cycling" to "Ride"', () => {
        const workout = createWorkout({ discipline: 'Cycling' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('Ride');
      });

      it('should map "Indoor Cycling" to "Ride"', () => {
        const workout = createWorkout({ discipline: 'Indoor Cycling' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('Ride');
      });

      it('should map "Swim" to "Swim"', () => {
        const workout = createWorkout({ discipline: 'Swim' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('Swim');
      });

      it('should map "Swimming" to "Swim"', () => {
        const workout = createWorkout({ discipline: 'Swimming' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('Swim');
      });

      it('should map "Lap Swimming" to "Swim"', () => {
        const workout = createWorkout({ discipline: 'Lap Swimming' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('Swim');
      });

      it('should map "Strength" to "WeightTraining"', () => {
        const workout = createWorkout({ discipline: 'Strength' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('WeightTraining');
      });

      it('should map "Weight Training" to "WeightTraining"', () => {
        const workout = createWorkout({ discipline: 'Weight Training' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('WeightTraining');
      });

      it('should map "Yoga" to "Yoga"', () => {
        const workout = createWorkout({ discipline: 'Yoga' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('Yoga');
      });

      it('should map "Rest" to "Rest"', () => {
        const workout = createWorkout({ discipline: 'Rest' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('Rest');
      });

      it('should map "Cross Training" to "Other"', () => {
        const workout = createWorkout({ discipline: 'Cross Training' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('Other');
      });

      it('should map unknown disciplines to "Other"', () => {
        const workout = createWorkout({ discipline: 'Unknown Discipline' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('Other');
      });

      it('should use "Other" when discipline is undefined', () => {
        const workout = createWorkout({ discipline: undefined });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.type).toBe('Other');
      });

      describe('Polish coach terminology', () => {
        it('should map "Breathing" to "Other"', () => {
          const workout = createWorkout({ discipline: 'Breathing' });
          const result = mapTrainingPeaksToIntervals(workout, 0);
          expect(result.type).toBe('Other');
        });

        it('should map team running to "Run"', () => {
          const workout = createWorkout({ discipline: 'Teamowo 19:00 Agrykola/rozpiska' });
          const result = mapTrainingPeaksToIntervals(workout, 0);
          expect(result.type).toBe('Run');
        });

        it('should map "Wolne" to "Other"', () => {
          const workout = createWorkout({ discipline: 'Wolne' });
          const result = mapTrainingPeaksToIntervals(workout, 0);
          expect(result.type).toBe('Other');
        });
      });

      describe('workout-specific title inference', () => {
        it('should map "Over-Unders" to "Ride"', () => {
          const workout = createWorkout({ discipline: 'Over-Unders' });
          const result = mapTrainingPeaksToIntervals(workout, 0);
          expect(result.type).toBe('Ride');
        });

        it('should map swimming workout notation to "Swim"', () => {
          const workout = createWorkout({ discipline: '16x100 NN, RR, ćw' });
          const result = mapTrainingPeaksToIntervals(workout, 0);
          expect(result.type).toBe('Swim');
        });

        it('should map running location to "Run"', () => {
          const workout = createWorkout({
            discipline: 'Las Bielański 8:00 lub urozmaicony teren samegu',
          });
          const result = mapTrainingPeaksToIntervals(workout, 0);
          expect(result.type).toBe('Run');
        });
      });
    });

    describe('name extraction', () => {
      it('should use first line of description as name', () => {
        const workout = createWorkout({
          discipline: 'Run',
          description: 'Easy Run\n40 minutes at easy pace',
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.name).toBe('Easy Run');
      });

      it('should use fallback name when description is undefined', () => {
        const workout = createWorkout({
          discipline: 'Run',
          description: undefined,
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.name).toBe('Run Workout');
      });

      it('should use fallback name when description is empty', () => {
        const workout = createWorkout({
          discipline: 'Bike',
          description: '',
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.name).toBe('Ride Workout');
      });

      it('should use fallback name when description has only whitespace', () => {
        const workout = createWorkout({
          discipline: 'Swim',
          description: '   \n   \n   ',
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.name).toBe('Swim Workout');
      });

      it('should use second line if first line is "Untitled Workout"', () => {
        const workout = createWorkout({
          discipline: 'Run',
          description: "Untitled Workout\n30' spokojnie\nMore details",
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.name).toBe("30' spokojnie");
      });

      it('should use second line if first line is "untitled workout" (case-insensitive)', () => {
        const workout = createWorkout({
          discipline: 'Run',
          description: 'untitled workout\nActual Name',
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.name).toBe('Actual Name');
      });

      it('should use second line if first line is "Workout"', () => {
        const workout = createWorkout({
          discipline: 'Bike',
          description: 'Workout\nIntervals Session',
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.name).toBe('Intervals Session');
      });

      it('should use second line if first line is "New Workout"', () => {
        const workout = createWorkout({
          discipline: 'Swim',
          description: 'New Workout\n16x100 NN, RR, ćw',
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.name).toBe('16x100 NN, RR, ćw');
      });

      it('should use first line if generic title has no second line', () => {
        const workout = createWorkout({
          discipline: 'Run',
          description: 'Untitled Workout',
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.name).toBe('Untitled Workout');
      });

      it('should trim whitespace from extracted name', () => {
        const workout = createWorkout({
          discipline: 'Run',
          description: '  Morning Run  \n  Description  ',
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.name).toBe('Morning Run');
      });
    });

    describe('duration conversion', () => {
      it('should convert duration from minutes to seconds', () => {
        const workout = createWorkout({
          discipline: 'Run',
          duration_minutes: 60,
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.moving_time).toBe(3600);
      });

      it('should handle fractional minutes', () => {
        const workout = createWorkout({
          discipline: 'Run',
          duration_minutes: 45.5,
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.moving_time).toBe(2730);
      });

      it('should return undefined when duration_minutes is undefined', () => {
        const workout = createWorkout({
          discipline: 'Run',
          duration_minutes: undefined,
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.moving_time).toBeUndefined();
      });

      it('should handle zero duration', () => {
        const workout = createWorkout({
          discipline: 'Run',
          duration_minutes: 0,
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.moving_time).toBeUndefined();
      });
    });

    describe('description assembly', () => {
      it('should include main description', () => {
        const workout = createWorkout({
          discipline: 'Run',
          description: 'Easy run in the park',
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.description).toContain('Easy run in the park');
      });

      it('should include trainer notes with header', () => {
        const workout = createWorkout({
          discipline: 'Run',
          description: 'Easy run',
          trainer_notes: 'Focus on form',
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.description).toContain('**Coach Notes:**');
        expect(result.description).toContain('Focus on form');
      });

      it('should include zones with header', () => {
        const workout = createWorkout({
          discipline: 'Run',
          description: 'Tempo run',
          zones: 'Zone 3-4',
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.description).toContain('**Zones:** Zone 3-4');
      });

      it('should combine all description parts', () => {
        const workout = createWorkout({
          discipline: 'Run',
          description: 'Main description',
          trainer_notes: 'Coach notes here',
          zones: 'Zone 2',
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.description).toContain('Main description');
        expect(result.description).toContain('**Coach Notes:**');
        expect(result.description).toContain('Coach notes here');
        expect(result.description).toContain('**Zones:** Zone 2');
      });

      it('should return undefined when no description parts exist', () => {
        const workout = createWorkout({
          discipline: 'Run',
          description: undefined,
          trainer_notes: undefined,
          zones: undefined,
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.description).toBeUndefined();
      });

      it('should handle null trainer_notes', () => {
        const workout = createWorkout({
          discipline: 'Run',
          description: 'Test',
          trainer_notes: null,
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.description).not.toContain('**Coach Notes:**');
      });

      it('should handle null zones', () => {
        const workout = createWorkout({
          discipline: 'Run',
          description: 'Test',
          zones: null,
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.description).not.toContain('**Zones:**');
      });
    });

    describe('start_date_local formatting', () => {
      it('should format date with midnight time', () => {
        const workout = createWorkout({ date: '2026-01-13' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.start_date_local).toBe('2026-01-13T00:00:00');
      });

      it('should preserve the date exactly', () => {
        const workout = createWorkout({ date: '2025-12-31' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.start_date_local).toBe('2025-12-31T00:00:00');
      });
    });

    describe('external_id generation', () => {
      it('should generate external_id using the workout date and index', () => {
        const workout = createWorkout({ date: '2026-01-13' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.external_id).toBe('tp-sync-2026-01-13-am');
      });

      it('should use different external_ids for different indices', () => {
        const workout = createWorkout({ date: '2026-01-13' });
        const result0 = mapTrainingPeaksToIntervals(workout, 0);
        const result1 = mapTrainingPeaksToIntervals(workout, 1);
        const result2 = mapTrainingPeaksToIntervals(workout, 2);

        expect(result0.external_id).toBe('tp-sync-2026-01-13-am');
        expect(result1.external_id).toBe('tp-sync-2026-01-13-pm');
        expect(result2.external_id).toBe('tp-sync-2026-01-13-workout-2');
      });
    });

    describe('category and tags', () => {
      it('should set category to "WORKOUT"', () => {
        const workout = createWorkout({ discipline: 'Run' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.category).toBe('WORKOUT');
      });

      it('should include "tp-sync" tag', () => {
        const workout = createWorkout({ discipline: 'Run' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.tags).toContain('tp-sync');
      });

      it('should include activity type tag', () => {
        const workout = createWorkout({ discipline: 'Run' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.tags).toContain('run');
      });

      it('should have tp-sync and activity type tags for workout without trainer notes', () => {
        const workout = createWorkout({ discipline: 'Run' });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.tags).toHaveLength(2);
        expect(result.tags).toEqual(['tp-sync', 'run']);
      });

      it('should add "tt-coach-plan" tag when trainer_notes is present', () => {
        const workout = createWorkout({
          discipline: 'Run',
          trainer_notes: 'Focus on form',
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.tags).toContain('tt-coach-plan');
        expect(result.tags).toHaveLength(3);
        expect(result.tags).toEqual(['tp-sync', 'tt-coach-plan', 'run']);
      });

      it('should not add "tt-coach-plan" tag when trainer_notes is null', () => {
        const workout = createWorkout({
          discipline: 'Run',
          trainer_notes: null,
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.tags).not.toContain('tt-coach-plan');
        expect(result.tags).toHaveLength(2);
        expect(result.tags).toEqual(['tp-sync', 'run']);
      });

      it('should not add "tt-coach-plan" tag when trainer_notes is undefined', () => {
        const workout = createWorkout({
          discipline: 'Run',
          trainer_notes: undefined,
        });
        const result = mapTrainingPeaksToIntervals(workout, 0);
        expect(result.tags).not.toContain('tt-coach-plan');
        expect(result.tags).toHaveLength(2);
        expect(result.tags).toEqual(['tp-sync', 'run']);
      });

      describe('activity type tag mapping', () => {
        it('should map Run to "run"', () => {
          const workout = createWorkout({ discipline: 'Run' });
          const result = mapTrainingPeaksToIntervals(workout, 0);
          expect(result.tags).toContain('run');
        });

        it('should map Bike/Ride to "bike"', () => {
          const workout = createWorkout({ discipline: 'Bike' });
          const result = mapTrainingPeaksToIntervals(workout, 0);
          expect(result.tags).toContain('bike');
        });

        it('should map Swim to "swim"', () => {
          const workout = createWorkout({ discipline: 'Swim' });
          const result = mapTrainingPeaksToIntervals(workout, 0);
          expect(result.tags).toContain('swim');
        });

        it('should map WeightTraining to "gym"', () => {
          const workout = createWorkout({ discipline: 'Strength' });
          const result = mapTrainingPeaksToIntervals(workout, 0);
          expect(result.tags).toContain('gym');
        });

        it('should map Yoga to "yoga"', () => {
          const workout = createWorkout({ discipline: 'Yoga' });
          const result = mapTrainingPeaksToIntervals(workout, 0);
          expect(result.tags).toContain('yoga');
        });

        it('should map Rest to "rest"', () => {
          const workout = createWorkout({ discipline: 'Rest' });
          const result = mapTrainingPeaksToIntervals(workout, 0);
          expect(result.tags).toContain('rest');
        });

        it('should map unknown disciplines to "other"', () => {
          const workout = createWorkout({ discipline: 'SomeUnknownType' });
          const result = mapTrainingPeaksToIntervals(workout, 0);
          expect(result.tags).toContain('other');
        });
      });
    });

    describe('complete transformation', () => {
      it('should transform a complete workout correctly', () => {
        const workout: TrainingPeaksWorkout = {
          day: 'Monday',
          date: '2026-01-13',
          discipline: 'Running',
          description: 'Easy Run\n40 minutes at easy pace',
          duration_minutes: 40,
          trainer_notes: 'Focus on form',
          zones: 'Zone 2',
        };

        const result = mapTrainingPeaksToIntervals(workout, 0);

        expect(result.start_date_local).toBe('2026-01-13T00:00:00');
        expect(result.category).toBe('WORKOUT');
        expect(result.type).toBe('Run');
        expect(result.name).toBe('Easy Run');
        expect(result.description).toContain('40 minutes at easy pace');
        expect(result.moving_time).toBe(2400);
        expect(result.external_id).toBe('tp-sync-2026-01-13-am');
        expect(result.tags).toEqual(['tp-sync', 'tt-coach-plan', 'run']);
      });

      it('should transform a minimal workout correctly', () => {
        const workout: TrainingPeaksWorkout = {
          day: 'Tuesday',
          date: '2026-01-14',
        };

        const result = mapTrainingPeaksToIntervals(workout, 0);

        expect(result).toEqual({
          start_date_local: '2026-01-14T00:00:00',
          category: 'WORKOUT',
          type: 'Other',
          name: 'Other Workout',
          description: undefined,
          moving_time: undefined,
          external_id: 'tp-sync-2026-01-14-am',
          tags: ['tp-sync', 'other'],
        });
      });
    });
  });
});

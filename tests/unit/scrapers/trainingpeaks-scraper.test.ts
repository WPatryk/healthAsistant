/**
 * TrainingPeaks Scraper Tests
 *
 * Tests for the TrainingPeaks scraper functions including:
 * - inferDiscipline: Detect workout type from title/description
 * - convertToWorkout: Transform WorkoutElement to Workout format
 */

import { describe, it, expect } from 'vitest';
import { inferDiscipline, convertToWorkout } from '../../../src/scrapers/trainingpeaks-scraper.js';
import type { WorkoutElement } from '../../../src/scrapers/pages/index.js';

describe('trainingpeaks-scraper', () => {
  describe('inferDiscipline', () => {
    describe('Swimming detection', () => {
      it('detects "swim" keyword', () => {
        expect(inferDiscipline('Morning Swim', '')).toBe('Swim');
        expect(inferDiscipline('', 'Easy swim session')).toBe('Swim');
      });

      it('detects "pool" keyword', () => {
        expect(inferDiscipline('Pool Session', '')).toBe('Swim');
        expect(inferDiscipline('', '30 min in the pool')).toBe('Swim');
      });

      it('detects "lap swimming" keyword', () => {
        expect(inferDiscipline('Lap Swimming', '')).toBe('Swim');
      });

      it('detects Polish swimming terms', () => {
        expect(inferDiscipline('Pływanie', '')).toBe('Swim');
        expect(inferDiscipline('', 'Trening pływacki')).toBe('Swim');
      });

      it('detects Polish stroke names', () => {
        expect(inferDiscipline('', '200m kraulem')).toBe('Swim');
        expect(inferDiscipline('', '100m grzbietem')).toBe('Swim');
        expect(inferDiscipline('', '50m motylem')).toBe('Swim');
        expect(inferDiscipline('', '100m żabka')).toBe('Swim');
      });

      it('detects swimming notation NN/RR', () => {
        expect(inferDiscipline('NN 4x100', '')).toBe('Swim');
        expect(inferDiscipline('RR recovery', '')).toBe('Swim');
      });

      it('detects swimming interval patterns', () => {
        expect(inferDiscipline('', '16x100m kr z p. 15s')).toBe('Swim');
        expect(inferDiscipline('', '8x50m kr')).toBe('Swim');
      });

      it('detects Polish swim notation with pause', () => {
        expect(inferDiscipline('', '4x100m z p. 20s')).toBe('Swim');
      });
    });

    describe('Cycling detection', () => {
      it('detects "bike" keyword', () => {
        expect(inferDiscipline('Bike Ride', '')).toBe('Bike');
        expect(inferDiscipline('', 'Easy bike session')).toBe('Bike');
      });

      it('detects "cycling" keyword', () => {
        expect(inferDiscipline('Indoor Cycling', '')).toBe('Bike');
        expect(inferDiscipline('Cycling workout', '')).toBe('Bike');
      });

      it('detects Polish bike term "rower"', () => {
        expect(inferDiscipline('Rower', '')).toBe('Bike');
        expect(inferDiscipline('', 'Trening na rowerze')).toBe('Bike');
      });

      it('detects "watts" keyword', () => {
        expect(inferDiscipline('', 'Hold 200 watts')).toBe('Bike');
      });

      it('detects wattage patterns like "180w"', () => {
        expect(inferDiscipline('', 'Intervals at 180w')).toBe('Bike');
        expect(inferDiscipline('', 'FTP 250w test')).toBe('Bike');
      });

      it('detects "over-unders" keyword', () => {
        expect(inferDiscipline('Over-Unders', '')).toBe('Bike');
      });

      it('detects "zwift" keyword', () => {
        expect(inferDiscipline('Zwift Race', '')).toBe('Bike');
        expect(inferDiscipline('', 'Join me on Zwift')).toBe('Bike');
      });

      it('detects "trainer" keyword', () => {
        expect(inferDiscipline('Trainer Session', '')).toBe('Bike');
      });
    });

    describe('Running detection', () => {
      it('detects "run" in title', () => {
        expect(inferDiscipline('Easy Run', '')).toBe('Run');
        expect(inferDiscipline('Long Run', '')).toBe('Run');
        expect(inferDiscipline('Recovery Run', '')).toBe('Run');
      });

      it('detects "running" keyword', () => {
        expect(inferDiscipline('', 'Running workout')).toBe('Run');
      });

      it('detects Polish running terms', () => {
        expect(inferDiscipline('Bieganie', '')).toBe('Run');
        expect(inferDiscipline('', 'Trening biegowy')).toBe('Run');
        expect(inferDiscipline('', 'Bieg spokojnie')).toBe('Run');
      });

      it('detects Polish location "Las Bielański"', () => {
        expect(inferDiscipline('', 'Bieganie w Las Bielański')).toBe('Run');
      });

      it('detects Polish "spokojnie" (easy)', () => {
        expect(inferDiscipline('', 'Spokojnie 40min')).toBe('Run');
      });

      it('detects "jogging" keyword', () => {
        expect(inferDiscipline('Jogging', '')).toBe('Run');
      });

      it('detects "tempo" for running (not swim)', () => {
        expect(inferDiscipline('Tempo Run', '')).toBe('Run');
        expect(inferDiscipline('', 'Tempo workout')).toBe('Run');
      });

      it('does not match "trunk" as run', () => {
        // "trunk" contains "run" but should not match if only in description
        expect(inferDiscipline('Core Work', 'trunk rotation exercises')).not.toBe('Run');
      });
    });

    describe('Strength detection', () => {
      it('detects "strength" keyword', () => {
        expect(inferDiscipline('Strength Training', '')).toBe('Strength');
      });

      it('detects "gym" keyword', () => {
        expect(inferDiscipline('Gym Session', '')).toBe('Strength');
        expect(inferDiscipline('', 'Go to the gym')).toBe('Strength');
      });

      it('detects "weights" keyword', () => {
        expect(inferDiscipline('', 'Lifting weights')).toBe('Strength');
      });

      it('detects "weight training" keyword', () => {
        expect(inferDiscipline('Weight Training', '')).toBe('Strength');
      });

      it('detects "lifting" keyword', () => {
        expect(inferDiscipline('Lifting Session', '')).toBe('Strength');
      });

      it('detects Polish strength terms', () => {
        expect(inferDiscipline('Siłownia', '')).toBe('Strength');
        expect(inferDiscipline('', 'Trening siła')).toBe('Strength');
      });
    });

    describe('Breathing detection', () => {
      it('detects "breathing" keyword', () => {
        expect(inferDiscipline('Breathing Exercises', '')).toBe('Breathing');
      });

      it('detects Polish "oddychanie"', () => {
        expect(inferDiscipline('Oddychanie', '')).toBe('Breathing');
        // Note: code matches exact 'oddychanie', not declined forms like 'oddychania'
        expect(inferDiscipline('', 'Trening oddychanie')).toBe('Breathing');
      });
    });

    describe('Default "Other" fallback', () => {
      it('returns Other for unrecognized workouts', () => {
        expect(inferDiscipline('Untitled Workout', '')).toBe('Other');
        expect(inferDiscipline('', '')).toBe('Other');
        expect(inferDiscipline('Rest Day', '')).toBe('Other');
        expect(inferDiscipline('Mobility', '')).toBe('Other');
      });
    });

    describe('Priority ordering', () => {
      it('prioritizes Swim over other disciplines', () => {
        // "swim tempo" should be Swim, not Run (tempo)
        expect(inferDiscipline('Swim Tempo', '')).toBe('Swim');
      });

      it('prioritizes Bike for watts even with other keywords', () => {
        // Contains "tempo" but has watts, should be Bike
        expect(inferDiscipline('', 'Tempo intervals at 200w')).toBe('Bike');
      });
    });

    describe('Case insensitivity', () => {
      it('handles uppercase keywords', () => {
        expect(inferDiscipline('SWIM', '')).toBe('Swim');
        expect(inferDiscipline('BIKE RIDE', '')).toBe('Bike');
        expect(inferDiscipline('EASY RUN', '')).toBe('Run');
      });

      it('handles mixed case keywords', () => {
        expect(inferDiscipline('SwIm SesSiOn', '')).toBe('Swim');
        expect(inferDiscipline('BiKe', '')).toBe('Bike');
      });
    });
  });

  describe('convertToWorkout', () => {
    it('converts basic workout element to workout', () => {
      const element: WorkoutElement = {
        title: 'Easy Run',
        description: '40 minutes easy',
        duration: '0:40:00', // HH:MM:SS format
      };

      const result = convertToWorkout('Monday', '2026-01-26', element);

      expect(result.day).toBe('Monday');
      expect(result.date).toBe('2026-01-26');
      expect(result.discipline).toBe('Run');
      expect(result.duration_minutes).toBe(40);
      expect(result.description).toContain('Easy Run');
      expect(result.description).toContain('40 minutes easy');
    });

    it('uses discipline from element when provided', () => {
      const element: WorkoutElement = {
        title: 'Mystery Workout',
        description: 'Something special',
        discipline: 'Bike',
      };

      const result = convertToWorkout('Tuesday', '2026-01-27', element);

      expect(result.discipline).toBe('Bike');
    });

    it('infers discipline when not provided in element', () => {
      const element: WorkoutElement = {
        title: 'Pool Session',
        description: 'Swim drills',
      };

      const result = convertToWorkout('Wednesday', '2026-01-28', element);

      expect(result.discipline).toBe('Swim');
    });

    it('handles missing description', () => {
      const element: WorkoutElement = {
        title: 'Quick Swim',
        description: '',
      };

      const result = convertToWorkout('Thursday', '2026-01-29', element);

      expect(result.description).toBe('Quick Swim');
      expect(result.discipline).toBe('Swim');
    });

    it('includes coach comments as trainer_notes', () => {
      const element: WorkoutElement = {
        title: 'Bike Intervals',
        description: '5x5min',
        coachComments: 'Focus on cadence!',
      };

      const result = convertToWorkout('Friday', '2026-01-30', element);

      expect(result.trainer_notes).toBe('Focus on cadence!');
    });

    it('sets trainer_notes to null when no coach comments', () => {
      const element: WorkoutElement = {
        title: 'Easy Jog',
        description: 'Recovery',
      };

      const result = convertToWorkout('Saturday', '2026-01-31', element);

      expect(result.trainer_notes).toBeNull();
    });

    it('parses various duration formats', () => {
      // parseDuration treats XX:YY as hours:minutes format
      const testCases: Array<{ duration: string; expected: number }> = [
        { duration: '1:00:00', expected: 60 }, // HH:MM:SS -> 60 min
        { duration: '0:45:00', expected: 45 }, // HH:MM:SS -> 45 min
        { duration: '30min', expected: 30 }, // Xmin -> 30 min
        { duration: '1h 30m', expected: 90 }, // Xh Ym -> 90 min
        { duration: '1h 30min', expected: 90 },
        { duration: '2 hours 15 minutes', expected: 135 },
        { duration: '2h', expected: 120 }, // Xh -> 120 min
        { duration: '1:30', expected: 90 }, // HH:MM -> 90 min (1h 30m)
      ];

      testCases.forEach(({ duration, expected }) => {
        const element: WorkoutElement = {
          title: 'Test',
          description: '',
          duration,
        };

        const result = convertToWorkout('Sunday', '2026-02-01', element);
        expect(result.duration_minutes).toBe(expected);
      });
    });

    it('handles undefined duration', () => {
      const element: WorkoutElement = {
        title: 'Rest Day',
        description: 'Take it easy',
      };

      const result = convertToWorkout('Monday', '2026-02-02', element);

      expect(result.duration_minutes).toBeUndefined();
    });
  });
});

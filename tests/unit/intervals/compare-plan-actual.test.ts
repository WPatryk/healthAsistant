import { describe, it, expect } from 'vitest';
import { comparePlanVsActual } from '../../../src/intervals/plan-comparison/index.js';
import type { EventData, ActivityData } from '../../../src/types/intervals-types.js';

describe('compare-plan-actual', () => {
  const weekStart = new Date('2025-11-17'); // Monday

  const mockPlannedWorkout: EventData = {
    id: 'event-1',
    athlete_id: 'test-athlete',
    start_date_local: '2025-11-17T09:00:00',
    category: 'RIDE',
    name: 'Interval Training',
    load: 100,
    duration: 3600, // 1 hour
  };

  const mockActivity: ActivityData = {
    id: 'activity-1',
    athlete_id: 'test-athlete',
    start_date_local: '2025-11-17T09:15:00',
    type: 'Ride',
    name: 'Morning Ride',
    moving_time: 3540, // 59 minutes
    icu_training_load: 98,
  };

  describe('comparePlanVsActual', () => {
    it('should match a planned workout with similar actual activity', () => {
      const result = comparePlanVsActual([mockPlannedWorkout], [mockActivity], weekStart);

      expect(result.adherence_summary.adherence_rate).toBe(100);
      expect(result.adherence_summary.matched).toBe(1);
      expect(result.adherence_summary.missed).toBe(0);
      expect(result.adherence_summary.unplanned).toBe(0);
    });

    it('should detect missed workouts', () => {
      const result = comparePlanVsActual([mockPlannedWorkout], [], weekStart);

      expect(result.adherence_summary.adherence_rate).toBe(0);
      expect(result.adherence_summary.matched).toBe(0);
      expect(result.adherence_summary.missed).toBe(1);
      expect(result.missed_workouts).toHaveLength(1);
      expect(result.missed_workouts[0].planned.id).toBe('event-1');
    });

    it('should detect unplanned workouts', () => {
      const result = comparePlanVsActual([], [mockActivity], weekStart);

      expect(result.adherence_summary.matched).toBe(0);
      expect(result.adherence_summary.unplanned).toBe(1);
      expect(result.unplanned_workouts).toHaveLength(1);
      expect(result.unplanned_workouts[0].actual.id).toBe('activity-1');
    });

    it('should calculate load adherence correctly', () => {
      const result = comparePlanVsActual([mockPlannedWorkout], [mockActivity], weekStart);

      expect(result.adherence_summary.load_adherence_rate).toBeCloseTo(98, 0);
      expect(result.load_comparison.planned_total_load).toBe(100);
      expect(result.load_comparison.actual_total_load).toBe(98);
      expect(result.load_comparison.load_difference).toBe(-2);
    });

    it('should handle multiple workouts in a week', () => {
      const plannedWorkouts: EventData[] = [
        { ...mockPlannedWorkout, id: 'event-1', start_date_local: '2025-11-17T09:00:00' },
        { ...mockPlannedWorkout, id: 'event-2', start_date_local: '2025-11-18T09:00:00' },
        { ...mockPlannedWorkout, id: 'event-3', start_date_local: '2025-11-19T09:00:00' },
      ];

      const activities: ActivityData[] = [
        { ...mockActivity, id: 'activity-1', start_date_local: '2025-11-17T09:00:00' },
        { ...mockActivity, id: 'activity-2', start_date_local: '2025-11-18T09:00:00' },
      ];

      const result = comparePlanVsActual(plannedWorkouts, activities, weekStart);

      expect(result.adherence_summary.total_planned).toBe(3);
      expect(result.adherence_summary.total_completed).toBe(2);
      expect(result.adherence_summary.matched).toBe(2);
      expect(result.adherence_summary.missed).toBe(1);
      expect(result.adherence_summary.adherence_rate).toBeCloseTo(66.7, 1);
    });

    it('should categorize recovery workouts correctly', () => {
      const recoveryActivity: ActivityData = {
        ...mockActivity,
        icu_training_load: 20,
        intensity: 0.5,
      };

      const result = comparePlanVsActual([], [recoveryActivity], weekStart);

      expect(result.unplanned_workouts[0].category).toBe('recovery');
      expect(result.unplanned_workouts[0].impact).toBe('positive');
    });

    it('should detect high-impact missed workouts', () => {
      const highLoadWorkout: EventData = {
        ...mockPlannedWorkout,
        load: 120,
        duration: 7200, // 2 hours
      };

      const result = comparePlanVsActual([highLoadWorkout], [], weekStart);

      expect(result.missed_workouts[0].impact).toBe('high');
    });

    it('should handle workouts with moderate deviations', () => {
      const differentActivity: ActivityData = {
        ...mockActivity,
        moving_time: 4200, // 1.17 hours instead of 1 hour (17% longer)
        icu_training_load: 115, // 15% more than planned
      };

      const result = comparePlanVsActual([mockPlannedWorkout], [differentActivity], weekStart);

      expect(result.matched_workouts).toHaveLength(1);
      expect(result.matched_workouts[0].deviations.length).toBeGreaterThan(0);
      expect(result.matched_workouts[0].match_quality).toBe('close');
    });

    it('should compare load by discipline', () => {
      const rideWorkout: EventData = {
        ...mockPlannedWorkout,
        id: 'ride-1',
        category: 'RIDE',
        load: 100,
      };

      const runWorkout: EventData = {
        ...mockPlannedWorkout,
        id: 'run-1',
        category: 'RUN',
        load: 50,
      };

      const rideActivity: ActivityData = {
        ...mockActivity,
        id: 'ride-activity',
        type: 'Ride',
        icu_training_load: 95,
      };

      const runActivity: ActivityData = {
        ...mockActivity,
        id: 'run-activity',
        type: 'Run',
        icu_training_load: 48,
      };

      const result = comparePlanVsActual(
        [rideWorkout, runWorkout],
        [rideActivity, runActivity],
        weekStart
      );

      expect(result.load_comparison.by_discipline).toHaveLength(2);
      const rideDiscipline = result.load_comparison.by_discipline.find(
        (d) => d.discipline === 'Ride'
      );
      const runDiscipline = result.load_comparison.by_discipline.find(
        (d) => d.discipline === 'Run'
      );

      expect(rideDiscipline?.planned_load).toBe(100);
      expect(rideDiscipline?.actual_load).toBe(95);
      expect(runDiscipline?.planned_load).toBe(50);
      expect(runDiscipline?.actual_load).toBe(48);
    });

    it('should provide daily adherence status', () => {
      const mondayWorkout: EventData = {
        ...mockPlannedWorkout,
        start_date_local: '2025-11-17T09:00:00', // Monday
        load: 100,
      };

      const mondayActivity: ActivityData = {
        ...mockActivity,
        start_date_local: '2025-11-17T09:00:00',
        icu_training_load: 100,
      };

      const result = comparePlanVsActual([mondayWorkout], [mondayActivity], weekStart);

      expect(result.load_comparison.by_day).toHaveLength(7);
      // Find Monday in the by_day array
      const mondayData = result.load_comparison.by_day.find((d) => d.date === '2025-11-17');
      expect(mondayData).toBeDefined();
      expect(mondayData?.day_name).toBe('Monday');
      expect(mondayData?.adherence_status).toBe('matched');
    });

    it('should handle activities on different days than planned', () => {
      const mondayWorkout: EventData = {
        ...mockPlannedWorkout,
        start_date_local: '2025-11-17T09:00:00', // Monday
      };

      const tuesdayActivity: ActivityData = {
        ...mockActivity,
        start_date_local: '2025-11-18T09:00:00', // Tuesday
      };

      const result = comparePlanVsActual([mondayWorkout], [tuesdayActivity], weekStart);

      expect(result.adherence_summary.matched).toBe(0);
      expect(result.adherence_summary.missed).toBe(1);
      expect(result.adherence_summary.unplanned).toBe(1);
    });

    it('should generate insights', () => {
      const result = comparePlanVsActual([mockPlannedWorkout], [], weekStart);

      expect(result.insights).toBeInstanceOf(Array);
      expect(result.insights.length).toBeGreaterThan(0);
    });

    it('should handle empty inputs', () => {
      const result = comparePlanVsActual([], [], weekStart);

      expect(result.adherence_summary.adherence_rate).toBe(100);
      expect(result.adherence_summary.load_adherence_rate).toBe(100);
      expect(result.matched_workouts).toHaveLength(0);
      expect(result.missed_workouts).toHaveLength(0);
      expect(result.unplanned_workouts).toHaveLength(0);
    });

    it('should filter out non-workout events', () => {
      const raceEvent: EventData = {
        ...mockPlannedWorkout,
        id: 'race-1',
        category: 'RACE',
        name: 'Marathon',
      };

      const noteEvent: EventData = {
        ...mockPlannedWorkout,
        id: 'note-1',
        category: 'NOTE',
        name: 'Remember to buy shoes',
      };

      const workoutEvent: EventData = {
        ...mockPlannedWorkout,
        id: 'workout-1',
        category: 'WORKOUT',
      };

      const result = comparePlanVsActual([raceEvent, noteEvent, workoutEvent], [], weekStart);

      // Only the workout should be counted
      expect(result.adherence_summary.total_planned).toBe(1);
      expect(result.missed_workouts).toHaveLength(1);
      expect(result.missed_workouts[0].planned.id).toBe('workout-1');
    });

    it('should handle load over/under scenarios', () => {
      const plannedWorkouts: EventData[] = [{ ...mockPlannedWorkout, load: 100 }];

      const overActivity: ActivityData = {
        ...mockActivity,
        icu_training_load: 150,
      };

      const resultOver = comparePlanVsActual(plannedWorkouts, [overActivity], weekStart);
      expect(resultOver.load_comparison.load_difference).toBeGreaterThan(0);
      expect(resultOver.load_comparison.load_difference_percent).toBeGreaterThan(0);

      const underActivity: ActivityData = {
        ...mockActivity,
        icu_training_load: 50,
      };

      const resultUnder = comparePlanVsActual(plannedWorkouts, [underActivity], weekStart);
      expect(resultUnder.load_comparison.load_difference).toBeLessThan(0);
      expect(resultUnder.load_comparison.load_difference_percent).toBeLessThan(0);
    });
  });
});

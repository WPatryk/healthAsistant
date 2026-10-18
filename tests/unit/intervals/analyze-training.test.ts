/**
 * Tests for src/intervals/analyze-training.ts
 *
 * Tests training data analysis including load calculation, intensity distribution,
 * and discipline-specific metrics.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { analyzeTraining, loadActivitiesData } from '../../../src/intervals/analyze-training.js';
import type { ActivityData } from '../../../src/types/intervals-types.js';

/**
 * Helper to create minimal ActivityData
 */
function createActivity(
  date: string,
  type: string,
  overrides: Partial<ActivityData> = {}
): ActivityData {
  return {
    id: `activity-${date}-${type}`,
    start_date_local: `${date}T10:00:00`,
    type,
    ...overrides,
  };
}

describe('analyze-training', () => {
  describe('analyzeTraining', () => {
    describe('basic functionality', () => {
      it('should analyze empty activities list', () => {
        const result = analyzeTraining([], '2025-01-06');

        expect(result.activities_count).toBe(0);
        expect(result.total_load_tss).toBe(0);
        expect(result.total_hours).toBe(0);
        expect(result.total_distance_km).toBe(0);
        expect(result.rest_days).toBe(7);
        expect(result.easy_days).toBe(0);
        expect(result.hard_days).toBe(0);
      });

      it('should count total activities', () => {
        const activities = [
          createActivity('2025-01-06', 'Run'),
          createActivity('2025-01-07', 'Ride'),
          createActivity('2025-01-08', 'Swim'),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.activities_count).toBe(3);
        expect(result.training_activities_count).toBe(3);
      });

      it('should calculate total training load (TSS)', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', { icu_training_load: 50 }),
          createActivity('2025-01-07', 'Ride', { icu_training_load: 80 }),
          createActivity('2025-01-08', 'Swim', { icu_training_load: 40 }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.total_load_tss).toBe(170);
      });

      it('should calculate total hours from moving_time', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', { moving_time: 3600 }), // 1 hour
          createActivity('2025-01-07', 'Ride', { moving_time: 7200 }), // 2 hours
          createActivity('2025-01-08', 'Swim', { moving_time: 1800 }), // 0.5 hours
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.total_hours).toBe(3.5);
        expect(result.total_hours_formatted).toBe('3:30');
      });

      it('should calculate total distance in kilometers', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', { distance: 5000 }), // 5 km
          createActivity('2025-01-07', 'Ride', { distance: 30000 }), // 30 km
          createActivity('2025-01-08', 'Swim', { distance: 2000 }), // 2 km
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.total_distance_km).toBe(37);
      });
    });

    describe('breathing exercise detection', () => {
      it('should detect breathing exercises by name', () => {
        const activities = [
          createActivity('2025-01-06', 'Other', {
            name: 'Breathing Exercise',
            moving_time: 600,
          }),
          createActivity('2025-01-07', 'Run', { icu_training_load: 50 }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.breathing_exercises_count).toBe(1);
        expect(result.training_activities_count).toBe(1);
        expect(result.total_load_tss).toBe(50); // Only training activity counted
      });

      it('should detect exercises with "relax" in name', () => {
        const activities = [
          createActivity('2025-01-06', 'Other', {
            name: 'Relax Session',
            moving_time: 900,
          }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.breathing_exercises_count).toBe(1);
      });

      it('should detect exercises with "meditation" in name', () => {
        const activities = [
          createActivity('2025-01-06', 'Other', {
            name: 'Morning Meditation',
            moving_time: 1200,
          }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.breathing_exercises_count).toBe(1);
      });

      it('should detect breathing exercises by type', () => {
        const activities = [createActivity('2025-01-06', 'Breathing', { moving_time: 600 })];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.breathing_exercises_count).toBe(1);
      });

      it('should calculate breathing exercise hours', () => {
        const activities = [
          createActivity('2025-01-06', 'Other', {
            name: 'Breathing',
            moving_time: 1800, // 0.5 hours
          }),
          createActivity('2025-01-07', 'Other', {
            name: 'Meditation',
            moving_time: 900, // 0.25 hours
          }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.breathing_hours).toBe(0.8); // 2700s / 3600 = 0.75, rounded to 0.8
        expect(result.breathing_hours_formatted).toBe('0:48'); // 0.8 hours = 48 minutes
      });

      it('should include breathing exercises in total hours but not training load', () => {
        const activities = [
          createActivity('2025-01-06', 'Other', {
            name: 'Breathing',
            moving_time: 1800,
            icu_training_load: 10,
          }),
          createActivity('2025-01-07', 'Run', {
            moving_time: 3600,
            icu_training_load: 50,
          }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.total_hours).toBe(1.5); // Both included
        expect(result.total_load_tss).toBe(50); // Only training activity
      });
    });

    describe('discipline statistics', () => {
      it('should calculate Run discipline stats', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', {
            moving_time: 3600,
            distance: 10000,
            icu_training_load: 50,
            intensity: 0.8,
          }),
          createActivity('2025-01-07', 'Run', {
            moving_time: 3600,
            distance: 12000,
            icu_training_load: 60,
            intensity: 0.85,
          }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.by_discipline.Run.count).toBe(2);
        expect(result.by_discipline.Run.hours).toBe(2);
        expect(result.by_discipline.Run.hours_formatted).toBe('2:00');
        expect(result.by_discipline.Run.distance_km).toBe(22);
        expect(result.by_discipline.Run.load_tss).toBe(110);
        expect(result.by_discipline.Run.avg_intensity).toBeCloseTo(0.83, 1);
      });

      it('should calculate Ride discipline stats', () => {
        const activities = [
          createActivity('2025-01-06', 'Ride', {
            moving_time: 7200,
            distance: 40000,
            icu_training_load: 100,
            intensity: 0.7,
          }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.by_discipline.Ride.count).toBe(1);
        expect(result.by_discipline.Ride.hours).toBe(2);
        expect(result.by_discipline.Ride.distance_km).toBe(40);
        expect(result.by_discipline.Ride.load_tss).toBe(100);
      });

      it('should normalize activity types (bike -> Ride)', () => {
        const activities = [
          createActivity('2025-01-06', 'bike', {
            moving_time: 3600,
            icu_training_load: 50,
          }),
          createActivity('2025-01-07', 'cycling', {
            moving_time: 3600,
            icu_training_load: 60,
          }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.by_discipline.Ride.count).toBe(2);
        expect(result.by_discipline.Ride.load_tss).toBe(110);
      });

      it('should normalize activity types (running -> Run)', () => {
        const activities = [
          createActivity('2025-01-06', 'running', {
            moving_time: 3600,
            icu_training_load: 50,
          }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.by_discipline.Run.count).toBe(1);
      });

      it('should normalize activity types (strength -> WeightTraining)', () => {
        const activities = [
          createActivity('2025-01-06', 'strength', {
            moving_time: 3600,
            icu_training_load: 30,
          }),
          createActivity('2025-01-07', 'weights', {
            moving_time: 3600,
            icu_training_load: 35,
          }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.by_discipline.WeightTraining.count).toBe(2);
        expect(result.by_discipline.WeightTraining.load_tss).toBe(65);
      });

      it('should return zero stats for unused disciplines', () => {
        const activities = [createActivity('2025-01-06', 'Run', { moving_time: 3600 })];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.by_discipline.Swim.count).toBe(0);
        expect(result.by_discipline.Swim.hours).toBe(0);
        expect(result.by_discipline.Swim.distance_km).toBe(0);
      });

      it('should handle null/undefined values in discipline stats', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', {
            moving_time: 3600,
            distance: null,
            icu_training_load: undefined,
            intensity: null,
          }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.by_discipline.Run.count).toBe(1);
        expect(result.by_discipline.Run.hours).toBe(1);
        expect(result.by_discipline.Run.distance_km).toBe(0);
        expect(result.by_discipline.Run.load_tss).toBe(0);
        expect(result.by_discipline.Run.avg_intensity).toBe(0);
      });
    });

    describe('intensity distribution', () => {
      it('should classify low intensity (IF < 0.75)', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', {
            moving_time: 3600,
            intensity: 0.6,
          }),
          createActivity('2025-01-07', 'Ride', {
            moving_time: 3600,
            intensity: 0.7,
          }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.intensity_distribution.low_intensity_hours).toBe(2);
        expect(result.intensity_distribution.low_intensity_percent).toBe(100);
      });

      it('should classify moderate intensity (0.75 <= IF < 0.95)', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', {
            moving_time: 3600,
            intensity: 0.8,
          }),
          createActivity('2025-01-07', 'Ride', {
            moving_time: 3600,
            intensity: 0.9,
          }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.intensity_distribution.moderate_intensity_hours).toBe(2);
        expect(result.intensity_distribution.moderate_intensity_percent).toBe(100);
      });

      it('should classify high intensity (IF >= 0.95)', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', {
            moving_time: 3600,
            intensity: 0.95,
          }),
          createActivity('2025-01-07', 'Ride', {
            moving_time: 3600,
            intensity: 1.1,
          }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.intensity_distribution.high_intensity_hours).toBe(2);
        expect(result.intensity_distribution.high_intensity_percent).toBe(100);
      });

      it('should handle mixed intensity distribution', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', {
            moving_time: 3600,
            intensity: 0.6,
          }), // Low
          createActivity('2025-01-07', 'Ride', {
            moving_time: 3600,
            intensity: 0.8,
          }), // Moderate
          createActivity('2025-01-08', 'Run', {
            moving_time: 3600,
            intensity: 1.0,
          }), // High
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.intensity_distribution.low_intensity_hours).toBe(1);
        expect(result.intensity_distribution.moderate_intensity_hours).toBe(1);
        expect(result.intensity_distribution.high_intensity_hours).toBe(1);
        expect(result.intensity_distribution.low_intensity_percent).toBeCloseTo(33.3, 1);
        expect(result.intensity_distribution.moderate_intensity_percent).toBeCloseTo(33.3, 1);
        expect(result.intensity_distribution.high_intensity_percent).toBeCloseTo(33.3, 1);
      });

      it('should treat missing intensity as low intensity', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', {
            moving_time: 3600,
            intensity: 0,
          }),
          createActivity('2025-01-07', 'Ride', {
            moving_time: 3600,
          }), // No intensity
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.intensity_distribution.low_intensity_hours).toBe(2);
      });
    });

    describe('power metrics', () => {
      it('should calculate average watts', () => {
        const activities = [
          createActivity('2025-01-06', 'Ride', { avg_watts: 200 }),
          createActivity('2025-01-07', 'Ride', { avg_watts: 220 }),
          createActivity('2025-01-08', 'Ride', { avg_watts: 180 }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.power_metrics.avg_avg_watts).toBe(200);
      });

      it('should calculate average normalized power', () => {
        const activities = [
          createActivity('2025-01-06', 'Ride', { avg_watts: 200, np: 210 }),
          createActivity('2025-01-07', 'Ride', { avg_watts: 220, np: 230 }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.power_metrics.avg_np).toBe(220);
      });

      it('should calculate total kilojoules', () => {
        const activities = [
          createActivity('2025-01-06', 'Ride', {
            avg_watts: 200,
            moving_time: 3600,
          }), // 200W * 3600s = 720kJ
          createActivity('2025-01-07', 'Ride', {
            avg_watts: 180,
            moving_time: 3600,
          }), // 180W * 3600s = 648kJ
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.power_metrics.total_kj).toBe(1368);
      });

      it('should ignore activities without power data', () => {
        const activities = [
          createActivity('2025-01-06', 'Ride', { avg_watts: 200 }),
          createActivity('2025-01-07', 'Run'), // No power
          createActivity('2025-01-08', 'Ride', { avg_watts: 0 }), // Zero power
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.power_metrics.avg_avg_watts).toBe(200); // Only first activity
      });

      it('should calculate average intensity factor', () => {
        const activities = [
          createActivity('2025-01-06', 'Ride', { intensity: 0.8 }),
          createActivity('2025-01-07', 'Run', { intensity: 0.75 }),
          createActivity('2025-01-08', 'Ride', { intensity: 0.85 }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.power_metrics.avg_intensity).toBe(0.8);
      });
    });

    describe('heart rate metrics', () => {
      it('should calculate average heart rate', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', { avg_hr: 150 }),
          createActivity('2025-01-07', 'Ride', { avg_hr: 140 }),
          createActivity('2025-01-08', 'Run', { avg_hr: 160 }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.hr_metrics.avg_avg_hr).toBe(150);
      });

      it('should calculate average max heart rate', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', { avg_hr: 150, max_hr: 180 }),
          createActivity('2025-01-07', 'Ride', { avg_hr: 145, max_hr: 175 }),
          createActivity('2025-01-08', 'Run', { avg_hr: 155, max_hr: 185 }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.hr_metrics.avg_max_hr).toBe(180);
      });

      it('should calculate average HRR percent', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', { hrr: 70 }),
          createActivity('2025-01-07', 'Ride', { hrr: 65 }),
          createActivity('2025-01-08', 'Run', { hrr: 75 }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.hr_metrics.avg_hrr_percent).toBeCloseTo(70, 1);
      });

      it('should ignore activities without HR data', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', { avg_hr: 150 }),
          createActivity('2025-01-07', 'Ride'), // No HR
          createActivity('2025-01-08', 'Run', { avg_hr: 0 }), // Zero HR
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.hr_metrics.avg_avg_hr).toBe(150);
      });
    });

    describe('pace metrics', () => {
      it('should calculate average pace for runs', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', {
            moving_time: 2400, // 40 minutes
            distance: 8000, // 8 km
          }), // 5 min/km
          createActivity('2025-01-07', 'Run', {
            moving_time: 2700, // 45 minutes
            distance: 9000, // 9 km
          }), // 5 min/km
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.pace_metrics.avg_pace_min_per_km).toBe(5);
      });

      it('should calculate average speed from pace', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', {
            moving_time: 3000, // 50 minutes
            distance: 10000, // 10 km
          }), // 5 min/km = 12 km/h
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.pace_metrics.avg_pace_min_per_km).toBe(5);
        expect(result.pace_metrics.avg_speed_kmh).toBe(12);
      });

      it('should only calculate pace for Run activities', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', {
            moving_time: 3000,
            distance: 10000,
          }),
          createActivity('2025-01-07', 'Ride', {
            moving_time: 3600,
            distance: 30000,
          }), // Should be ignored
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.pace_metrics.avg_pace_min_per_km).toBe(5); // Only run counted
      });

      it('should return zero when no run activities', () => {
        const activities = [
          createActivity('2025-01-06', 'Ride', {
            moving_time: 3600,
            distance: 30000,
          }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.pace_metrics.avg_pace_min_per_km).toBe(0);
        expect(result.pace_metrics.avg_speed_kmh).toBe(0);
      });

      it('should ignore runs with zero distance', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', {
            moving_time: 3000,
            distance: 10000,
          }),
          createActivity('2025-01-07', 'Run', {
            moving_time: 3600,
            distance: 0,
          }), // Zero distance
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.pace_metrics.avg_pace_min_per_km).toBe(5);
      });
    });

    describe('day type classification', () => {
      it('should count rest days (no activities)', () => {
        const activities = [createActivity('2025-01-06', 'Run', { icu_training_load: 50 })];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.rest_days).toBe(6); // 7 - 1 = 6 days with no activity
        expect(result.hard_days).toBe(1);
      });

      it('should count easy days (load < 50)', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', { icu_training_load: 30 }),
          createActivity('2025-01-07', 'Run', { icu_training_load: 40 }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.easy_days).toBe(2);
        expect(result.hard_days).toBe(0);
        expect(result.rest_days).toBe(5);
      });

      it('should count hard days (load >= 50)', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', { icu_training_load: 50 }),
          createActivity('2025-01-07', 'Run', { icu_training_load: 100 }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.hard_days).toBe(2);
        expect(result.easy_days).toBe(0);
        expect(result.rest_days).toBe(5);
      });

      it('should combine multiple activities on same day', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', { icu_training_load: 30 }),
          createActivity('2025-01-06', 'Swim', { icu_training_load: 25 }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.hard_days).toBe(1); // 30 + 25 = 55 >= 50
        expect(result.rest_days).toBe(6);
      });

      it('should treat breathing-only days as rest days', () => {
        const activities = [
          createActivity('2025-01-06', 'Other', {
            name: 'Breathing',
            icu_training_load: 10,
          }),
          createActivity('2025-01-07', 'Run', { icu_training_load: 50 }),
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.rest_days).toBe(6); // Jan 6 treated as rest
        expect(result.hard_days).toBe(1); // Jan 7
      });
    });

    describe('fitness metrics (CTL, ATL, TSB)', () => {
      it('should use provided CTL and ATL', () => {
        const activities: ActivityData[] = [];
        const result = analyzeTraining(activities, '2025-01-06', 50, 30);

        expect(result.ctl).toBe(50);
        expect(result.atl).toBe(30);
      });

      it('should calculate TSB as CTL - ATL', () => {
        const activities: ActivityData[] = [];
        const result = analyzeTraining(activities, '2025-01-06', 60, 40);

        expect(result.tsb).toBe(20);
      });

      it('should handle negative TSB (fatigue > fitness)', () => {
        const activities: ActivityData[] = [];
        const result = analyzeTraining(activities, '2025-01-06', 40, 60);

        expect(result.tsb).toBe(-20);
      });

      it('should default CTL and ATL to 0', () => {
        const activities: ActivityData[] = [];
        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.ctl).toBe(0);
        expect(result.atl).toBe(0);
        expect(result.tsb).toBe(0);
      });
    });

    describe('load change calculation', () => {
      it('should calculate load increase from previous week', () => {
        const activities = [createActivity('2025-01-06', 'Run', { icu_training_load: 100 })];
        const previousWeekLoad = 80;

        const result = analyzeTraining(activities, '2025-01-06', 0, 0, previousWeekLoad);

        expect(result.load_change_from_previous_week).toBe(25); // (100-80)/80 * 100
      });

      it('should calculate load decrease from previous week', () => {
        const activities = [createActivity('2025-01-06', 'Run', { icu_training_load: 60 })];
        const previousWeekLoad = 80;

        const result = analyzeTraining(activities, '2025-01-06', 0, 0, previousWeekLoad);

        expect(result.load_change_from_previous_week).toBe(-25); // (60-80)/80 * 100
      });

      it('should return 0 when previous week load is 0', () => {
        const activities = [createActivity('2025-01-06', 'Run', { icu_training_load: 100 })];

        const result = analyzeTraining(activities, '2025-01-06', 0, 0, 0);

        expect(result.load_change_from_previous_week).toBe(0);
      });

      it('should return null when previousWeekLoad is not provided', () => {
        const activities = [createActivity('2025-01-06', 'Run', { icu_training_load: 100 })];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.previous_week_load).toBeNull();
        expect(result.load_change_from_previous_week).toBeNull();
      });

      it('should record previous_week_load when provided', () => {
        const activities = [createActivity('2025-01-06', 'Run', { icu_training_load: 100 })];

        const result = analyzeTraining(activities, '2025-01-06', 0, 0, 80);

        expect(result.previous_week_load).toBe(80);
        expect(result.load_change_from_previous_week).toBe(25);
      });
    });

    describe('rounding', () => {
      it('should round hours to one decimal place', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', { moving_time: 3661 }), // 1.017 hours
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.total_hours).toBe(1);
        expect(Number.isInteger(result.total_hours * 10)).toBe(true);
      });

      it('should round distance to one decimal place', () => {
        const activities = [
          createActivity('2025-01-06', 'Run', { distance: 10567 }), // 10.567 km
        ];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(result.total_distance_km).toBe(10.6);
      });

      it('should round TSS to integer', () => {
        const activities = [createActivity('2025-01-06', 'Run', { icu_training_load: 50.7 })];

        const result = analyzeTraining(activities, '2025-01-06');

        expect(Number.isInteger(result.total_load_tss)).toBe(true);
      });
    });
  });

  describe('loadActivitiesData', () => {
    beforeEach(() => {
      vi.resetModules();
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should load activities from file', async () => {
      const mockData = {
        activities: [
          {
            id: 'activity-1',
            start_date_local: '2025-01-06T10:00:00',
            type: 'Run',
            icu_training_load: 50,
          },
          {
            id: 'activity-2',
            start_date_local: '2025-01-07T10:00:00',
            type: 'Ride',
            icu_training_load: 80,
          },
        ],
      };

      vi.doMock('fs', () => ({
        readFileSync: vi.fn(() => JSON.stringify(mockData)),
      }));

      const result = await loadActivitiesData('/path/to/file.json');

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('activity-1');
    });

    it('should return empty array when activities property is missing', async () => {
      const mockData = {};

      vi.doMock('fs', () => ({
        readFileSync: vi.fn(() => JSON.stringify(mockData)),
      }));

      const result = await loadActivitiesData('/path/to/file.json');

      expect(result).toEqual([]);
    });

    it('should handle empty activities array', async () => {
      const mockData = {
        activities: [],
      };

      vi.doMock('fs', () => ({
        readFileSync: vi.fn(() => JSON.stringify(mockData)),
      }));

      const result = await loadActivitiesData('/path/to/file.json');

      expect(result).toEqual([]);
    });
  });
});

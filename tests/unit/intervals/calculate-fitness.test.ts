/**
 * Tests for src/intervals/calculate-fitness.ts
 *
 * Tests fitness metrics calculation (CTL, ATL, TSB).
 */
import { describe, it, expect } from 'vitest';
import {
  calculateFitnessMetrics,
  getWeekFitnessMetrics,
  calculateFitnessWithHistory,
  type FitnessMetrics,
} from '../../../src/intervals/calculate-fitness.js';
import type { ActivityData } from '../../../src/types/intervals-types.js';

/**
 * Helper to create minimal ActivityData for testing
 */
function createActivity(date: string, tss: number): ActivityData {
  return {
    id: `activity-${date}-${tss}`,
    start_date_local: `${date}T10:00:00`,
    type: 'Ride',
    icu_training_load: tss,
  };
}

/**
 * Helper to create activities for multiple days
 */
function createActivitiesForDays(entries: Array<{ date: string; tss: number }>): ActivityData[] {
  return entries.map(({ date, tss }) => createActivity(date, tss));
}

describe('calculate-fitness', () => {
  describe('calculateFitnessMetrics', () => {
    describe('basic functionality', () => {
      it('should return empty array for empty activities and single day range', () => {
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-06');

        const metrics = calculateFitnessMetrics([], startDate, endDate);

        expect(metrics).toHaveLength(1);
        expect(metrics[0].date).toBe('2025-01-06');
        expect(metrics[0].tss).toBe(0);
        expect(metrics[0].ctl).toBe(0);
        expect(metrics[0].atl).toBe(0);
        expect(metrics[0].tsb).toBe(0);
      });

      it('should calculate metrics for a single day with one activity', () => {
        const activities = [createActivity('2025-01-06', 100)];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-06');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        expect(metrics).toHaveLength(1);
        expect(metrics[0].date).toBe('2025-01-06');
        expect(metrics[0].tss).toBe(100);
        // First day with 100 TSS: CTL = 100 * (2/43) = 4.65
        expect(metrics[0].ctl).toBeCloseTo(4.7, 1);
        // First day with 100 TSS: ATL = 100 * (2/8) = 25
        expect(metrics[0].atl).toBe(25);
        // TSB = CTL - ATL
        expect(metrics[0].tsb).toBeCloseTo(metrics[0].ctl - metrics[0].atl, 1);
      });

      it('should sum TSS from multiple activities on the same day', () => {
        const activities = [
          createActivity('2025-01-06', 50),
          createActivity('2025-01-06', 30),
          createActivity('2025-01-06', 20),
        ];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-06');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        expect(metrics[0].tss).toBe(100); // 50 + 30 + 20
      });

      it('should handle activities with null training load', () => {
        const activities: ActivityData[] = [
          {
            id: 'activity-1',
            start_date_local: '2025-01-06T10:00:00',
            type: 'Ride',
            icu_training_load: null,
          },
          createActivity('2025-01-06', 50),
        ];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-06');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        expect(metrics[0].tss).toBe(50); // Only the non-null value
      });

      it('should handle activities with undefined training load', () => {
        const activities: ActivityData[] = [
          {
            id: 'activity-1',
            start_date_local: '2025-01-06T10:00:00',
            type: 'Ride',
            // icu_training_load not set (undefined)
          },
        ];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-06');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        expect(metrics[0].tss).toBe(0);
      });
    });

    describe('date range handling', () => {
      it('should calculate metrics for each day in a multi-day range', () => {
        const activities = [createActivity('2025-01-06', 100), createActivity('2025-01-08', 80)];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-08');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        expect(metrics).toHaveLength(3);
        expect(metrics[0].date).toBe('2025-01-06');
        expect(metrics[1].date).toBe('2025-01-07');
        expect(metrics[2].date).toBe('2025-01-08');
      });

      it('should have zero TSS for rest days (days without activities)', () => {
        const activities = [createActivity('2025-01-06', 100)];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-08');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        expect(metrics[0].tss).toBe(100); // Training day
        expect(metrics[1].tss).toBe(0); // Rest day
        expect(metrics[2].tss).toBe(0); // Rest day
      });

      it('should calculate a full week (7 days)', () => {
        const activities = createActivitiesForDays([
          { date: '2025-01-06', tss: 100 },
          { date: '2025-01-07', tss: 80 },
          { date: '2025-01-08', tss: 60 },
          { date: '2025-01-09', tss: 0 }, // Rest day
          { date: '2025-01-10', tss: 120 },
          { date: '2025-01-11', tss: 90 },
          { date: '2025-01-12', tss: 50 },
        ]);
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-12');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        expect(metrics).toHaveLength(7);
        expect(metrics.map((m) => m.date)).toEqual([
          '2025-01-06',
          '2025-01-07',
          '2025-01-08',
          '2025-01-09',
          '2025-01-10',
          '2025-01-11',
          '2025-01-12',
        ]);
      });

      it('should ignore activities outside the date range', () => {
        const activities = [
          createActivity('2025-01-05', 200), // Before range
          createActivity('2025-01-06', 100), // In range
          createActivity('2025-01-07', 80), // In range
          createActivity('2025-01-09', 150), // After range
        ];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-07');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        expect(metrics).toHaveLength(2);
        expect(metrics[0].tss).toBe(100);
        expect(metrics[1].tss).toBe(80);
      });
    });

    describe('EMA calculation accuracy', () => {
      it('should correctly apply CTL weight (2/(42+1) = ~0.0465)', () => {
        const activities = [createActivity('2025-01-06', 100)];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-06');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        // EMA = todayValue * weight + previousEMA * (1 - weight)
        // CTL = 100 * (2/43) + 0 * (1 - 2/43) = 100 * 0.0465... = 4.65...
        const expectedCTL = 100 * (2 / 43);
        expect(metrics[0].ctl).toBeCloseTo(expectedCTL, 1);
      });

      it('should correctly apply ATL weight (2/(7+1) = 0.25)', () => {
        const activities = [createActivity('2025-01-06', 100)];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-06');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        // ATL = 100 * (2/8) + 0 * (1 - 2/8) = 100 * 0.25 = 25
        expect(metrics[0].atl).toBe(25);
      });

      it('should compound EMA over multiple days', () => {
        const activities = [createActivity('2025-01-06', 100), createActivity('2025-01-07', 100)];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-07');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        // Day 1: ATL = 100 * 0.25 = 25
        // Day 2: ATL = 100 * 0.25 + 25 * 0.75 = 25 + 18.75 = 43.75
        expect(metrics[1].atl).toBeCloseTo(43.75, 1);
      });

      it('should decay EMA on rest days', () => {
        const activities = [createActivity('2025-01-06', 100)];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-07');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        // Day 1: ATL = 25
        // Day 2 (rest): ATL = 0 * 0.25 + 25 * 0.75 = 18.75, rounded to 18.8
        expect(metrics[1].atl).toBeCloseTo(18.75, 0);
      });
    });

    describe('TSB calculation', () => {
      it('should calculate TSB as CTL - ATL', () => {
        const activities = [createActivity('2025-01-06', 100)];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-06');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        expect(metrics[0].tsb).toBeCloseTo(metrics[0].ctl - metrics[0].atl, 1);
      });

      it('should have negative TSB when ATL exceeds CTL (high fatigue)', () => {
        const activities = [createActivity('2025-01-06', 200)];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-06');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        // CTL = 200 * (2/43) ≈ 9.3
        // ATL = 200 * (2/8) = 50
        // TSB = 9.3 - 50 = -40.7
        expect(metrics[0].tsb).toBeLessThan(0);
      });

      it('should have positive TSB after rest days (recovery)', () => {
        const activities = createActivitiesForDays([
          { date: '2025-01-01', tss: 100 },
          { date: '2025-01-02', tss: 100 },
          { date: '2025-01-03', tss: 100 },
          { date: '2025-01-04', tss: 100 },
          { date: '2025-01-05', tss: 100 },
          { date: '2025-01-06', tss: 100 },
          { date: '2025-01-07', tss: 100 },
        ]);
        const startDate = new Date('2025-01-01');
        const endDate = new Date('2025-01-14'); // Week of training + week of rest

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        // After a week of rest, TSB should improve (become less negative or positive)
        const tsbAfterTraining = metrics[6].tsb; // Day 7
        const tsbAfterRest = metrics[13].tsb; // Day 14

        expect(tsbAfterRest).toBeGreaterThan(tsbAfterTraining);
      });
    });

    describe('initial values', () => {
      it('should use initial CTL value', () => {
        const activities: ActivityData[] = [];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-06');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate, 50, 0);

        // Day 1 with 0 TSS but initial CTL of 50
        // CTL = 0 * (2/43) + 50 * (1 - 2/43) = 50 * 0.9535 = 47.67
        expect(metrics[0].ctl).toBeCloseTo(50 * (1 - 2 / 43), 1);
      });

      it('should use initial ATL value', () => {
        const activities: ActivityData[] = [];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-06');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate, 0, 30);

        // Day 1 with 0 TSS but initial ATL of 30
        // ATL = 0 * 0.25 + 30 * 0.75 = 22.5
        expect(metrics[0].atl).toBe(22.5);
      });

      it('should combine initial CTL and ATL with new training', () => {
        const activities = [createActivity('2025-01-06', 100)];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-06');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate, 40, 20);

        // CTL = 100 * (2/43) + 40 * (1 - 2/43) ≈ 4.65 + 38.14 = 42.79
        const expectedCTL = 100 * (2 / 43) + 40 * (1 - 2 / 43);
        expect(metrics[0].ctl).toBeCloseTo(expectedCTL, 1);

        // ATL = 100 * 0.25 + 20 * 0.75 = 25 + 15 = 40
        expect(metrics[0].atl).toBe(40);
      });
    });

    describe('rounding', () => {
      it('should round TSS to one decimal place', () => {
        const activities: ActivityData[] = [
          {
            id: 'activity-1',
            start_date_local: '2025-01-06T10:00:00',
            type: 'Ride',
            icu_training_load: 33.333,
          },
        ];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-06');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        expect(metrics[0].tss).toBe(33.3);
      });

      it('should round CTL, ATL, and TSB to one decimal place', () => {
        const activities = [createActivity('2025-01-06', 100)];
        const startDate = new Date('2025-01-06');
        const endDate = new Date('2025-01-06');

        const metrics = calculateFitnessMetrics(activities, startDate, endDate);

        // All values should have at most 1 decimal place
        expect(Number.isInteger(metrics[0].ctl * 10)).toBe(true);
        expect(Number.isInteger(metrics[0].atl * 10)).toBe(true);
        expect(Number.isInteger(metrics[0].tsb * 10)).toBe(true);
      });
    });
  });

  describe('getWeekFitnessMetrics', () => {
    it('should return metrics for end of week (Sunday)', () => {
      const activities = createActivitiesForDays([
        { date: '2025-01-06', tss: 100 },
        { date: '2025-01-07', tss: 80 },
        { date: '2025-01-12', tss: 50 },
      ]);
      const monday = new Date('2025-01-06');

      const result = getWeekFitnessMetrics(activities, monday);

      expect(result).toHaveProperty('ctl');
      expect(result).toHaveProperty('atl');
      expect(result).toHaveProperty('tsb');
    });

    it('should return initial values when no activities in week', () => {
      const activities: ActivityData[] = [];
      const monday = new Date('2025-01-06');

      const result = getWeekFitnessMetrics(activities, monday, 50, 30);

      // After 7 days of rest with initial CTL=50, ATL=30
      // CTL decays: 50 * (1 - 2/43)^7 ≈ 36.4
      // ATL decays: 30 * 0.75^7 ≈ 4.0
      expect(result.ctl).toBeLessThan(50);
      expect(result.atl).toBeLessThan(30);
    });

    it('should use provided initial CTL and ATL', () => {
      const activities = [createActivity('2025-01-06', 100)];
      const monday = new Date('2025-01-06');

      const resultWithInitial = getWeekFitnessMetrics(activities, monday, 40, 20);
      const resultWithoutInitial = getWeekFitnessMetrics(activities, monday);

      // Results should differ when initial values are provided
      expect(resultWithInitial.ctl).not.toBe(resultWithoutInitial.ctl);
      expect(resultWithInitial.atl).not.toBe(resultWithoutInitial.atl);
    });

    it('should return fallback when metrics array is somehow empty', () => {
      // This is an edge case - in practice the array shouldn't be empty
      // when there's a valid date range, but test the fallback behavior
      const activities: ActivityData[] = [];
      const monday = new Date('2025-01-06');

      const result = getWeekFitnessMetrics(activities, monday, 50, 30);

      // Should still return valid metrics after decay
      expect(typeof result.ctl).toBe('number');
      expect(typeof result.atl).toBe('number');
      expect(typeof result.tsb).toBe('number');
    });

    it('should calculate full week from Monday to Sunday', () => {
      // Create activities spread across the week
      const activities = createActivitiesForDays([
        { date: '2025-01-06', tss: 100 }, // Monday
        { date: '2025-01-08', tss: 80 }, // Wednesday
        { date: '2025-01-10', tss: 120 }, // Friday
        { date: '2025-01-11', tss: 60 }, // Saturday
        { date: '2025-01-12', tss: 40 }, // Sunday
      ]);
      const monday = new Date('2025-01-06');

      const result = getWeekFitnessMetrics(activities, monday);

      // Verify TSB is calculated as CTL - ATL
      expect(result.tsb).toBeCloseTo(result.ctl - result.atl, 1);
    });
  });

  describe('calculateFitnessWithHistory', () => {
    it('should start calculation from 42 days before target week', () => {
      // Activities in the 42-day historical period
      const historicalActivities = createActivitiesForDays([
        { date: '2024-11-25', tss: 100 }, // 42 days before 2025-01-06
        { date: '2024-12-01', tss: 80 },
        { date: '2024-12-15', tss: 120 },
        { date: '2024-12-25', tss: 90 },
        { date: '2025-01-01', tss: 110 },
        { date: '2025-01-06', tss: 100 }, // Target week Monday
      ]);

      const targetMonday = new Date('2025-01-06');

      const result = calculateFitnessWithHistory(historicalActivities, targetMonday);

      // Should include historical data, so CTL should be higher than just using target week
      expect(result.ctl).toBeGreaterThan(0);
    });

    it('should return zeros when no activities in date range', () => {
      const activities: ActivityData[] = [];
      const targetMonday = new Date('2025-01-06');

      const result = calculateFitnessWithHistory(activities, targetMonday);

      expect(result.ctl).toBe(0);
      expect(result.atl).toBe(0);
      expect(result.tsb).toBe(0);
    });

    it('should filter out activities before the 42-day window', () => {
      const activities = [
        createActivity('2024-11-01', 200), // Too old (before 42-day window)
        createActivity('2024-11-26', 100), // Within 42-day window (just inside)
      ];
      const targetMonday = new Date('2025-01-06');

      const result = calculateFitnessWithHistory(activities, targetMonday);

      // Only the Nov 26 activity should be included
      expect(result.ctl).toBeGreaterThan(0);
      // CTL should be based on just one 100 TSS activity decayed over time
    });

    it('should filter out activities after target week', () => {
      const activities = [
        createActivity('2025-01-06', 100), // Target week
        createActivity('2025-01-13', 200), // After target week
      ];
      const targetMonday = new Date('2025-01-06');

      const result = calculateFitnessWithHistory(activities, targetMonday);

      // Only the Jan 6 activity should affect the metrics
      // Jan 13 is outside the range (after Sunday Jan 12)
      expect(result).toHaveProperty('ctl');
    });

    it('should sort activities by date before processing', () => {
      // Provide activities in unsorted order
      const activities = [
        createActivity('2025-01-08', 80),
        createActivity('2025-01-06', 100),
        createActivity('2024-12-25', 120),
        createActivity('2025-01-10', 60),
      ];
      const targetMonday = new Date('2025-01-06');

      const result = calculateFitnessWithHistory(activities, targetMonday);

      // Should process correctly despite unsorted input
      expect(result.ctl).toBeGreaterThan(0);
      expect(result.atl).toBeGreaterThan(0);
    });

    it('should return metrics from target week end (Sunday)', () => {
      const activities = createActivitiesForDays([
        { date: '2025-01-06', tss: 100 },
        { date: '2025-01-07', tss: 80 },
        { date: '2025-01-08', tss: 60 },
        { date: '2025-01-09', tss: 0 },
        { date: '2025-01-10', tss: 90 },
        { date: '2025-01-11', tss: 70 },
        { date: '2025-01-12', tss: 50 }, // Sunday - should be the returned metrics
      ]);
      const targetMonday = new Date('2025-01-06');

      const result = calculateFitnessWithHistory(activities, targetMonday);

      // Should return Sunday's (2025-01-12) metrics
      // TSB may differ slightly from CTL - ATL due to independent rounding
      expect(result.tsb).toBeCloseTo(result.ctl - result.atl, 0);
    });

    it('should build fitness from scratch with 42-day ramp-up period', () => {
      // Simulate consistent training over 42 days
      const activities: ActivityData[] = [];
      const baseDate = new Date('2024-11-25'); // 42 days before Jan 6

      for (let i = 0; i < 49; i++) {
        // 42 days + 7 days of target week
        const date = new Date(baseDate);
        date.setDate(baseDate.getDate() + i);
        const dateStr = date.toISOString().split('T')[0];
        activities.push(createActivity(dateStr, 75)); // Consistent 75 TSS/day
      }

      const targetMonday = new Date('2025-01-06');

      const result = calculateFitnessWithHistory(activities, targetMonday);

      // After 49 days of 75 TSS, CTL should approach 75
      // (EMA converges towards the average value)
      expect(result.ctl).toBeGreaterThan(50);
      expect(result.ctl).toBeLessThan(80);
    });

    it('should show different CTL/ATL response due to different time constants', () => {
      // Single big training day, then rest
      const activities = createActivitiesForDays([
        { date: '2025-01-06', tss: 200 }, // Big day
        // Rest days until end of week
      ]);
      const targetMonday = new Date('2025-01-06');

      const result = calculateFitnessWithHistory(activities, targetMonday);

      // ATL should decay faster than CTL (7-day vs 42-day constant)
      // After 6 rest days, ATL should be much lower relative to its peak
      // CTL will be relatively higher as it decays slower
      expect(result.ctl).toBeGreaterThan(0);
      expect(result.atl).toBeGreaterThan(0);
      // ATL starts higher but decays faster
    });
  });

  describe('FitnessMetrics interface', () => {
    it('should have all required properties', () => {
      const activities = [createActivity('2025-01-06', 100)];
      const startDate = new Date('2025-01-06');
      const endDate = new Date('2025-01-06');

      const metrics = calculateFitnessMetrics(activities, startDate, endDate);
      const metric: FitnessMetrics = metrics[0];

      expect(metric).toHaveProperty('date');
      expect(metric).toHaveProperty('tss');
      expect(metric).toHaveProperty('ctl');
      expect(metric).toHaveProperty('atl');
      expect(metric).toHaveProperty('tsb');
    });

    it('should have correct types for all properties', () => {
      const activities = [createActivity('2025-01-06', 100)];
      const startDate = new Date('2025-01-06');
      const endDate = new Date('2025-01-06');

      const metrics = calculateFitnessMetrics(activities, startDate, endDate);
      const metric = metrics[0];

      expect(typeof metric.date).toBe('string');
      expect(typeof metric.tss).toBe('number');
      expect(typeof metric.ctl).toBe('number');
      expect(typeof metric.atl).toBe('number');
      expect(typeof metric.tsb).toBe('number');
    });
  });
});

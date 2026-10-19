import { describe, expect, it } from 'vitest';
import { comparePlanVsActual } from '../../../src/intervals/plan-comparison/index.js';
import fixture from '../../fixtures/intervals/plan-sports.json';

const weekStart = new Date('2026-01-12T00:00:00');

describe('compatible sports in plan adherence', () => {
  it('leaves an incompatible session unplanned despite identical duration and load', () => {
    const result = comparePlanVsActual([fixture.events[1]], [fixture.activities[2]], weekStart);
    expect(result.matched_workouts).toHaveLength(0);
    expect(result.missed_workouts.map(({ planned }) => planned.id)).toEqual(['planned-swim']);
    expect(result.unplanned_workouts.map(({ actual }) => actual.id)).toEqual(['wrong-ride']);
  });

  it('chooses the available compatible session over a wrong sport with a perfect load and duration', () => {
    const result = comparePlanVsActual(fixture.events, fixture.activities, weekStart);
    expect(result.matched_workouts.map(({ planned, actual }) => [planned.id, actual.id])).toEqual([
      ['planned-ride', 'compatible-ride'],
    ]);
    expect(result.missed_workouts.map(({ planned }) => planned.id)).toEqual(['planned-swim']);
    expect(result.unplanned_workouts.map(({ actual }) => actual.id)).toEqual([
      'wrong-swim',
      'wrong-ride',
    ]);
  });

  it.each([
    ['Ride', 'VirtualRide'],
    ['Run', 'VirtualRun'],
  ])('keeps the established %s plan to %s activity compatibility', (plannedType, actualType) => {
    const result = comparePlanVsActual(
      [{ ...fixture.events[0], type: plannedType }],
      [{ ...fixture.activities[0], type: actualType }],
      weekStart
    );
    expect(
      result.matched_workouts.map(({ actual, match_quality }) => [actual.id, match_quality])
    ).toEqual([['wrong-swim', 'exact']]);
  });

  it('uses a compatible activity only once and keeps another day unmatched', () => {
    const result = comparePlanVsActual(
      [
        fixture.events[0],
        { ...fixture.events[0], id: 'second-ride' },
        { ...fixture.events[0], id: 'next-day-ride', start_date_local: '2026-01-13T09:00:00' },
      ],
      [fixture.activities[1]],
      weekStart
    );
    expect(result.matched_workouts.map(({ planned, actual }) => [planned.id, actual.id])).toEqual([
      ['planned-ride', 'compatible-ride'],
    ]);
    expect(result.missed_workouts.map(({ planned }) => planned.id)).toEqual([
      'second-ride',
      'next-day-ride',
    ]);
  });
});

describe('comparable sport load buckets', () => {
  it.each([
    ['Swim', 'Ride'],
    ['Swimming', 'Cycling'],
  ])(
    'compares WORKOUT sport types against normalized %s and %s activities',
    (swimType, rideType) => {
      const result = comparePlanVsActual(
        fixture.events,
        fixture.activities.map((activity) => ({
          ...activity,
          type: activity.id === 'wrong-swim' ? swimType : rideType,
        })),
        weekStart
      );
      expect(result.load_comparison.by_discipline).toEqual([
        {
          discipline: 'Ride',
          planned_load: 100,
          actual_load: 90,
          difference: -10,
          difference_percent: -10,
        },
        {
          discipline: 'Swim',
          planned_load: 60,
          actual_load: 100,
          difference: 40,
          difference_percent: 66.7,
        },
      ]);
      expect(result.load_comparison.planned_total_load).toBe(160);
      expect(result.load_comparison.actual_total_load).toBe(190);
      expect(result.load_comparison.load_difference).toBe(30);
      expect(
        result.load_comparison.by_discipline.reduce((sum, sport) => sum + sport.planned_load, 0)
      ).toBe(160);
      expect(
        result.load_comparison.by_discipline.reduce((sum, sport) => sum + sport.actual_load, 0)
      ).toBe(190);
    }
  );
});

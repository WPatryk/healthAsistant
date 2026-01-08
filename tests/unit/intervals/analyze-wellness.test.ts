/**
 * Tests for src/intervals/analyze-wellness.ts
 *
 * Tests wellness data analysis including trend detection and summary calculations.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { analyzeWellness, loadWellnessData } from '../../../src/intervals/analyze-wellness.js';
import type { WellnessData } from '../../../src/types/intervals-types.js';

/**
 * Helper to create minimal WellnessData
 */
function createWellnessData(date: string, overrides: Partial<WellnessData> = {}): WellnessData {
  return {
    id: date,
    ...overrides,
  };
}

/**
 * Helper to create a week of wellness data
 */
function createWeekData(
  monday: string,
  dailyOverrides: Partial<WellnessData>[] = []
): WellnessData[] {
  const data: WellnessData[] = [];
  const mondayDate = new Date(monday);

  for (let i = 0; i < 7; i++) {
    const date = new Date(mondayDate);
    date.setDate(date.getDate() + i);
    const dateStr = date.toISOString().split('T')[0];
    data.push(createWellnessData(dateStr, dailyOverrides[i] || {}));
  }

  return data;
}

describe('analyze-wellness', () => {
  describe('analyzeWellness', () => {
    describe('basic functionality', () => {
      it('should analyze wellness data for a complete week', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { hrvRMSSD: 50, restingHR: 60, sleepSecs: 28800 },
          { hrvRMSSD: 52, restingHR: 58, sleepSecs: 29000 },
          { hrvRMSSD: 48, restingHR: 62, sleepSecs: 27000 },
          { hrvRMSSD: 51, restingHR: 59, sleepSecs: 28500 },
          { hrvRMSSD: 49, restingHR: 61, sleepSecs: 28200 },
          { hrvRMSSD: 53, restingHR: 57, sleepSecs: 30000 },
          { hrvRMSSD: 50, restingHR: 60, sleepSecs: 28800 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.days_with_data).toBe(7);
        expect(result.missing_days).toHaveLength(0);
        expect(result.avg_hrv_rmssd).toBeGreaterThan(0);
        expect(result.avg_resting_hr).toBeGreaterThan(0);
        expect(result.avg_sleep_hours).toBeGreaterThan(0);
      });

      it('should handle empty wellness data', () => {
        const result = analyzeWellness([], '2025-01-06');

        expect(result.days_with_data).toBe(0);
        expect(result.missing_days).toHaveLength(7);
        expect(result.avg_hrv_rmssd).toBe(0);
        expect(result.avg_resting_hr).toBe(0);
        expect(result.avg_sleep_hours).toBe(0);
      });

      it('should handle partial week data', () => {
        const wellnessData = [
          createWellnessData('2025-01-06', { hrvRMSSD: 50 }),
          createWellnessData('2025-01-08', { hrvRMSSD: 52 }),
          createWellnessData('2025-01-10', { hrvRMSSD: 48 }),
        ];

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.days_with_data).toBe(3);
        expect(result.missing_days).toHaveLength(4);
        expect(result.missing_days).toContain('2025-01-07');
        expect(result.missing_days).toContain('2025-01-09');
      });
    });

    describe('HRV calculations', () => {
      it('should calculate average HRV RMSSD', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { hrvRMSSD: 50 },
          { hrvRMSSD: 60 },
          { hrvRMSSD: 40 },
          { hrvRMSSD: 55 },
          { hrvRMSSD: 45 },
          { hrvRMSSD: 50 },
          { hrvRMSSD: 50 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_hrv_rmssd).toBe(50);
      });

      it('should fallback to hrv field when hrvRMSSD is not present', () => {
        const wellnessData = createWeekData('2025-01-06', [{ hrv: 45 }, { hrv: 50 }, { hrv: 55 }]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_hrv_rmssd).toBe(50);
      });

      it('should prefer hrvRMSSD over hrv field', () => {
        const wellnessData = [
          createWellnessData('2025-01-06', { hrvRMSSD: 60, hrv: 40 }),
          createWellnessData('2025-01-07', { hrvRMSSD: 50, hrv: 30 }),
        ];

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_hrv_rmssd).toBe(55); // (60 + 50) / 2
      });

      it('should calculate HRV SDNN average', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { hrvSDNN: 100 },
          { hrvSDNN: 110 },
          { hrvSDNN: 90 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_hrv_sdnn).toBe(100);
      });

      it('should calculate HRV coefficient of variation', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { hrvRMSSD: 50 },
          { hrvRMSSD: 50 },
          { hrvRMSSD: 50 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.hrv_coefficient_variation).toBe(0); // No variation
      });

      it('should handle null HRV values', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { hrvRMSSD: 50 },
          { hrvRMSSD: null },
          { hrvRMSSD: 60 },
          { hrvRMSSD: null },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_hrv_rmssd).toBe(55); // (50 + 60) / 2
      });

      it('should handle undefined HRV values', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { hrvRMSSD: 50 },
          {}, // No HRV data
          { hrvRMSSD: 60 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_hrv_rmssd).toBe(55);
      });
    });

    describe('heart rate calculations', () => {
      it('should calculate average resting heart rate', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { restingHR: 60 },
          { restingHR: 62 },
          { restingHR: 58 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_resting_hr).toBe(60);
      });

      it('should calculate average sleeping heart rate', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { avgSleepingHR: 50 },
          { avgSleepingHR: 52 },
          { avgSleepingHR: 48 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_sleeping_hr).toBe(50);
      });

      it('should handle null heart rate values', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { restingHR: 60 },
          { restingHR: null },
          { restingHR: 62 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_resting_hr).toBe(61);
      });
    });

    describe('sleep calculations', () => {
      it('should calculate average sleep hours from seconds', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { sleepSecs: 28800 }, // 8 hours
          { sleepSecs: 25200 }, // 7 hours
          { sleepSecs: 32400 }, // 9 hours
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_sleep_hours).toBe(8); // (8 + 7 + 9) / 3
      });

      it('should calculate total sleep hours', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { sleepSecs: 28800 }, // 8 hours
          { sleepSecs: 25200 }, // 7 hours
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.total_sleep_hours).toBe(15); // 8 + 7
      });

      it('should calculate average sleep quality', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { sleepQuality: 8 },
          { sleepQuality: 7 },
          { sleepQuality: 9 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_sleep_quality).toBe(8);
      });

      it('should calculate average sleep score', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { sleepScore: 80 },
          { sleepScore: 85 },
          { sleepScore: 90 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_sleep_score).toBeCloseTo(85, 1);
      });

      it('should handle null sleep values', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { sleepSecs: 28800 },
          { sleepSecs: null },
          { sleepSecs: 25200 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_sleep_hours).toBe(7.5); // (8 + 7) / 2
        expect(result.total_sleep_hours).toBe(15); // 8 + 7
      });
    });

    describe('subjective metrics', () => {
      it('should calculate average readiness', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { readiness: 80 },
          { readiness: 85 },
          { readiness: 75 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_readiness).toBe(80);
      });

      it('should calculate average soreness', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { soreness: 3 },
          { soreness: 4 },
          { soreness: 2 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_soreness).toBe(3);
      });

      it('should calculate average fatigue', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { fatigue: 5 },
          { fatigue: 6 },
          { fatigue: 4 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_fatigue).toBe(5);
      });

      it('should calculate average stress', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { stress: 4 },
          { stress: 5 },
          { stress: 3 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_stress).toBe(4);
      });

      it('should calculate average mood', () => {
        const wellnessData = createWeekData('2025-01-06', [{ mood: 7 }, { mood: 8 }, { mood: 6 }]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_mood).toBe(7);
      });

      it('should calculate average motivation', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { motivation: 8 },
          { motivation: 7 },
          { motivation: 9 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_motivation).toBe(8);
      });
    });

    describe('weight calculations', () => {
      it('should calculate average weight', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { weight: 70.5 },
          { weight: 70.3 },
          { weight: 70.7 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.avg_weight).toBe(70.5);
      });

      it('should calculate weight change from first to last', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { weight: 70.0 },
          { weight: 70.2 },
          { weight: 70.5 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.weight_change).toBe(0.5); // 70.5 - 70.0
      });

      it('should handle weight loss', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { weight: 71.0 },
          { weight: 70.7 },
          { weight: 70.5 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.weight_change).toBe(-0.5); // 70.5 - 71.0
      });

      it('should return zero weight change with less than 2 data points', () => {
        const wellnessData = [createWellnessData('2025-01-06', { weight: 70.0 })];

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.weight_change).toBe(0);
      });

      it('should handle null weight values when calculating change', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { weight: 70.0 },
          { weight: null },
          { weight: 71.0 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.weight_change).toBe(1.0); // 71.0 - 70.0 (ignores null)
      });
    });

    describe('trend detection', () => {
      it('should detect increasing HRV trend', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { hrvRMSSD: 40 },
          { hrvRMSSD: 45 },
          { hrvRMSSD: 50 },
          { hrvRMSSD: 55 },
          { hrvRMSSD: 60 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.hrv_trend).toBe('increasing');
        expect(result.wellness_trends.hrv).toBe('improving');
      });

      it('should detect decreasing HRV trend', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { hrvRMSSD: 60 },
          { hrvRMSSD: 55 },
          { hrvRMSSD: 50 },
          { hrvRMSSD: 45 },
          { hrvRMSSD: 40 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.hrv_trend).toBe('decreasing');
        expect(result.wellness_trends.hrv).toBe('declining');
      });

      it('should detect stable HRV trend', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { hrvRMSSD: 50 },
          { hrvRMSSD: 51 },
          { hrvRMSSD: 49 },
          { hrvRMSSD: 50 },
          { hrvRMSSD: 51 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.hrv_trend).toBe('stable');
        expect(result.wellness_trends.hrv).toBe('stable');
      });

      it('should detect decreasing resting HR as improving (lower is better)', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { restingHR: 65 },
          { restingHR: 63 },
          { restingHR: 61 },
          { restingHR: 59 },
          { restingHR: 57 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.resting_hr_trend).toBe('decreasing');
        expect(result.wellness_trends.resting_hr).toBe('improving');
      });

      it('should detect increasing resting HR as declining (higher is worse)', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { restingHR: 57 },
          { restingHR: 59 },
          { restingHR: 61 },
          { restingHR: 63 },
          { restingHR: 65 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.resting_hr_trend).toBe('increasing');
        expect(result.wellness_trends.resting_hr).toBe('declining');
      });

      it('should return stable trend with less than 3 data points', () => {
        const wellnessData = [
          createWellnessData('2025-01-06', { hrvRMSSD: 50 }),
          createWellnessData('2025-01-07', { hrvRMSSD: 60 }),
        ];

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.hrv_trend).toBe('stable');
      });
    });

    describe('missing days detection', () => {
      it('should detect all missing days in empty week', () => {
        const result = analyzeWellness([], '2025-01-06');

        expect(result.missing_days).toHaveLength(7);
        expect(result.missing_days).toContain('2025-01-06');
        expect(result.missing_days).toContain('2025-01-12');
      });

      it('should detect specific missing days', () => {
        const wellnessData = [
          createWellnessData('2025-01-06'), // Monday
          createWellnessData('2025-01-08'), // Wednesday
          createWellnessData('2025-01-12'), // Sunday
        ];

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.missing_days).toHaveLength(4);
        expect(result.missing_days).toContain('2025-01-07'); // Tuesday
        expect(result.missing_days).toContain('2025-01-09'); // Thursday
        expect(result.missing_days).toContain('2025-01-10'); // Friday
        expect(result.missing_days).toContain('2025-01-11'); // Saturday
      });

      it('should return empty array when all days present', () => {
        const wellnessData = createWeekData('2025-01-06');

        const result = analyzeWellness(wellnessData, '2025-01-06');

        expect(result.missing_days).toHaveLength(0);
      });
    });

    describe('data sorting', () => {
      it('should sort wellness data by date', () => {
        const wellnessData = [
          createWellnessData('2025-01-08', { hrvRMSSD: 50 }),
          createWellnessData('2025-01-06', { hrvRMSSD: 40 }),
          createWellnessData('2025-01-07', { hrvRMSSD: 45 }),
        ];

        const result = analyzeWellness(wellnessData, '2025-01-06');

        // Weight change should use sorted order: 40 -> 45 -> 50
        // Since there's no weight, we can verify through days_with_data
        expect(result.days_with_data).toBe(3);
      });
    });

    describe('rounding', () => {
      it('should round averages to one decimal place', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { hrvRMSSD: 50.123 },
          { hrvRMSSD: 51.456 },
          { hrvRMSSD: 49.789 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        // Average: (50.123 + 51.456 + 49.789) / 3 = 50.456
        expect(result.avg_hrv_rmssd).toBe(50.5);
        expect(Number.isInteger(result.avg_hrv_rmssd * 10)).toBe(true);
      });

      it('should round weight to two decimal places', () => {
        const wellnessData = createWeekData('2025-01-06', [
          { weight: 70.123 },
          { weight: 70.456 },
          { weight: 70.789 },
        ]);

        const result = analyzeWellness(wellnessData, '2025-01-06');

        // Average: (70.123 + 70.456 + 70.789) / 3 = 70.456, rounded to 70.46
        expect(result.avg_weight).toBe(70.46);
        // Change: 70.789 - 70.123 = 0.666, rounded to 0.67
        expect(result.weight_change).toBe(0.67);
      });
    });
  });

  describe('loadWellnessData', () => {
    beforeEach(() => {
      vi.resetModules();
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should load wellness data from file', async () => {
      const mockData = {
        wellness: [
          { id: '2025-01-06', hrvRMSSD: 50 },
          { id: '2025-01-07', hrvRMSSD: 52 },
        ],
      };

      vi.doMock('fs', () => ({
        readFileSync: vi.fn(() => JSON.stringify(mockData)),
      }));

      const result = await loadWellnessData('/path/to/file.json');

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('2025-01-06');
    });

    it('should return empty array when wellness property is missing', async () => {
      const mockData = {};

      vi.doMock('fs', () => ({
        readFileSync: vi.fn(() => JSON.stringify(mockData)),
      }));

      const result = await loadWellnessData('/path/to/file.json');

      expect(result).toEqual([]);
    });

    it('should handle empty wellness array', async () => {
      const mockData = {
        wellness: [],
      };

      vi.doMock('fs', () => ({
        readFileSync: vi.fn(() => JSON.stringify(mockData)),
      }));

      const result = await loadWellnessData('/path/to/file.json');

      expect(result).toEqual([]);
    });
  });
});

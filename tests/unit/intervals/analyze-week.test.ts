/**
 * Tests for src/intervals/analyze-week.ts
 *
 * Tests weekly analysis including trend calculation, comparison data extraction,
 * and multi-week comparison functionality.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type {
  WeeklyAnalysis,
  WellnessSummary,
  TrainingSummary,
} from '../../../src/types/intervals-types.js';
import type { RecoveryAnalysis } from '../../../src/types/ai-insights-types.js';

// Mock fs module
vi.mock('fs', () => ({
  existsSync: vi.fn(),
  readFileSync: vi.fn(),
  writeFileSync: vi.fn(),
  mkdirSync: vi.fn(),
}));

// Type definitions for the functions we're testing
interface WeeklyComparisonData {
  week_start: string;
  week_end: string;
  ctl: number;
  atl: number;
  tsb: number;
  total_tss: number;
  total_hours: number;
  activities_count: number;
  avg_hrv: number | null;
  avg_sleep_hours: number | null;
  avg_resting_hr: number | null;
  rest_days: number;
  recovery_status: string;
}

type GetTrendIndicatorFn = (current: number | null, previous: number | null) => string;
type ExtractComparisonDataFn = (analysis: WeeklyAnalysis) => WeeklyComparisonData;
type LoadWeeklyAnalysisFn = (mondayStr: string, dataDir: string) => WeeklyAnalysis | null;
type GenerateComparisonReportFn = (weeks: WeeklyComparisonData[]) => string;

// Create test fixtures
function createMockWellnessSummary(overrides: Partial<WellnessSummary> = {}): WellnessSummary {
  return {
    week_start_date: '2025-01-06',
    athlete_id: 'athlete-123',
    days_with_data: 7,
    avg_hrv_rmssd: 50,
    avg_resting_hr: 60,
    avg_sleep_hours: 7.5,
    avg_sleep_quality: 8,
    avg_sleep_score: 75,
    avg_fatigue: 4,
    avg_soreness: 3,
    avg_mood: 8,
    avg_stress: 3,
    hrv_trend: 'stable',
    sleep_debt_hours: 0,
    ...overrides,
  };
}

function createMockTrainingSummary(overrides: Partial<TrainingSummary> = {}): TrainingSummary {
  return {
    week_start_date: '2025-01-06',
    activities_count: 5,
    total_load_tss: 350,
    total_hours: 8.5,
    total_distance_km: 85,
    rest_days: 2,
    easy_days: 3,
    hard_days: 2,
    intensity_distribution: {
      low_intensity_hours: 6.5,
      moderate_intensity_hours: 1.5,
      high_intensity_hours: 0.5,
      low_intensity_percent: 76,
      moderate_intensity_percent: 18,
      high_intensity_percent: 6,
    },
    discipline_breakdown: {
      Run: { count: 3, hours: 4.5, distance_km: 50, tss: 200 },
      Ride: { count: 2, hours: 4, distance_km: 35, tss: 150 },
    },
    ctl: 45,
    atl: 40,
    tsb: 5,
    ...overrides,
  };
}

function createMockRecoveryAnalysis(overrides: Partial<RecoveryAnalysis> = {}): RecoveryAnalysis {
  return {
    overall_status: 'recovered',
    hrv_status: 'normal',
    sleep_status: 'good',
    load_status: 'moderate',
    red_flags: [],
    insights: {
      hrv_insight: 'HRV is stable',
      sleep_insight: 'Sleep is adequate',
      load_insight: 'Training load is moderate',
      subjective_insight: 'Subjective markers are good',
    },
    recommendations: ['Continue current training approach'],
    ...overrides,
  };
}

function createMockWeeklyAnalysis(overrides: Partial<WeeklyAnalysis> = {}): WeeklyAnalysis {
  const recovery = createMockRecoveryAnalysis();
  return {
    source: 'intervals.icu',
    week_start_date: '2025-01-06',
    week_end_date: '2025-01-12',
    athlete_id: 'athlete-123',
    generated_at: '2025-01-13T10:00:00Z',
    wellness_summary: createMockWellnessSummary(),
    training_summary: createMockTrainingSummary(),
    daily_wellness: [],
    activities: [],
    recovery_analysis: recovery,
    plan_comparison: null,
    tags: ['week-2025-01-06'],
    ...overrides,
  };
}

// Functions under test
let extractComparisonData: ExtractComparisonDataFn;
let getTrendIndicator: GetTrendIndicatorFn;
let loadWeeklyAnalysis: LoadWeeklyAnalysisFn;
let generateComparisonReport: GenerateComparisonReportFn;

beforeEach(async () => {
  // Clear all mocks
  vi.clearAllMocks();

  // Import the module
  const module = (await import('../../../src/intervals/analyze-week.js')) as {
    extractComparisonData: ExtractComparisonDataFn;
    getTrendIndicator: GetTrendIndicatorFn;
    loadWeeklyAnalysis: LoadWeeklyAnalysisFn;
    generateComparisonReport: GenerateComparisonReportFn;
  };

  extractComparisonData = module.extractComparisonData;
  getTrendIndicator = module.getTrendIndicator;
  loadWeeklyAnalysis = module.loadWeeklyAnalysis;
  generateComparisonReport = module.generateComparisonReport;
});

describe('analyze-week', () => {
  describe('getTrendIndicator', () => {
    it('returns — when current is null', () => {
      const result = getTrendIndicator(null, 100);
      expect(result).toBe('—');
    });

    it('returns — when previous is null', () => {
      const result = getTrendIndicator(100, null);
      expect(result).toBe('—');
    });

    it('returns → when change is < 3%', () => {
      const result = getTrendIndicator(102, 100);
      expect(result).toBe('→');
    });

    it('returns ↑ +N% when increase is >= 3%', () => {
      const result = getTrendIndicator(110, 100);
      expect(result).toBe('↑ +10%');
    });

    it('returns ↓ -N% when decrease is >= 3%', () => {
      const result = getTrendIndicator(90, 100);
      expect(result).toBe('↓ -10%');
    });

    it('handles zero previous value (returns → for 0% change)', () => {
      const result = getTrendIndicator(100, 0);
      // When previous is 0, pct = 0, which is < 3%, so returns →
      expect(result).toBe('→');
    });

    it('handles negative values', () => {
      const result = getTrendIndicator(-5, -10);
      expect(result).toBe('↑ +50%');
    });

    it('rounds percentage to nearest integer', () => {
      const result = getTrendIndicator(106, 100);
      expect(result).toBe('↑ +6%');
    });
  });

  describe('extractComparisonData', () => {
    it('extracts all comparison data from weekly analysis', () => {
      const recoveryAnalysis = createMockRecoveryAnalysis({
        overall_status: 'recovered',
      });
      const analysis = createMockWeeklyAnalysis({
        week_start_date: '2025-01-06',
        week_end_date: '2025-01-12',
        wellness_summary: createMockWellnessSummary({
          avg_hrv_rmssd: 55,
          avg_sleep_hours: 7.8,
          avg_resting_hr: 58,
        }),
        training_summary: createMockTrainingSummary({
          total_load_tss: 400,
          total_hours: 9.5,
          activities_count: 6,
          rest_days: 1,
          ctl: 50,
          atl: 45,
          tsb: 5,
        }),
        recovery_analysis: recoveryAnalysis,
      });

      const result = extractComparisonData(analysis);

      expect(result).toEqual({
        week_start: '2025-01-06',
        week_end: '2025-01-12',
        ctl: 50,
        atl: 45,
        tsb: 5,
        total_tss: 400,
        total_hours: 9.5,
        activities_count: 6,
        avg_hrv: 55,
        avg_sleep_hours: 7.8,
        avg_resting_hr: 58,
        rest_days: 1,
        recovery_status: 'recovered',
      });
    });

    it('handles null wellness metrics', () => {
      const analysis = createMockWeeklyAnalysis({
        wellness_summary: createMockWellnessSummary({
          avg_hrv_rmssd: null,
          avg_sleep_hours: null,
          avg_resting_hr: null,
        }),
      });

      const result = extractComparisonData(analysis);

      expect(result.avg_hrv).toBeNull();
      expect(result.avg_sleep_hours).toBeNull();
      expect(result.avg_resting_hr).toBeNull();
    });

    it('handles missing CTL/ATL/TSB (uses 0 as default)', () => {
      const analysis = createMockWeeklyAnalysis({
        training_summary: createMockTrainingSummary({
          ctl: undefined,
          atl: undefined,
          tsb: undefined,
        }),
      });

      const result = extractComparisonData(analysis);

      expect(result.ctl).toBe(0);
      expect(result.atl).toBe(0);
      expect(result.tsb).toBe(0);
    });
  });

  describe('loadWeeklyAnalysis', () => {
    it('returns null when file does not exist', () => {
      vi.mocked(existsSync).mockReturnValue(false);

      const result = loadWeeklyAnalysis('2025-01-06', 'data/training/analysis');

      expect(result).toBeNull();
      expect(existsSync).toHaveBeenCalledWith(
        join('data/training/analysis', '2025-01-06_weekly-analysis.json')
      );
    });

    it('returns parsed analysis when file exists', () => {
      const mockAnalysis = createMockWeeklyAnalysis();
      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue(JSON.stringify(mockAnalysis));

      const result = loadWeeklyAnalysis('2025-01-06', 'data/training/analysis');

      expect(result).toEqual(mockAnalysis);
      expect(readFileSync).toHaveBeenCalledWith(
        join('data/training/analysis', '2025-01-06_weekly-analysis.json'),
        'utf-8'
      );
    });

    it('returns null when JSON parsing fails', () => {
      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue('invalid json{');

      const result = loadWeeklyAnalysis('2025-01-06', 'data/training/analysis');

      expect(result).toBeNull();
    });
  });

  describe('generateComparisonReport', () => {
    it('generates comparison report for multiple weeks', () => {
      vi.mocked(mkdirSync).mockReturnValue(undefined);
      vi.mocked(writeFileSync).mockReturnValue(undefined);

      const weeks: WeeklyComparisonData[] = [
        {
          week_start: '2025-01-13',
          week_end: '2025-01-19',
          ctl: 50,
          atl: 45,
          tsb: 5,
          total_tss: 400,
          total_hours: 9.5,
          activities_count: 6,
          avg_hrv: 55,
          avg_sleep_hours: 7.8,
          avg_resting_hr: 58,
          rest_days: 1,
          recovery_status: 'recovered',
        },
        {
          week_start: '2025-01-06',
          week_end: '2025-01-12',
          ctl: 45,
          atl: 40,
          tsb: 5,
          total_tss: 350,
          total_hours: 8.5,
          activities_count: 5,
          avg_hrv: 50,
          avg_sleep_hours: 7.5,
          avg_resting_hr: 60,
          rest_days: 2,
          recovery_status: 'recovered',
        },
      ];

      const result = generateComparisonReport(weeks);

      expect(result).toContain('2025-01-13_comparison-2w.md');
      expect(mkdirSync).toHaveBeenCalledWith('reports/training', { recursive: true });
      expect(writeFileSync).toHaveBeenCalled();

      // Verify report content
      const writtenContent = vi.mocked(writeFileSync).mock.calls[0][1] as string;
      expect(writtenContent).toContain('# 2-Week Training Comparison');
      expect(writtenContent).toContain('2025-01-06');
      expect(writtenContent).toContain('2025-01-13');
      expect(writtenContent).toContain('CTL (Fitness)');
      expect(writtenContent).toContain('TSB (Form)');
    });

    it('calculates trends correctly', () => {
      vi.mocked(mkdirSync).mockReturnValue(undefined);
      vi.mocked(writeFileSync).mockReturnValue(undefined);

      const weeks: WeeklyComparisonData[] = [
        {
          week_start: '2025-01-13',
          week_end: '2025-01-19',
          ctl: 60,
          atl: 55,
          tsb: 5,
          total_tss: 500,
          total_hours: 11,
          activities_count: 7,
          avg_hrv: 65,
          avg_sleep_hours: 8,
          avg_resting_hr: 55,
          rest_days: 0,
          recovery_status: 'recovered',
        },
        {
          week_start: '2025-01-06',
          week_end: '2025-01-12',
          ctl: 50,
          atl: 45,
          tsb: 5,
          total_tss: 400,
          total_hours: 9,
          activities_count: 6,
          avg_hrv: 55,
          avg_sleep_hours: 7.5,
          avg_resting_hr: 58,
          rest_days: 1,
          recovery_status: 'recovered',
        },
      ];

      generateComparisonReport(weeks);

      const writtenContent = vi.mocked(writeFileSync).mock.calls[0][1] as string;
      // CTL increased from 50 to 60 (+20%)
      expect(writtenContent).toContain('↑ +20%');
    });

    it('handles null HRV values', () => {
      vi.mocked(mkdirSync).mockReturnValue(undefined);
      vi.mocked(writeFileSync).mockReturnValue(undefined);

      const weeks: WeeklyComparisonData[] = [
        {
          week_start: '2025-01-13',
          week_end: '2025-01-19',
          ctl: 50,
          atl: 45,
          tsb: 5,
          total_tss: 400,
          total_hours: 9,
          activities_count: 6,
          avg_hrv: null,
          avg_sleep_hours: 7.8,
          avg_resting_hr: 58,
          rest_days: 1,
          recovery_status: 'recovered',
        },
      ];

      generateComparisonReport(weeks);

      const writtenContent = vi.mocked(writeFileSync).mock.calls[0][1] as string;
      expect(writtenContent).toContain('N/A');
    });

    it('provides fitness trajectory assessment for building CTL', () => {
      vi.mocked(mkdirSync).mockReturnValue(undefined);
      vi.mocked(writeFileSync).mockReturnValue(undefined);

      const weeks: WeeklyComparisonData[] = [
        {
          week_start: '2025-01-13',
          week_end: '2025-01-19',
          ctl: 60,
          atl: 55,
          tsb: 5,
          total_tss: 500,
          total_hours: 11,
          activities_count: 7,
          avg_hrv: 65,
          avg_sleep_hours: 8,
          avg_resting_hr: 55,
          rest_days: 0,
          recovery_status: 'recovered',
        },
        {
          week_start: '2025-01-06',
          week_end: '2025-01-12',
          ctl: 50,
          atl: 45,
          tsb: 5,
          total_tss: 400,
          total_hours: 9,
          activities_count: 6,
          avg_hrv: 55,
          avg_sleep_hours: 7.5,
          avg_resting_hr: 58,
          rest_days: 1,
          recovery_status: 'recovered',
        },
      ];

      generateComparisonReport(weeks);

      const writtenContent = vi.mocked(writeFileSync).mock.calls[0][1] as string;
      // CTL increased by 10, which is > 5
      expect(writtenContent).toContain('**Building**');
    });

    it('provides form assessment for different TSB ranges', () => {
      vi.mocked(mkdirSync).mockReturnValue(undefined);
      vi.mocked(writeFileSync).mockReturnValue(undefined);

      // Test high TSB (> 15)
      let weeks: WeeklyComparisonData[] = [
        {
          week_start: '2025-01-13',
          week_end: '2025-01-19',
          ctl: 50,
          atl: 30,
          tsb: 20,
          total_tss: 300,
          total_hours: 7,
          activities_count: 4,
          avg_hrv: 60,
          avg_sleep_hours: 8,
          avg_resting_hr: 55,
          rest_days: 3,
          recovery_status: 'recovered',
        },
      ];

      generateComparisonReport(weeks);
      let writtenContent = vi.mocked(writeFileSync).mock.calls[0][1] as string;
      expect(writtenContent).toContain('Well-rested');

      vi.clearAllMocks();

      // Test overreaching TSB (< -35)
      weeks = [
        {
          week_start: '2025-01-13',
          week_end: '2025-01-19',
          ctl: 60,
          atl: 100,
          tsb: -40,
          total_tss: 800,
          total_hours: 18,
          activities_count: 10,
          avg_hrv: 40,
          avg_sleep_hours: 6.5,
          avg_resting_hr: 65,
          rest_days: 0,
          recovery_status: 'fatigued',
        },
      ];

      generateComparisonReport(weeks);
      writtenContent = vi.mocked(writeFileSync).mock.calls[0][1] as string;
      expect(writtenContent).toContain('Overreaching');
    });
  });
});

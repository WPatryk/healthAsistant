/**
 * Tests for src/intervals/analyze-week.ts
 *
 * Tests weekly analysis including trend calculation, comparison data extraction,
 * and multi-week comparison functionality.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type {
  WeeklyAnalysis,
  WellnessSummary,
  TrainingSummary,
} from '../../../src/types/intervals-types.js';
import type { RecoveryAnalysis } from '../../../src/types/ai-insights-types.js';
import type { AnalyzeOptions } from '../../../src/intervals/analyze-week.js';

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
type RunComparisonFn = (numWeeks: number, endMonday: Date, dataDir: string) => void;
type AnalyzeWeekFn = (cliOptions?: AnalyzeOptions) => Promise<WeeklyAnalysis | void>;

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
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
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
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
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
let runComparison: RunComparisonFn;
let analyzeWeek: AnalyzeWeekFn;

beforeEach(async () => {
  // Clear all mocks
  vi.clearAllMocks();

  // Import the module
  const module = (await import('../../../src/intervals/analyze-week.js')) as {
    extractComparisonData: ExtractComparisonDataFn;
    getTrendIndicator: GetTrendIndicatorFn;
    loadWeeklyAnalysis: LoadWeeklyAnalysisFn;
    generateComparisonReport: GenerateComparisonReportFn;
    runComparison: RunComparisonFn;
    analyzeWeek: AnalyzeWeekFn;
  };

  extractComparisonData = module.extractComparisonData;
  getTrendIndicator = module.getTrendIndicator;
  loadWeeklyAnalysis = module.loadWeeklyAnalysis;
  generateComparisonReport = module.generateComparisonReport;
  runComparison = module.runComparison;
  analyzeWeek = module.analyzeWeek;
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
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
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
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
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

  describe('runComparison', () => {
    let consoleLogSpy: ReturnType<typeof vi.spyOn>;
    let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
    let processExitSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      // Spy on console methods
      consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      // Mock process.exit to prevent test from exiting
      processExitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {
        throw new Error('process.exit called');
      }) as unknown as (code?: number) => never);

      // Mock file system
      vi.mocked(mkdirSync).mockReturnValue(undefined);
      vi.mocked(writeFileSync).mockReturnValue(undefined);
    });

    afterEach(() => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      consoleLogSpy.mockRestore();
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      consoleErrorSpy.mockRestore();
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      processExitSpy.mockRestore();
    });

    it('successfully loads and compares multiple weeks', () => {
      const endMonday = new Date('2025-01-13');
      const dataDir = 'data/training/analysis';

      // Mock two weeks of data
      const week1 = createMockWeeklyAnalysis({
        week_start_date: '2025-01-13',
        week_end_date: '2025-01-19',
        training_summary: createMockTrainingSummary({ ctl: 50, atl: 45, tsb: 5 }),
      });
      const week2 = createMockWeeklyAnalysis({
        week_start_date: '2025-01-06',
        week_end_date: '2025-01-12',
        training_summary: createMockTrainingSummary({ ctl: 45, atl: 40, tsb: 5 }),
      });

      vi.mocked(existsSync)
        .mockReturnValueOnce(true) // Week 2025-01-13
        .mockReturnValueOnce(true); // Week 2025-01-06

      vi.mocked(readFileSync)
        .mockReturnValueOnce(JSON.stringify(week1))
        .mockReturnValueOnce(JSON.stringify(week2));

      runComparison(2, endMonday, dataDir);

      expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('2-Week Comparison'));
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('✓ Loaded week: 2025-01-13')
      );
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('✓ Loaded week: 2025-01-06')
      );
      expect(writeFileSync).toHaveBeenCalled();
    });

    it('handles missing weeks but continues if >= 2 weeks found', () => {
      const endMonday = new Date('2025-01-13');
      const dataDir = 'data/training/analysis';

      const week1 = createMockWeeklyAnalysis({ week_start_date: '2025-01-13' });
      const week2 = createMockWeeklyAnalysis({ week_start_date: '2025-01-06' });

      // Mock: week1 exists, week2 doesn't exist, week3 exists
      vi.mocked(existsSync)
        .mockReturnValueOnce(true) // Week 2025-01-13
        .mockReturnValueOnce(false) // Week 2025-01-06 missing
        .mockReturnValueOnce(true); // Week 2024-12-30

      vi.mocked(readFileSync)
        .mockReturnValueOnce(JSON.stringify(week1))
        .mockReturnValueOnce(JSON.stringify(week2));

      runComparison(3, endMonday, dataDir);

      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('⚠️  Missing week: 2025-01-06')
      );
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Missing weeks: 2025-01-06')
      );
      expect(writeFileSync).toHaveBeenCalled();
    });

    it('exits when no weekly analysis files found', () => {
      const endMonday = new Date('2025-01-13');
      const dataDir = 'data/training/analysis';

      vi.mocked(existsSync).mockReturnValue(false);

      expect(() => {
        runComparison(2, endMonday, dataDir);
      }).toThrow('process.exit called');

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('No weekly analysis files found')
      );
      expect(processExitSpy).toHaveBeenCalledWith(1);
    });

    it('exits when fewer than 2 weeks found', () => {
      const endMonday = new Date('2025-01-13');
      const dataDir = 'data/training/analysis';

      const week1 = createMockWeeklyAnalysis();

      vi.mocked(existsSync)
        .mockReturnValueOnce(true) // Week 1 exists
        .mockReturnValueOnce(false); // Week 2 doesn't exist

      vi.mocked(readFileSync).mockReturnValueOnce(JSON.stringify(week1));

      expect(() => {
        runComparison(2, endMonday, dataDir);
      }).toThrow('process.exit called');

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Need at least 2 weeks for comparison')
      );
      expect(processExitSpy).toHaveBeenCalledWith(1);
    });

    it('calculates correct Monday for each week in the range', () => {
      const endMonday = new Date('2025-01-13'); // Monday
      const dataDir = 'data/training/analysis';

      const week1 = createMockWeeklyAnalysis({ week_start_date: '2025-01-13' });
      const week2 = createMockWeeklyAnalysis({ week_start_date: '2025-01-06' });
      const week3 = createMockWeeklyAnalysis({ week_start_date: '2024-12-30' });

      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync)
        .mockReturnValueOnce(JSON.stringify(week1))
        .mockReturnValueOnce(JSON.stringify(week2))
        .mockReturnValueOnce(JSON.stringify(week3));

      runComparison(3, endMonday, dataDir);

      // Should load weeks in reverse chronological order
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('✓ Loaded week: 2025-01-13')
      );
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('✓ Loaded week: 2025-01-06')
      );
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('✓ Loaded week: 2024-12-30')
      );
    });

    it('generates comparison report with correct filename', () => {
      const endMonday = new Date('2025-01-13');
      const dataDir = 'data/training/analysis';

      const week1 = createMockWeeklyAnalysis({ week_start_date: '2025-01-13' });
      const week2 = createMockWeeklyAnalysis({ week_start_date: '2025-01-06' });

      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync)
        .mockReturnValueOnce(JSON.stringify(week1))
        .mockReturnValueOnce(JSON.stringify(week2));

      runComparison(2, endMonday, dataDir);

      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('2025-01-13_comparison-2w.md')
      );
    });
  });
  describe('analyzeWeek orchestration (Ticket 04)', () => {
    let consoleLogSpy: ReturnType<typeof vi.spyOn>;
    let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
    let processExitSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      processExitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {
        throw new Error('process.exit called');
      }) as unknown as (code?: number) => never);
      vi.mocked(mkdirSync).mockReturnValue(undefined);
      vi.mocked(writeFileSync).mockReturnValue(undefined);
    });

    afterEach(() => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      consoleLogSpy.mockRestore();
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      consoleErrorSpy.mockRestore();
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      processExitSpy.mockRestore();
    });

    const mockWellnessPayload = {
      wellness: [
        {
          id: 'w1',
          date: '2025-02-17',
          athlete_id: 'ath-1',
          hrv: 55,
          hrv_sdnn: 55,
          resting_hr: 58,
          sleep_hours: 7.5,
          sleep_quality: 8,
          sleep_score: 80,
          fatigue: 3,
          soreness: 2,
          stress: 2,
          mood: 8,
        },
        {
          id: 'w2',
          date: '2025-02-18',
          athlete_id: 'ath-1',
          hrv: 56,
          hrv_sdnn: 56,
          resting_hr: 57,
          sleep_hours: 8.0,
          sleep_quality: 8,
          sleep_score: 85,
          fatigue: 3,
          soreness: 2,
          stress: 2,
          mood: 8,
        },
        {
          id: 'w3',
          date: '2025-02-19',
          athlete_id: 'ath-1',
          hrv: 54,
          hrv_sdnn: 54,
          resting_hr: 59,
          sleep_hours: 7.0,
          sleep_quality: 7,
          sleep_score: 75,
          fatigue: 4,
          soreness: 3,
          stress: 3,
          mood: 7,
        },
        {
          id: 'w4',
          date: '2025-02-20',
          athlete_id: 'ath-1',
          hrv: 52,
          hrv_sdnn: 52,
          resting_hr: 60,
          sleep_hours: 7.5,
          sleep_quality: 8,
          sleep_score: 78,
          fatigue: 4,
          soreness: 3,
          stress: 3,
          mood: 7,
        },
        {
          id: 'w5',
          date: '2025-02-21',
          athlete_id: 'ath-1',
          hrv: 55,
          hrv_sdnn: 55,
          resting_hr: 58,
          sleep_hours: 8.0,
          sleep_quality: 8,
          sleep_score: 82,
          fatigue: 3,
          soreness: 2,
          stress: 2,
          mood: 8,
        },
        {
          id: 'w6',
          date: '2025-02-22',
          athlete_id: 'ath-1',
          hrv: 57,
          hrv_sdnn: 57,
          resting_hr: 56,
          sleep_hours: 8.5,
          sleep_quality: 9,
          sleep_score: 88,
          fatigue: 2,
          soreness: 2,
          stress: 2,
          mood: 9,
        },
        {
          id: 'w7',
          date: '2025-02-23',
          athlete_id: 'ath-1',
          hrv: 58,
          hrv_sdnn: 58,
          resting_hr: 55,
          sleep_hours: 8.0,
          sleep_quality: 8,
          sleep_score: 85,
          fatigue: 2,
          soreness: 2,
          stress: 2,
          mood: 9,
        },
      ],
    };

    const mockTargetActivitiesPayload = {
      activities: [
        {
          id: 't1',
          athlete_id: 'ath-1',
          start_date_local: '2025-02-18T10:00:00',
          type: 'Run',
          icu_training_load: 60,
          moving_time: 3600,
          distance: 10000,
        },
        {
          id: 't2',
          athlete_id: 'ath-1',
          start_date_local: '2025-02-20T10:00:00',
          type: 'Ride',
          icu_training_load: 90,
          moving_time: 7200,
          distance: 40000,
        },
        {
          id: 't3',
          athlete_id: 'ath-1',
          start_date_local: '2025-02-22T10:00:00',
          type: 'Swim',
          icu_training_load: 50,
          moving_time: 3600,
          distance: 2000,
        },
      ],
    };

    const mockPriorActivitiesPayload = {
      activities: [
        {
          id: 'p1',
          athlete_id: 'ath-1',
          start_date_local: '2025-02-11T10:00:00',
          type: 'Run',
          icu_training_load: 50,
          moving_time: 3600,
          distance: 8000,
        },
        {
          id: 'p2',
          athlete_id: 'ath-1',
          start_date_local: '2025-02-13T10:00:00',
          type: 'Ride',
          icu_training_load: 50,
          moving_time: 5400,
          distance: 30000,
        },
      ],
    };

    const mockHistoricalActivitiesPayload = (prefix: string, date: string) => ({
      activities: [
        {
          id: `${prefix}1`,
          athlete_id: 'ath-1',
          start_date_local: `${date}T10:00:00`,
          type: 'Run',
          icu_training_load: 70,
          moving_time: 3600,
          distance: 10000,
        },
      ],
    });

    it('loads historical activities for fitness calculation, limits weekly totals to target week, and derives previous-week load', async () => {
      const mockFiles: Record<string, string> = {
        '2025-02-17_wellness.json': JSON.stringify(mockWellnessPayload),
        '2025-02-17_activities.json': JSON.stringify(mockTargetActivitiesPayload),
        '2025-02-10_activities.json': JSON.stringify(mockPriorActivitiesPayload),
        '2025-02-03_activities.json': JSON.stringify(
          mockHistoricalActivitiesPayload('h1_', '2025-02-05')
        ),
        '2025-01-27_activities.json': JSON.stringify(
          mockHistoricalActivitiesPayload('h2_', '2025-01-29')
        ),
        '2025-01-20_activities.json': JSON.stringify(
          mockHistoricalActivitiesPayload('h3_', '2025-01-22')
        ),
        '2025-01-13_activities.json': JSON.stringify(
          mockHistoricalActivitiesPayload('h4_', '2025-01-15')
        ),
        '2025-01-06_activities.json': JSON.stringify(
          mockHistoricalActivitiesPayload('h5_', '2025-01-08')
        ),
      };

      vi.mocked(existsSync).mockImplementation((filePath) => {
        const normalized = String(filePath).replace(/\\/g, '/');
        return Object.keys(mockFiles).some((k) => normalized.endsWith(k));
      });

      vi.mocked(readFileSync).mockImplementation((filePath) => {
        const normalized = String(filePath).replace(/\\/g, '/');
        for (const [key, val] of Object.entries(mockFiles)) {
          if (normalized.endsWith(key)) return val;
        }
        throw new Error(`File not found: ${normalized}`);
      });

      await analyzeWeek({ date: '2025-02-17', output: 'data/training/analysis' });

      const analysisSaveCall = vi
        .mocked(writeFileSync)
        .mock.calls.find((call) =>
          String(call[0]).replace(/\\/g, '/').endsWith('2025-02-17_weekly-analysis.json')
        );
      expect(analysisSaveCall).toBeDefined();

      const analysis = JSON.parse(analysisSaveCall![1] as string) as WeeklyAnalysis;

      // 1. Weekly totals strictly limited to target week (3 activities, 200 TSS, 4h, 52km)
      expect(analysis.training_summary.activities_count).toBe(3);
      expect(analysis.training_summary.total_load_tss).toBe(200);
      expect(analysis.training_summary.total_hours).toBe(4);
      expect(analysis.training_summary.total_distance_km).toBe(52);
      expect(analysis.activities).toHaveLength(3);

      // 2. Previous-week load derived from prior week activities (100 TSS, not 0)
      expect(analysis.training_summary.previous_week_load).toBe(100);
      // Load change: ((200 - 100) / 100) * 100 = +100%
      expect(analysis.training_summary.load_change_from_previous_week).toBe(100);

      // 3. Fitness calculation (CTL) receives full multi-week history
      // With 6 weeks of history, CTL reaches 14.8 (if history is dropped, CTL is only ~8.1)
      expect(analysis.training_summary.ctl).toBe(14.8);
    });

    it('distinguishes a confirmed zero-load prior week from missing history', async () => {
      const mockFiles: Record<string, string> = {
        '2025-02-17_wellness.json': JSON.stringify(mockWellnessPayload),
        '2025-02-17_activities.json': JSON.stringify(mockTargetActivitiesPayload),
        '2025-02-10_activities.json': JSON.stringify({ activities: [] }), // Confirmed zero-load week
      };

      vi.mocked(existsSync).mockImplementation((filePath) => {
        const normalized = String(filePath).replace(/\\/g, '/');
        return Object.keys(mockFiles).some((k) => normalized.endsWith(k));
      });

      vi.mocked(readFileSync).mockImplementation((filePath) => {
        const normalized = String(filePath).replace(/\\/g, '/');
        for (const [key, val] of Object.entries(mockFiles)) {
          if (normalized.endsWith(key)) return val;
        }
        throw new Error(`File not found: ${normalized}`);
      });

      await analyzeWeek({ date: '2025-02-17', output: 'data/training/analysis' });

      const analysisSaveCall = vi
        .mocked(writeFileSync)
        .mock.calls.find((call) =>
          String(call[0]).replace(/\\/g, '/').endsWith('2025-02-17_weekly-analysis.json')
        );
      expect(analysisSaveCall).toBeDefined();
      const analysis = JSON.parse(analysisSaveCall![1] as string) as WeeklyAnalysis;

      expect(analysis.training_summary.previous_week_load).toBe(0);
      expect(analysis.training_summary.load_change_from_previous_week).toBe(0);
    });

    it('distinguishes missing prior week history by setting previous_week_load to null', async () => {
      const mockFiles: Record<string, string> = {
        '2025-02-17_wellness.json': JSON.stringify(mockWellnessPayload),
        '2025-02-17_activities.json': JSON.stringify(mockTargetActivitiesPayload),
        // 2025-02-10_activities.json intentionally omitted (missing history)
      };

      vi.mocked(existsSync).mockImplementation((filePath) => {
        const normalized = String(filePath).replace(/\\/g, '/');
        return Object.keys(mockFiles).some((k) => normalized.endsWith(k));
      });

      vi.mocked(readFileSync).mockImplementation((filePath) => {
        const normalized = String(filePath).replace(/\\/g, '/');
        for (const [key, val] of Object.entries(mockFiles)) {
          if (normalized.endsWith(key)) return val;
        }
        throw new Error(`File not found: ${normalized}`);
      });

      await analyzeWeek({ date: '2025-02-17', output: 'data/training/analysis' });

      const analysisSaveCall = vi
        .mocked(writeFileSync)
        .mock.calls.find((call) =>
          String(call[0]).replace(/\\/g, '/').endsWith('2025-02-17_weekly-analysis.json')
        );
      expect(analysisSaveCall).toBeDefined();
      const analysis = JSON.parse(analysisSaveCall![1] as string) as WeeklyAnalysis;

      expect(analysis.training_summary.previous_week_load).toBeNull();
      expect(analysis.training_summary.load_change_from_previous_week).toBeNull();
    });
  });
});

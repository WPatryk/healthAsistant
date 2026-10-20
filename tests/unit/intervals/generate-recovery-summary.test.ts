import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { generateRecoverySummary } from '../../../src/intervals/generate-recovery-summary.js';
import type {
  RecoveryAnalysis,
  WellnessSummary,
  TrainingSummary,
} from '../../../src/types/intervals-types.js';
import * as fs from 'fs';

// Mock filesystem
vi.mock('fs', () => ({
  writeFileSync: vi.fn(),
  mkdirSync: vi.fn(),
}));

vi.mock('path', async () => {
  const actual = await vi.importActual<typeof import('path')>('path');
  return {
    ...actual,
    join: vi.fn((...args: string[]) => args.join('/')),
  };
});

function getWrittenMarkdown(callIndex: number): string {
  const content = vi.mocked(fs.writeFileSync).mock.calls[callIndex]?.[1];
  if (typeof content !== 'string') {
    throw new Error(`Expected Markdown text in write call ${callIndex}`);
  }
  return content;
}

describe('generate-recovery-summary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock Date to have consistent timestamps in tests
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2025-01-13T10:30:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const createMockRecoveryAnalysis = (
    overallStatus: RecoveryAnalysis['overall_status'] = 'well_recovered'
  ): RecoveryAnalysis => ({
    overall_status: overallStatus,
    hrv_status: 'good',
    sleep_status: 'good',
    readiness_status: 'high',
    red_flags: [],
    recommendations: ['Continue with planned training progression'],
    insights: {
      hrv_insight: 'HRV is trending upward, indicating good recovery',
      sleep_insight: 'Sleep quality is consistent and adequate',
      load_insight: 'Training load is well-balanced',
      subjective_insight: 'Subjective wellness markers are positive',
    },
    hrv_vs_load_correlation: 0.65,
    sleep_vs_performance_correlation: 0.42,
  });

  const createMockWellnessSummary = (): WellnessSummary => ({
    days_with_data: 7,
    missing_days: [],
    avg_hrv_rmssd: 65.5,
    hrv_trend: 'increasing',
    avg_sleep_hours: 7.8,
    avg_resting_hr: 52,
    resting_hr_trend: 'stable',
    avg_readiness: 8.5,
    avg_soreness: 3.2,
    avg_fatigue: 2.8,
    avg_mood: 4.1,
    avg_motivation: 4.3,
  });

  const createMockTrainingSummary = (): TrainingSummary => ({
    total_load_tss: 450,
    total_hours: 8.5,
    total_hours_formatted: '8h 30m',
    activities_count: 6,
    by_discipline: {
      Run: { count: 3, hours: 4, load_tss: 200 },
      Ride: { count: 2, hours: 3, load_tss: 180 },
      Swim: { count: 1, hours: 1.5, load_tss: 70 },
    },
    intensity_distribution: {
      low_intensity_hours: 6.8,
      moderate_intensity_hours: 1.275,
      high_intensity_hours: 0.425,
      low_intensity_percent: 80,
      moderate_intensity_percent: 15,
      high_intensity_percent: 5,
    },
    rest_days: 1,
    easy_days: 4,
    hard_days: 2,
  });

  describe('generateRecoverySummary', () => {
    it('generates recovery summary with well-recovered status', () => {
      const recovery = createMockRecoveryAnalysis('well_recovered');
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      const filePath = generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      expect(fs.mkdirSync).toHaveBeenCalledWith('reports/training', { recursive: true });
      expect(fs.writeFileSync).toHaveBeenCalled();
      expect(filePath).toBe('reports/training/2025-01-06_recovery-summary.md');

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('# Recovery Summary: Week of 2025-01-06');
      expect(markdownContent).toContain('🟢 Overall Recovery Status: Well Recovered');
      expect(markdownContent).toContain('Your body is well-recovered and ready for training');
    });

    it('generates recovery summary with recovering status', () => {
      const recovery = createMockRecoveryAnalysis('recovering');
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('🟡 Overall Recovery Status: Recovering');
      expect(markdownContent).toContain('You are currently recovering from recent training load');
    });

    it('generates recovery summary with fatigued status', () => {
      const recovery = createMockRecoveryAnalysis('fatigued');
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('🟠 Overall Recovery Status: Fatigued');
      expect(markdownContent).toContain('Significant fatigue is present');
    });

    it('generates recovery summary with at-risk status', () => {
      const recovery = createMockRecoveryAnalysis('at_risk');
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('🔴 Overall Recovery Status: At Risk');
      expect(markdownContent).toContain('CRITICAL');
      expect(markdownContent).toContain('Immediate rest is recommended');
    });

    it('uses custom output directory when provided', () => {
      const recovery = createMockRecoveryAnalysis();
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      const filePath = generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
        outputDir: 'custom/reports',
      });

      expect(fs.mkdirSync).toHaveBeenCalledWith('custom/reports', { recursive: true });
      expect(filePath).toBe('custom/reports/2025-01-06_recovery-summary.md');
    });

    it('includes red flags when present', () => {
      const recovery = createMockRecoveryAnalysis('fatigued');
      recovery.red_flags = [
        'HRV dropped significantly (>15%) compared to 7-day average',
        'Sleep quality below 6 hours for 3+ consecutive nights',
        'Resting HR elevated by 8+ bpm',
      ];
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('🚨 Red Flags');
      expect(markdownContent).toContain('HRV dropped significantly');
      expect(markdownContent).toContain('Sleep quality below 6 hours');
      expect(markdownContent).toContain('Resting HR elevated by 8+ bpm');
    });

    it('shows no red flags message when none present', () => {
      const recovery = createMockRecoveryAnalysis('well_recovered');
      recovery.red_flags = [];
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('✅ No Red Flags Detected');
      expect(markdownContent).toContain('Recovery markers are within normal ranges');
    });

    it('includes wellness metrics with N/A for missing values', () => {
      const recovery = createMockRecoveryAnalysis();
      const wellness: WellnessSummary = {
        days_with_data: 7,
        missing_days: [],
        avg_hrv_rmssd: undefined,
        hrv_trend: undefined,
        avg_sleep_hours: 7.8,
        avg_resting_hr: undefined,
        resting_hr_trend: undefined,
        avg_readiness: 8.5,
        avg_soreness: 3.2,
        avg_fatigue: 2.8,
        avg_mood: 4.1,
        avg_motivation: 4.3,
      };
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('Average HRV (rMSSD):** N/A ms (N/A)');
      expect(markdownContent).toContain('Average Resting HR:** N/A bpm (N/A)');
      expect(markdownContent).toContain('Average Sleep:** 7.8 hours/night');
    });

    it('formats training load with total hours formatted', () => {
      const recovery = createMockRecoveryAnalysis();
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('Weekly TSS:** 450 (8h 30m)');
    });

    it('interprets TSB values correctly', () => {
      const recovery = createMockRecoveryAnalysis();
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      // Well-rested (possible detraining)
      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 30, {
        weekStart: '2025-01-06',
      });
      let markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('Well-rested (possible detraining)');

      // Fresh and race-ready
      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 15, {
        weekStart: '2025-01-06',
      });
      markdownContent = getWrittenMarkdown(1);
      expect(markdownContent).toContain('Fresh and race-ready');

      // Productive training zone
      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 0, {
        weekStart: '2025-01-06',
      });
      markdownContent = getWrittenMarkdown(2);
      expect(markdownContent).toContain('Productive training zone');

      // Fatigued but adapting
      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, -15, {
        weekStart: '2025-01-06',
      });
      markdownContent = getWrittenMarkdown(3);
      expect(markdownContent).toContain('Fatigued but adapting');

      // Severely fatigued
      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, -35, {
        weekStart: '2025-01-06',
      });
      markdownContent = getWrittenMarkdown(4);
      expect(markdownContent).toContain('Severely fatigued (overreaching risk)');
    });

    it('includes custom recommendations when provided', () => {
      const recovery = createMockRecoveryAnalysis();
      recovery.recommendations = [
        'Take an extra rest day this week',
        'Focus on easy aerobic training',
        'Increase sleep target to 8 hours',
        'Add stretching routine after workouts',
        'Monitor HRV trends closely',
      ];
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('Take an extra rest day this week');
      expect(markdownContent).toContain('Focus on easy aerobic training');
      expect(markdownContent).toContain('Increase sleep target to 8 hours');
      expect(markdownContent).toContain('Add stretching routine after workouts');
      // Should only include top 4
      expect(markdownContent).not.toContain('Monitor HRV trends closely');
    });

    it('generates fallback recommendations for severely fatigued TSB when no recommendations provided', () => {
      const recovery = createMockRecoveryAnalysis();
      recovery.recommendations = [];
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, -35, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('Take 2-3 days of complete rest');
      expect(markdownContent).toContain('Prioritize 8+ hours of sleep');
      expect(markdownContent).toContain("Reduce next week's training volume by 30-40%");
    });

    it('generates fallback recommendations for moderately fatigued TSB when no recommendations provided', () => {
      const recovery = createMockRecoveryAnalysis();
      recovery.recommendations = [];
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, -15, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('Include at least 2 rest days this week');
      expect(markdownContent).toContain('Keep intensity low-to-moderate');
      expect(markdownContent).toContain('Monitor HRV and sleep quality daily');
    });

    it('generates fallback recommendations for fresh TSB when no recommendations provided', () => {
      const recovery = createMockRecoveryAnalysis();
      recovery.recommendations = [];
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 5, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('Continue with planned training progression');
      expect(markdownContent).toContain('Maintain current recovery practices');
      expect(markdownContent).toContain('Monitor wellness metrics for any declines');
    });

    it('includes detailed insights for all categories', () => {
      const recovery = createMockRecoveryAnalysis();
      recovery.insights = {
        hrv_insight: 'HRV showing positive trend',
        sleep_insight: 'Sleep duration consistent',
        load_insight: 'Training load well managed',
        subjective_insight: 'Mood and motivation high',
      };
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('**HRV:** HRV showing positive trend');
      expect(markdownContent).toContain('**Sleep:** Sleep duration consistent');
      expect(markdownContent).toContain('**Training Load:** Training load well managed');
      expect(markdownContent).toContain('**Subjective Wellness:** Mood and motivation high');
    });

    it('omits insights that are missing or undefined', () => {
      const recovery = createMockRecoveryAnalysis();
      recovery.insights = {
        hrv_insight: 'HRV showing positive trend',
        sleep_insight: undefined,
        load_insight: 'Training load well managed',
        subjective_insight: undefined,
      };
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('**HRV:** HRV showing positive trend');
      expect(markdownContent).toContain('**Training Load:** Training load well managed');
      expect(markdownContent).not.toContain('**Sleep:**');
      expect(markdownContent).not.toContain('**Subjective Wellness:**');
    });

    it('formats correlations with correct strength and direction', () => {
      const recovery = createMockRecoveryAnalysis();
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      // Strong positive correlation
      recovery.hrv_vs_load_correlation = 0.85;
      recovery.sleep_vs_performance_correlation = -0.72;

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('0.85 (Strong positive correlation)');
      expect(markdownContent).toContain('-0.72 (Strong negative correlation)');
    });

    it('formats moderate correlations correctly', () => {
      const recovery = createMockRecoveryAnalysis();
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      recovery.hrv_vs_load_correlation = 0.55;
      recovery.sleep_vs_performance_correlation = -0.42;

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('0.55 (Moderate positive correlation)');
      expect(markdownContent).toContain('-0.42 (Weak negative correlation)');
    });

    it('formats weak correlations correctly', () => {
      const recovery = createMockRecoveryAnalysis();
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      recovery.hrv_vs_load_correlation = 0.25;
      recovery.sleep_vs_performance_correlation = -0.15;

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('0.25 (Very weak positive correlation)');
      expect(markdownContent).toContain('-0.15 (Very weak negative correlation)');
    });

    it('omits correlations when undefined', () => {
      const recovery = createMockRecoveryAnalysis();
      recovery.hrv_vs_load_correlation = undefined;
      recovery.sleep_vs_performance_correlation = undefined;
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('## 📈 Correlations');
      expect(markdownContent).not.toContain('HRV vs Training Load:');
      expect(markdownContent).not.toContain('Sleep vs Performance:');
    });

    it('includes proper week end date calculation', () => {
      const recovery = createMockRecoveryAnalysis();
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('**Period:** 2025-01-06 to 2025-01-12');
    });

    it('includes formatted generation timestamp', () => {
      const recovery = createMockRecoveryAnalysis();
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('**Generated:**');
      expect(markdownContent).toContain('Monday, January 13, 2025');
    });

    it('includes status indicators with emojis for HRV, sleep, and readiness', () => {
      const recovery = createMockRecoveryAnalysis();
      recovery.hrv_status = 'good';
      recovery.sleep_status = 'moderate';
      recovery.readiness_status = 'low';
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('🟢 Good');
      expect(markdownContent).toContain('🟡 Moderate');
      expect(markdownContent).toContain('🔴 Low');
    });

    it('handles unknown status with default emoji', () => {
      const recovery = createMockRecoveryAnalysis();
      // Simulate an untyped legacy record to exercise the defensive display fallback.
      Object.defineProperty(recovery, 'overall_status', { value: 'unknown_status' });
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('⚪ Overall Recovery Status: Unknown Status');
    });

    it('includes next steps section with agent commands', () => {
      const recovery = createMockRecoveryAnalysis();
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('## 📅 Next Steps');
      expect(markdownContent).toContain('/training-analyst');
      expect(markdownContent).toContain('/intervals-weekly-review');
    });

    it('includes disclaimer about automated summary', () => {
      const recovery = createMockRecoveryAnalysis();
      const wellness = createMockWellnessSummary();
      const training = createMockTrainingSummary();

      generateRecoverySummary(recovery, wellness, training, 45.2, 38.5, 6.7, {
        weekStart: '2025-01-06',
      });

      const markdownContent = getWrittenMarkdown(0);
      expect(markdownContent).toContain('This is an automated recovery summary');
      expect(markdownContent).toContain('medical trainer');
    });
  });
});

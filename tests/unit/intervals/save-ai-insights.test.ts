import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  saveAIInsights,
  loadAIInsights,
  loadHistoricalInsights,
  loadMarkdownReport,
  hasAIInsights,
  generateMarkdownReport,
} from '../../../src/intervals/save-ai-insights.js';
import type { AIInsights } from '../../../src/types/ai-insights-types.js';
import * as fs from 'fs';

// Mock filesystem
vi.mock('fs', () => ({
  writeFileSync: vi.fn(),
  readFileSync: vi.fn(),
  existsSync: vi.fn(),
  mkdirSync: vi.fn(),
}));

vi.mock('path', async () => {
  const actual = await vi.importActual<typeof import('path')>('path');
  return {
    ...actual,
    join: vi.fn((...args: string[]) => args.join('/')),
  };
});

describe('save-ai-insights', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const createMockAIInsights = (): AIInsights => ({
    week_start: '2025-01-06',
    analyzed_at: '2025-01-13T10:30:00Z',
    analysis_version: '1.0.0',
    executive_summary: 'Well-recovered week with strong training load',
    wellness_assessment: {
      overall_status: 'good',
      hrv_status: 'high',
      hrv_interpretation: 'HRV trending upward',
      sleep_status: 'adequate',
      sleep_interpretation: 'Consistent 7-8 hours',
      readiness_status: 'high',
      readiness_interpretation: 'Ready for hard training',
      red_flags: [],
      key_insights: ['HRV recovery excellent', 'Sleep quality consistent'],
    },
    training_assessment: {
      load_status: 'appropriate',
      load_tss: 450,
      load_vs_typical: '+5% vs typical',
      load_interpretation: 'Load is well-balanced',
      intensity_distribution_status: 'good',
      intensity_interpretation: 'Good polarization',
      discipline_balance_status: 'balanced',
      discipline_interpretation: 'All disciplines covered',
      recovery_adequacy: 'adequate',
      recovery_interpretation: 'Recovery time sufficient',
      key_insights: ['Training load optimal', 'Good intensity distribution'],
    },
    fitness_assessment: {
      ctl: 45.2,
      ctl_status: 'moderate',
      ctl_trend: 'building',
      atl: 38.5,
      atl_status: 'moderate',
      atl_trend: 'stable',
      tsb: 6.7,
      tsb_status: 'productive',
      tsb_interpretation: 'Good training zone',
      acute_chronic_ratio: 0.85,
      fitness_trajectory: 'good',
      form_forecast: 'stable',
      key_insights: ['Fitness building steadily', 'Form in productive range'],
    },
    acl_assessment: {
      load_safe_for_phase: true,
      risk_level: 'low',
      clearance_status: 'approved',
      risk_interpretation: 'Load appropriate for phase',
      concerns: [],
      medical_consultation_needed: false,
    },
    recommendations: {
      priority: 'routine',
      immediate_actions: ['Continue with planned training', 'Monitor HRV daily'],
      next_week_plan: {
        target_tss_min: 420,
        target_tss_max: 480,
        change_from_current: 'maintain',
        focus: 'base_building',
        intensity_guidance: 'mostly_low_intensity',
        rest_days: 2,
        specific_modifications: [],
      },
      additional_guidance: ['Focus on recovery practices'],
      agent_coordination: {
        medical_trainer: undefined,
        triathlon_coach: undefined,
        strength_coach: undefined,
        nutritionist: undefined,
      },
    },
    comparisons: undefined,
    follow_up: undefined,
  });

  describe('saveAIInsights', () => {
    it('saves AI insights to both JSON and Markdown files with default directories', () => {
      const insights = createMockAIInsights();
      const markdownContent = '# Test Markdown';

      const result = saveAIInsights(insights, markdownContent);

      expect(fs.mkdirSync).toHaveBeenCalledWith('data/training/analysis', { recursive: true });
      expect(fs.mkdirSync).toHaveBeenCalledWith('reports/weekly', { recursive: true });

      expect(fs.writeFileSync).toHaveBeenCalledWith(
        'data/training/analysis/2025-01-06_ai-insights.json',
        JSON.stringify(insights, null, 2),
        'utf-8'
      );

      expect(fs.writeFileSync).toHaveBeenCalledWith(
        'reports/weekly/2025-01-06_weekly-report.md',
        markdownContent,
        'utf-8'
      );

      expect(result).toEqual({
        jsonPath: 'data/training/analysis/2025-01-06_ai-insights.json',
        markdownPath: 'reports/weekly/2025-01-06_weekly-report.md',
      });
    });

    it('saves AI insights with custom directories', () => {
      const insights = createMockAIInsights();
      const markdownContent = '# Test Markdown';

      const result = saveAIInsights(insights, markdownContent, 'custom/data', 'custom/reports');

      expect(fs.mkdirSync).toHaveBeenCalledWith('custom/data', { recursive: true });
      expect(fs.mkdirSync).toHaveBeenCalledWith('custom/reports', { recursive: true });

      expect(result).toEqual({
        jsonPath: 'custom/data/2025-01-06_ai-insights.json',
        markdownPath: 'custom/reports/2025-01-06_weekly-report.md',
      });
    });

    it('creates directories recursively when they do not exist', () => {
      const insights = createMockAIInsights();
      const markdownContent = '# Test Markdown';

      saveAIInsights(insights, markdownContent, 'deeply/nested/path', 'another/nested/path');

      expect(fs.mkdirSync).toHaveBeenCalledWith('deeply/nested/path', { recursive: true });
      expect(fs.mkdirSync).toHaveBeenCalledWith('another/nested/path', { recursive: true });
    });
  });

  describe('loadAIInsights', () => {
    it('loads AI insights from JSON file', () => {
      const insights = createMockAIInsights();
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.readFileSync).mockReturnValue(JSON.stringify(insights));

      const result = loadAIInsights('2025-01-06');

      expect(fs.existsSync).toHaveBeenCalledWith(
        'data/training/analysis/2025-01-06_ai-insights.json'
      );
      expect(fs.readFileSync).toHaveBeenCalledWith(
        'data/training/analysis/2025-01-06_ai-insights.json',
        'utf-8'
      );
      expect(result).toEqual(insights);
    });

    it('returns null when file does not exist', () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      const result = loadAIInsights('2025-01-06');

      expect(result).toBeNull();
      expect(fs.readFileSync).not.toHaveBeenCalled();
    });

    it('returns null when JSON parsing fails', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.readFileSync).mockReturnValue('invalid json{');

      const result = loadAIInsights('2025-01-06');

      expect(result).toBeNull();
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('loads AI insights from custom directory', () => {
      const insights = createMockAIInsights();
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.readFileSync).mockReturnValue(JSON.stringify(insights));

      loadAIInsights('2025-01-06', 'custom/data');

      expect(fs.existsSync).toHaveBeenCalledWith('custom/data/2025-01-06_ai-insights.json');
    });
  });

  describe('loadHistoricalInsights', () => {
    it('loads multiple weeks of AI insights', () => {
      const week1 = createMockAIInsights();
      week1.week_start = '2025-01-06';
      const week2 = createMockAIInsights();
      week2.week_start = '2024-12-30';
      const week3 = createMockAIInsights();
      week3.week_start = '2024-12-23';

      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.readFileSync)
        .mockReturnValueOnce(JSON.stringify(week1))
        .mockReturnValueOnce(JSON.stringify(week2))
        .mockReturnValueOnce(JSON.stringify(week3));

      const result = loadHistoricalInsights(['2025-01-06', '2024-12-30', '2024-12-23']);

      expect(result).toHaveLength(3);
      expect(result[0].week_start).toBe('2025-01-06');
      expect(result[1].week_start).toBe('2024-12-30');
      expect(result[2].week_start).toBe('2024-12-23');
    });

    it('skips weeks that do not have insights files', () => {
      const week1 = createMockAIInsights();
      week1.week_start = '2025-01-06';

      vi.mocked(fs.existsSync)
        .mockReturnValueOnce(true)
        .mockReturnValueOnce(false)
        .mockReturnValueOnce(true);
      vi.mocked(fs.readFileSync)
        .mockReturnValueOnce(JSON.stringify(week1))
        .mockReturnValueOnce(JSON.stringify(week1));

      const result = loadHistoricalInsights(['2025-01-06', '2024-12-30', '2024-12-23']);

      expect(result).toHaveLength(2);
    });

    it('returns empty array when no insights are found', () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      const result = loadHistoricalInsights(['2025-01-06', '2024-12-30']);

      expect(result).toEqual([]);
    });

    it('loads from custom directory', () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      loadHistoricalInsights(['2025-01-06'], 'custom/data');

      expect(fs.existsSync).toHaveBeenCalledWith('custom/data/2025-01-06_ai-insights.json');
    });
  });

  describe('loadMarkdownReport', () => {
    it('loads markdown report from file', () => {
      const markdownContent = '# Weekly Report\nTest content';
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.readFileSync).mockReturnValue(markdownContent);

      const result = loadMarkdownReport('2025-01-06');

      expect(fs.existsSync).toHaveBeenCalledWith('reports/weekly/2025-01-06_weekly-report.md');
      expect(fs.readFileSync).toHaveBeenCalledWith(
        'reports/weekly/2025-01-06_weekly-report.md',
        'utf-8'
      );
      expect(result).toBe(markdownContent);
    });

    it('returns null when file does not exist', () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      const result = loadMarkdownReport('2025-01-06');

      expect(result).toBeNull();
      expect(fs.readFileSync).not.toHaveBeenCalled();
    });

    it('returns null when reading fails', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.readFileSync).mockImplementation(() => {
        throw new Error('Read error');
      });

      const result = loadMarkdownReport('2025-01-06');

      expect(result).toBeNull();
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('loads from custom directory', () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      loadMarkdownReport('2025-01-06', 'custom/reports');

      expect(fs.existsSync).toHaveBeenCalledWith('custom/reports/2025-01-06_weekly-report.md');
    });
  });

  describe('hasAIInsights', () => {
    it('returns true when insights file exists', () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);

      const result = hasAIInsights('2025-01-06');

      expect(result).toBe(true);
      expect(fs.existsSync).toHaveBeenCalledWith(
        'data/training/analysis/2025-01-06_ai-insights.json'
      );
    });

    it('returns false when insights file does not exist', () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);

      const result = hasAIInsights('2025-01-06');

      expect(result).toBe(false);
    });

    it('checks custom directory', () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);

      hasAIInsights('2025-01-06', 'custom/data');

      expect(fs.existsSync).toHaveBeenCalledWith('custom/data/2025-01-06_ai-insights.json');
    });
  });

  describe('generateMarkdownReport', () => {
    it('generates markdown report with all sections', () => {
      const insights = createMockAIInsights();

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('# Training Analysis: Week of 2025-01-06');
      expect(markdown).toContain('**Period:** 2025-01-06 to 2025-01-12');
      expect(markdown).toContain('**Version:** 1.0.0');
      expect(markdown).toContain('## 📋 Executive Summary');
      expect(markdown).toContain('Well-recovered week with strong training load');
    });

    it('includes wellness assessment section', () => {
      const insights = createMockAIInsights();

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('## 🏥 Wellness Status');
      expect(markdown).toContain('**Overall Status:** Good');
      expect(markdown).toContain('### HRV Analysis');
      expect(markdown).toContain('HRV trending upward');
      expect(markdown).toContain('### Sleep Assessment');
      expect(markdown).toContain('Consistent 7-8 hours');
    });

    it('includes red flags when present in wellness assessment', () => {
      const insights = createMockAIInsights();
      insights.wellness_assessment.red_flags = ['HRV dropped significantly', 'Sleep quality poor'];

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('### 🚨 Red Flags');
      expect(markdown).toContain('- HRV dropped significantly');
      expect(markdown).toContain('- Sleep quality poor');
    });

    it('omits red flags section when none present', () => {
      const insights = createMockAIInsights();
      insights.wellness_assessment.red_flags = [];

      const markdown = generateMarkdownReport(insights);

      expect(markdown).not.toContain('### 🚨 Red Flags');
    });

    it('includes training load assessment section', () => {
      const insights = createMockAIInsights();

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('## 📊 Training Load Assessment');
      expect(markdown).toContain('**Load Status:** Appropriate');
      expect(markdown).toContain('**Weekly TSS:** 450 (+5% vs typical)');
      expect(markdown).toContain('Load is well-balanced');
    });

    it('includes fitness and form analysis section', () => {
      const insights = createMockAIInsights();

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('## 💪 Fitness & Form Analysis');
      expect(markdown).toContain('**CTL (Fitness):** 45.2 (moderate, building)');
      expect(markdown).toContain('**ATL (Fatigue):** 38.5 (moderate, stable)');
      expect(markdown).toContain('**TSB (Form):** 6.7 (productive)');
      expect(markdown).toContain('**Acute:Chronic Ratio:** 0.85');
    });

    it('includes ACL recovery considerations section', () => {
      const insights = createMockAIInsights();

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('## ⚠️ ACL Recovery Considerations');
      expect(markdown).toContain('**Load Safety:** ✅ Safe');
      expect(markdown).toContain('**Risk Level:** 🟢 Low');
      expect(markdown).toContain('**Clearance Status:** Approved');
    });

    it('shows unsafe load status when load is not safe', () => {
      const insights = createMockAIInsights();
      insights.acl_assessment.load_safe_for_phase = false;

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('**Load Safety:** ⚠️ Unsafe');
    });

    it('includes ACL concerns when present', () => {
      const insights = createMockAIInsights();
      insights.acl_assessment.concerns = [
        'High impact activities too frequent',
        'Insufficient rest between sessions',
      ];

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('### Concerns');
      expect(markdown).toContain('- High impact activities too frequent');
      expect(markdown).toContain('- Insufficient rest between sessions');
    });

    it('omits concerns section when none present', () => {
      const insights = createMockAIInsights();
      insights.acl_assessment.concerns = [];

      const markdown = generateMarkdownReport(insights);

      expect(markdown).not.toContain('### Concerns');
    });

    it('includes medical consultation warning when needed', () => {
      const insights = createMockAIInsights();
      insights.acl_assessment.medical_consultation_needed = true;

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('### ⚠️ Medical Consultation Required');
      expect(markdown).toContain('requires review by your medical trainer');
    });

    it('omits medical consultation section when not needed', () => {
      const insights = createMockAIInsights();
      insights.acl_assessment.medical_consultation_needed = false;

      const markdown = generateMarkdownReport(insights);

      expect(markdown).not.toContain('### ⚠️ Medical Consultation Required');
    });

    it('includes recommendations section with correct priority', () => {
      const insights = createMockAIInsights();
      insights.recommendations.priority = 'urgent';

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('## 💡 Recommendations');
      expect(markdown).toContain('**Priority:** 🚨 Urgent');
    });

    it('includes immediate actions', () => {
      const insights = createMockAIInsights();

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('### Immediate Actions (Next 1-3 Days)');
      expect(markdown).toContain('1. Continue with planned training');
      expect(markdown).toContain('2. Monitor HRV daily');
    });

    it('includes next week guidance', () => {
      const insights = createMockAIInsights();

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('### Next Week Guidance');
      expect(markdown).toContain('**Target TSS:** 420-480 (maintain)');
      expect(markdown).toContain('**Focus:** Base Building');
      expect(markdown).toContain('**Intensity:** Mostly Low Intensity');
      expect(markdown).toContain('**Rest Days:** 2');
    });

    it('includes specific modifications when present', () => {
      const insights = createMockAIInsights();
      insights.recommendations.next_week_plan.specific_modifications = [
        'Add one long run',
        'Reduce bike intensity',
      ];

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('#### Specific Modifications');
      expect(markdown).toContain('- Add one long run');
      expect(markdown).toContain('- Reduce bike intensity');
    });

    it('omits specific modifications when none present', () => {
      const insights = createMockAIInsights();
      insights.recommendations.next_week_plan.specific_modifications = [];

      const markdown = generateMarkdownReport(insights);

      expect(markdown).not.toContain('#### Specific Modifications');
    });

    it('includes additional guidance when present', () => {
      const insights = createMockAIInsights();
      insights.recommendations.additional_guidance = [
        'Focus on recovery practices',
        'Monitor sleep quality',
      ];

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('### Additional Guidance');
      expect(markdown).toContain('- Focus on recovery practices');
      expect(markdown).toContain('- Monitor sleep quality');
    });

    it('omits additional guidance section when empty', () => {
      const insights = createMockAIInsights();
      insights.recommendations.additional_guidance = [];

      const markdown = generateMarkdownReport(insights);

      expect(markdown).not.toContain('### Additional Guidance');
    });

    it('includes agent coordination section', () => {
      const insights = createMockAIInsights();
      insights.recommendations.agent_coordination = {
        medical_trainer: 'Review ACL progress',
        triathlon_coach: 'Discuss race strategy',
        strength_coach: undefined,
        nutritionist: undefined,
      };

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('### Agent Coordination Required');
      expect(markdown).toContain('**Medical Trainer:** Review ACL progress');
      expect(markdown).toContain('**Triathlon Coach:** Discuss race strategy');
    });

    it('shows no coordination needed when all agents undefined', () => {
      const insights = createMockAIInsights();

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('- None required at this time');
    });

    it('includes comparisons section when present', () => {
      const insights = createMockAIInsights();
      insights.comparisons = {
        vs_previous_week: {
          previous_week_date: '2024-12-30',
          tss_change_percent: 10,
          tss_change_absolute: 45,
          hrv_change_percent: 5,
          hrv_change_absolute: 3,
          tsb_change: 2,
          sleep_change_hours: 0.5,
          trend_interpretation: 'Positive progression',
        },
        vs_4_week_average: {
          weeks_compared: 4,
          avg_tss: 420,
          tss_deviation_percent: 7,
          avg_hrv: 62,
          hrv_deviation_percent: 5,
          avg_tsb: 5.5,
          trend: 'improving',
          key_observations: ['Consistent load progression', 'HRV stable'],
        },
        patterns_detected: ['Weekly load cycling pattern observed'],
        recommendation_adherence: {
          previous_recommendation_date: '2024-12-30',
          recommended_tss: '440',
          actual_tss: 450,
          recommended_rest_days: 2,
          actual_rest_days: 2,
          adherence_status: 'followed',
          impact_on_current_status: 'Positive impact on recovery',
        },
      };

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('## 📈 Historical Comparison');
      expect(markdown).toContain('### vs Previous Week (2024-12-30)');
      expect(markdown).toContain('+10% (+45 TSS)');
      expect(markdown).toContain('### vs 4-Week Average');
      expect(markdown).toContain('### Patterns Detected');
      expect(markdown).toContain('### Recommendation Adherence');
    });

    it('omits comparisons section when not present', () => {
      const insights = createMockAIInsights();
      insights.comparisons = undefined;

      const markdown = generateMarkdownReport(insights);

      expect(markdown).not.toContain('## 📈 Historical Comparison');
    });

    it('includes follow-up plan when present', () => {
      const insights = createMockAIInsights();
      insights.follow_up = {
        check_in_date: '2025-01-20',
        success_criteria: ['HRV maintains above baseline', 'No new red flags'],
        metrics_to_monitor: ['HRV', 'Sleep quality', 'Training load'],
        escalation_triggers: ['HRV drops >20%', '3+ consecutive poor sleep nights'],
      };

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('## 📅 Follow-Up Plan');
      expect(markdown).toContain('**Next Check-In:** 2025-01-20');
      expect(markdown).toContain('### Success Criteria');
      expect(markdown).toContain('- HRV maintains above baseline');
      expect(markdown).toContain('### Metrics to Monitor');
      expect(markdown).toContain('- HRV');
      expect(markdown).toContain('### Escalation Triggers');
      expect(markdown).toContain('- HRV drops >20%');
    });

    it('omits follow-up plan when not present', () => {
      const insights = createMockAIInsights();
      insights.follow_up = undefined;

      const markdown = generateMarkdownReport(insights);

      expect(markdown).not.toContain('## 📅 Follow-Up Plan');
    });

    it('formats risk levels with appropriate emojis', () => {
      const testCases = [
        { level: 'low', expected: '🟢 Low' },
        { level: 'moderate', expected: '🟡 Moderate' },
        { level: 'high', expected: '🟠 High' },
        { level: 'critical', expected: '🔴 Critical' },
      ] satisfies { level: AIInsights['acl_assessment']['risk_level']; expected: string }[];

      testCases.forEach(({ level, expected }) => {
        const insights = createMockAIInsights();
        insights.acl_assessment.risk_level = level;

        const markdown = generateMarkdownReport(insights);

        expect(markdown).toContain(`**Risk Level:** ${expected}`);
      });
    });

    it('formats priority levels with appropriate emojis', () => {
      const testCases = [
        { priority: 'routine', expected: '📝 Routine' },
        { priority: 'important', expected: '⚠️ Important' },
        { priority: 'urgent', expected: '🚨 Urgent' },
        { priority: 'critical', expected: '🔴 Critical' },
      ] satisfies { priority: AIInsights['recommendations']['priority']; expected: string }[];

      testCases.forEach(({ priority, expected }) => {
        const insights = createMockAIInsights();
        insights.recommendations.priority = priority;

        const markdown = generateMarkdownReport(insights);

        expect(markdown).toContain(`**Priority:** ${expected}`);
      });
    });

    it('includes analysis complete footer', () => {
      const insights = createMockAIInsights();

      const markdown = generateMarkdownReport(insights);

      expect(markdown).toContain('**Analysis Complete.**');
      expect(markdown).toContain('Review this report regularly');
    });
  });
});

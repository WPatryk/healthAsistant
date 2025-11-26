import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { generatePlanComparisonSummary } from '../../../src/intervals/generate-plan-comparison-summary.js';
import type { PlanComparison } from '../../../src/types/plan-comparison-types.js';
import { existsSync, readFileSync, rmSync, mkdirSync } from 'fs';
import { join, normalize } from 'path';

describe('generate-plan-comparison-summary', () => {
  const testOutputDir = 'test-output/plan-summaries';
  const weekStart = '2025-11-17';

  beforeEach(() => {
    // Clean and create test directory
    if (existsSync(testOutputDir)) {
      rmSync(testOutputDir, { recursive: true });
    }
    mkdirSync(testOutputDir, { recursive: true });
  });

  afterEach(() => {
    // Clean up test directory
    if (existsSync(testOutputDir)) {
      rmSync(testOutputDir, { recursive: true });
    }
  });

  const createMockPlanComparison = (overrides?: Partial<PlanComparison>): PlanComparison => ({
    week_start: '2025-11-17',
    week_end: '2025-11-23',
    adherence_summary: {
      total_planned: 5,
      total_completed: 4,
      matched: 4,
      missed: 1,
      unplanned: 0,
      adherence_rate: 80.0,
      load_adherence_rate: 95.0,
    },
    matched_workouts: [
      {
        planned: {
          id: 'p1',
          athlete_id: 'test',
          start_date_local: '2025-11-17T09:00:00',
          category: 'RIDE',
          name: 'Interval Training',
          load: 100,
        },
        actual: {
          id: 'a1',
          athlete_id: 'test',
          start_date_local: '2025-11-17T09:00:00',
          type: 'Ride',
          name: 'Morning Ride',
          icu_training_load: 98,
        },
        date: '2025-11-17',
        match_quality: 'exact',
        deviations: [],
      },
    ],
    missed_workouts: [
      {
        planned: {
          id: 'p2',
          athlete_id: 'test',
          start_date_local: '2025-11-18T09:00:00',
          category: 'RUN',
          name: 'Easy Run',
          load: 50,
        },
        date: '2025-11-18',
        impact: 'medium',
      },
    ],
    unplanned_workouts: [],
    load_comparison: {
      planned_total_load: 400,
      actual_total_load: 380,
      load_difference: -20,
      load_difference_percent: -5.0,
      by_discipline: [
        {
          discipline: 'Ride',
          planned_load: 300,
          actual_load: 280,
          difference: -20,
          difference_percent: -6.7,
        },
      ],
      by_day: [
        {
          date: '2025-11-17',
          day_name: 'Monday',
          planned_load: 100,
          actual_load: 98,
          difference: -2,
          adherence_status: 'matched',
        },
        {
          date: '2025-11-18',
          day_name: 'Tuesday',
          planned_load: 50,
          actual_load: 0,
          difference: -50,
          adherence_status: 'under',
        },
        {
          date: '2025-11-19',
          day_name: 'Wednesday',
          planned_load: 0,
          actual_load: 0,
          difference: 0,
          adherence_status: 'rest_day',
        },
        {
          date: '2025-11-20',
          day_name: 'Thursday',
          planned_load: 100,
          actual_load: 120,
          difference: 20,
          adherence_status: 'over',
        },
        {
          date: '2025-11-21',
          day_name: 'Friday',
          planned_load: 80,
          actual_load: 82,
          difference: 2,
          adherence_status: 'matched',
        },
        {
          date: '2025-11-22',
          day_name: 'Saturday',
          planned_load: 70,
          actual_load: 80,
          difference: 10,
          adherence_status: 'matched',
        },
        {
          date: '2025-11-23',
          day_name: 'Sunday',
          planned_load: 0,
          actual_load: 0,
          difference: 0,
          adherence_status: 'rest_day',
        },
      ],
    },
    insights: [
      'Good plan adherence at 80.0%. Consider addressing missed workouts.',
      'Training load closely matched the plan.',
    ],
    ...overrides,
  });

  describe('generatePlanComparisonSummary', () => {
    it('should generate and save markdown summary file', () => {
      const mockComparison = createMockPlanComparison();

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: testOutputDir,
      });

      expect(filePath).toBe(join(testOutputDir, `${weekStart}_plan-comparison-summary.md`));
      expect(existsSync(filePath)).toBe(true);
    });

    it('should include adherence scorecard in summary', () => {
      const mockComparison = createMockPlanComparison();

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: testOutputDir,
      });

      const content = readFileSync(filePath, 'utf-8');

      expect(content).toContain('# Plan vs Actual');
      expect(content).toContain('Adherence Scorecard');
      expect(content).toContain('**Adherence Rate:** 80%');
      expect(content).toContain('**Planned Workouts:** 5');
      expect(content).toContain('**Matched:** 4');
      expect(content).toContain('**Missed:** 1');
    });

    it('should include load adherence details', () => {
      const mockComparison = createMockPlanComparison();

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: testOutputDir,
      });

      const content = readFileSync(filePath, 'utf-8');

      expect(content).toContain('**Load Adherence:** 95%');
      expect(content).toContain('**Planned Total:** 400 TSS');
      expect(content).toContain('**Actual Total:** 380 TSS');
      expect(content).toContain('**Difference:** -20 TSS');
    });

    it('should include daily breakdown table', () => {
      const mockComparison = createMockPlanComparison();

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: testOutputDir,
      });

      const content = readFileSync(filePath, 'utf-8');

      expect(content).toContain('## 📅 Daily Breakdown');
      expect(content).toContain('| Day | Planned | Actual | Diff | Status |');
      expect(content).toContain('Monday');
      expect(content).toContain('Tuesday');
      expect(content).toContain('✓ Matched');
      expect(content).toContain('⬇️ Under');
      expect(content).toContain('💤 Rest');
    });

    it('should include discipline-specific breakdown', () => {
      const mockComparison = createMockPlanComparison();

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: testOutputDir,
      });

      const content = readFileSync(filePath, 'utf-8');

      expect(content).toContain('## 🏃 Discipline-Specific Adherence');
      expect(content).toContain('Ride');
      expect(content).toContain('**Planned:** 300 TSS');
      expect(content).toContain('**Actual:** 280 TSS');
    });

    it('should list matched workouts with quality badges', () => {
      const mockComparison = createMockPlanComparison();

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: testOutputDir,
      });

      const content = readFileSync(filePath, 'utf-8');

      expect(content).toContain('## 📊 Workout Analysis');
      expect(content).toContain('### ✓ Matched Workouts (1)');
      expect(content).toContain('🎯 exact match');
      expect(content).toContain('Interval Training');
      expect(content).toContain('Morning Ride');
    });

    it('should list missed workouts with impact indicators', () => {
      const mockComparison = createMockPlanComparison();

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: testOutputDir,
      });

      const content = readFileSync(filePath, 'utf-8');

      expect(content).toContain('### ❌ Missed Workouts (1)');
      expect(content).toContain('🟡 medium impact');
      expect(content).toContain('Easy Run');
    });

    it('should include insights from comparison', () => {
      const mockComparison = createMockPlanComparison();

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: testOutputDir,
      });

      const content = readFileSync(filePath, 'utf-8');

      expect(content).toContain('## 💡 Key Insights');
      expect(content).toContain('Good plan adherence at 80.0%');
      expect(content).toContain('Training load closely matched the plan');
    });

    it('should provide adherence assessment', () => {
      const mockComparison = createMockPlanComparison();

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: testOutputDir,
      });

      const content = readFileSync(filePath, 'utf-8');

      expect(content).toContain('## 🎯 Adherence Assessment');
      expect(content).toContain('Solid Execution');
    });

    it('should provide recommendations', () => {
      const mockComparison = createMockPlanComparison();

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: testOutputDir,
      });

      const content = readFileSync(filePath, 'utf-8');

      expect(content).toContain('## 📋 Recommendations');
    });

    it('should handle excellent adherence (>90%)', () => {
      const mockComparison = createMockPlanComparison({
        adherence_summary: {
          total_planned: 5,
          total_completed: 5,
          matched: 5,
          missed: 0,
          unplanned: 0,
          adherence_rate: 100.0,
          load_adherence_rate: 98.0,
        },
      });

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: testOutputDir,
      });

      const content = readFileSync(filePath, 'utf-8');

      expect(content).toContain('🟢');
      expect(content).toContain('Excellent');
      expect(content).toContain('Outstanding Execution');
    });

    it('should handle poor adherence (<50%)', () => {
      const mockComparison = createMockPlanComparison({
        adherence_summary: {
          total_planned: 5,
          total_completed: 2,
          matched: 2,
          missed: 3,
          unplanned: 0,
          adherence_rate: 40.0,
          load_adherence_rate: 45.0,
        },
      });

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: testOutputDir,
      });

      const content = readFileSync(filePath, 'utf-8');

      expect(content).toContain('🔴');
      expect(content).toContain('Needs Improvement');
      expect(content).toContain('Poor Execution');
      expect(content).toContain('Immediate Plan Adjustment Required');
    });

    it('should handle significant load over-execution', () => {
      const mockComparison = createMockPlanComparison({
        load_comparison: {
          ...createMockPlanComparison().load_comparison,
          planned_total_load: 400,
          actual_total_load: 600,
          load_difference: 200,
          load_difference_percent: 50.0,
        },
      });

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: testOutputDir,
      });

      const content = readFileSync(filePath, 'utf-8');

      expect(content).toContain('Critical Load Mismatch');
      expect(content).toContain('Consistently exceeding plan');
      expect(content).toContain('risks overtraining');
    });

    it('should handle unplanned workouts', () => {
      const mockComparison = createMockPlanComparison({
        unplanned_workouts: [
          {
            actual: {
              id: 'u1',
              athlete_id: 'test',
              start_date_local: '2025-11-19T10:00:00',
              type: 'Run',
              name: 'Recovery Run',
              icu_training_load: 25,
            },
            date: '2025-11-19',
            category: 'recovery',
            impact: 'positive',
          },
        ],
      });

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: testOutputDir,
      });

      const content = readFileSync(filePath, 'utf-8');

      expect(content).toContain('### ➕ Unplanned Workouts (1)');
      expect(content).toContain('♻️ recovery');
      expect(content).toContain('➕ positive');
      expect(content).toContain('Recovery Run');
    });

    it('should create output directory if it does not exist', () => {
      const nestedDir = 'test-output/nested/plan-summaries';

      // Ensure directory doesn't exist
      if (existsSync(nestedDir)) {
        rmSync(nestedDir, { recursive: true });
      }

      const mockComparison = createMockPlanComparison();

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
        outputDir: nestedDir,
      });

      expect(existsSync(filePath)).toBe(true);

      // Cleanup
      rmSync('test-output/nested', { recursive: true });
    });

    it('should use default output directory when not specified', () => {
      const mockComparison = createMockPlanComparison();

      const filePath = generatePlanComparisonSummary(mockComparison, {
        weekStart,
      });

      expect(normalize(filePath)).toContain(normalize('reports/training'));

      // Cleanup default location if file was created
      if (existsSync(filePath)) {
        rmSync(filePath);
      }
    });
  });
});

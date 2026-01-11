import { describe, it, expect } from 'vitest';
import { analyzeRecovery, getGarminSleepTier } from '../../../src/intervals/analyze-recovery.js';
import type {
  WellnessData,
  WellnessSummary,
  TrainingSummary,
} from '../../../src/types/intervals-types.js';

/**
 * Test suite for Garmin Sleep Analysis Update (IMPL-001)
 *
 * Verifies:
 * - getGarminSleepTier: Q1-Q6 tier mapping
 * - assessSleepStatus: Score-based classification with fallback
 * - checkConsecutivePoorSleep: Score-based poor sleep detection
 * - detectRedFlags: Sleep score red flag detection
 * - generateRecoveryInsights: Q-tier labels in insights
 */

// ============================================================================
// Test Fixtures
// ============================================================================

const createMockWellnessSummary = (overrides?: Partial<WellnessSummary>): WellnessSummary => ({
  days_with_data: 7,
  missing_days: [],
  avg_hrv_rmssd: 55,
  hrv_trend: 'stable',
  hrv_coefficient_variation: 8,
  avg_sleep_hours: 7.5,
  avg_sleep_quality: 7,
  avg_readiness: 7,
  avg_fatigue: 4,
  avg_soreness: 3,
  avg_mood: 7,
  avg_stress: 4,
  ...overrides,
});

const createMockTrainingSummary = (overrides?: Partial<TrainingSummary>): TrainingSummary => ({
  total_load_tss: 350,
  total_hours: 8,
  activities_count: 5,
  rest_days: 2,
  load_change_from_previous_week: 5,
  intensity_distribution: {
    low_intensity_percent: 80,
    medium_intensity_percent: 15,
    high_intensity_percent: 5,
  },
  discipline_breakdown: {},
  ...overrides,
});

const createMockWellnessData = (overrides?: Partial<WellnessData>): WellnessData => ({
  id: '2025-01-01',
  athlete_id: 'test-athlete',
  date: '2025-01-01',
  sleepSecs: 7 * 3600,
  sleepQuality: 7,
  ...overrides,
});

// ============================================================================
// getGarminSleepTier Tests
// ============================================================================

describe('getGarminSleepTier', () => {
  it('returns Excellent (Q1) for score >= 90', () => {
    expect(getGarminSleepTier(90)).toBe('Excellent (Q1)');
    expect(getGarminSleepTier(95)).toBe('Excellent (Q1)');
    expect(getGarminSleepTier(100)).toBe('Excellent (Q1)');
  });

  it('returns Good (Q2) for score 80-89', () => {
    expect(getGarminSleepTier(80)).toBe('Good (Q2)');
    expect(getGarminSleepTier(85)).toBe('Good (Q2)');
    expect(getGarminSleepTier(89)).toBe('Good (Q2)');
  });

  it('returns Fair (Q3) for score 70-79', () => {
    expect(getGarminSleepTier(70)).toBe('Fair (Q3)');
    expect(getGarminSleepTier(75)).toBe('Fair (Q3)');
    expect(getGarminSleepTier(79)).toBe('Fair (Q3)');
  });

  it('returns Fair (Q4) for score 60-69', () => {
    expect(getGarminSleepTier(60)).toBe('Fair (Q4)');
    expect(getGarminSleepTier(65)).toBe('Fair (Q4)');
    expect(getGarminSleepTier(69)).toBe('Fair (Q4)');
  });

  it('returns Poor (Q5) for score 50-59', () => {
    expect(getGarminSleepTier(50)).toBe('Poor (Q5)');
    expect(getGarminSleepTier(55)).toBe('Poor (Q5)');
    expect(getGarminSleepTier(59)).toBe('Poor (Q5)');
  });

  it('returns Very Poor (Q6) for score < 50', () => {
    expect(getGarminSleepTier(49)).toBe('Very Poor (Q6)');
    expect(getGarminSleepTier(30)).toBe('Very Poor (Q6)');
    expect(getGarminSleepTier(0)).toBe('Very Poor (Q6)');
  });

  it('handles boundary values correctly', () => {
    // Exact boundaries
    expect(getGarminSleepTier(90)).toBe('Excellent (Q1)');
    expect(getGarminSleepTier(80)).toBe('Good (Q2)');
    expect(getGarminSleepTier(70)).toBe('Fair (Q3)');
    expect(getGarminSleepTier(60)).toBe('Fair (Q4)');
    expect(getGarminSleepTier(50)).toBe('Poor (Q5)');
  });
});

// ============================================================================
// assessSleepStatus Tests (via analyzeRecovery)
// ============================================================================

describe('assessSleepStatus', () => {
  describe('score-based classification (primary)', () => {
    it('returns good for avg_sleep_score >= 80', () => {
      const wellnessSummary = createMockWellnessSummary({ avg_sleep_score: 85 });
      const trainingSummary = createMockTrainingSummary();
      const wellnessData = [createMockWellnessData()];

      const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

      expect(result.sleep_status).toBe('good');
    });

    it('returns moderate for avg_sleep_score 60-79', () => {
      const wellnessSummary = createMockWellnessSummary({ avg_sleep_score: 70 });
      const trainingSummary = createMockTrainingSummary();
      const wellnessData = [createMockWellnessData()];

      const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

      expect(result.sleep_status).toBe('moderate');
    });

    it('returns poor for avg_sleep_score < 60', () => {
      const wellnessSummary = createMockWellnessSummary({ avg_sleep_score: 45 });
      const trainingSummary = createMockTrainingSummary();
      const wellnessData = [createMockWellnessData()];

      const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

      expect(result.sleep_status).toBe('poor');
    });
  });

  describe('duration-based fallback (when score unavailable)', () => {
    it('returns good for 8+ hours and quality > 7 when score missing', () => {
      const wellnessSummary = createMockWellnessSummary({
        avg_sleep_score: undefined,
        avg_sleep_hours: 8.5,
        avg_sleep_quality: 8,
      });
      const trainingSummary = createMockTrainingSummary();
      const wellnessData = [createMockWellnessData()];

      const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

      expect(result.sleep_status).toBe('good');
    });

    it('returns poor for < 7 hours when score missing', () => {
      const wellnessSummary = createMockWellnessSummary({
        avg_sleep_score: undefined,
        avg_sleep_hours: 6,
        avg_sleep_quality: 7,
      });
      const trainingSummary = createMockTrainingSummary();
      const wellnessData = [createMockWellnessData()];

      const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

      expect(result.sleep_status).toBe('poor');
    });

    it('returns moderate for 7-8 hours with moderate quality when score missing', () => {
      const wellnessSummary = createMockWellnessSummary({
        avg_sleep_score: undefined,
        avg_sleep_hours: 7.5,
        avg_sleep_quality: 6,
      });
      const trainingSummary = createMockTrainingSummary();
      const wellnessData = [createMockWellnessData()];

      const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

      expect(result.sleep_status).toBe('moderate');
    });

    it('uses score when available even if hours are good', () => {
      // Score says poor, but hours say good - score should win
      const wellnessSummary = createMockWellnessSummary({
        avg_sleep_score: 45, // Poor
        avg_sleep_hours: 9, // Would be good by duration
        avg_sleep_quality: 9,
      });
      const trainingSummary = createMockTrainingSummary();
      const wellnessData = [createMockWellnessData()];

      const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

      expect(result.sleep_status).toBe('poor');
    });
  });
});

// ============================================================================
// detectRedFlags Tests (sleep score specific)
// ============================================================================

describe('detectRedFlags - sleep score', () => {
  it('adds red flag when avg_sleep_score < 60', () => {
    const wellnessSummary = createMockWellnessSummary({
      avg_sleep_score: 55,
      avg_sleep_hours: 8, // Good hours, but poor score
    });
    const trainingSummary = createMockTrainingSummary();
    const wellnessData = [createMockWellnessData()];

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.red_flags).toContain(
      'Poor sleep quality: Average Garmin sleep score below 60 (Q5/Q6 tier)'
    );
  });

  it('does not add score red flag when avg_sleep_score >= 60', () => {
    const wellnessSummary = createMockWellnessSummary({
      avg_sleep_score: 75,
      avg_sleep_hours: 8,
    });
    const trainingSummary = createMockTrainingSummary();
    const wellnessData = [createMockWellnessData()];

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.red_flags).not.toContain(
      'Poor sleep quality: Average Garmin sleep score below 60 (Q5/Q6 tier)'
    );
  });

  it('does not add score red flag when score is missing', () => {
    const wellnessSummary = createMockWellnessSummary({
      avg_sleep_score: undefined,
      avg_sleep_hours: 6, // This would trigger duration-based flag
    });
    const trainingSummary = createMockTrainingSummary();
    const wellnessData = [createMockWellnessData()];

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    // Should have duration-based flag, not score-based
    expect(result.red_flags).not.toContain(
      'Poor sleep quality: Average Garmin sleep score below 60 (Q5/Q6 tier)'
    );
    expect(result.red_flags).toContain('Insufficient sleep: Averaging less than 7 hours per night');
  });
});

// ============================================================================
// checkConsecutivePoorSleep Tests (via red flags)
// ============================================================================

describe('checkConsecutivePoorSleep', () => {
  it('detects consecutive poor sleep by score', () => {
    const wellnessSummary = createMockWellnessSummary({ avg_sleep_score: 70 });
    const trainingSummary = createMockTrainingSummary();

    // 3 consecutive nights with poor score
    const wellnessData: WellnessData[] = [
      createMockWellnessData({ date: '2025-01-01', sleepScore: 55, sleepSecs: 8 * 3600 }),
      createMockWellnessData({ date: '2025-01-02', sleepScore: 50, sleepSecs: 8 * 3600 }),
      createMockWellnessData({ date: '2025-01-03', sleepScore: 45, sleepSecs: 8 * 3600 }),
    ];

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.red_flags.some((flag) => flag.includes('consecutive nights of poor sleep'))).toBe(
      true
    );
  });

  it('uses duration fallback when score missing', () => {
    const wellnessSummary = createMockWellnessSummary({ avg_sleep_score: undefined });
    const trainingSummary = createMockTrainingSummary();

    // 3 consecutive nights with no score but poor duration
    const wellnessData: WellnessData[] = [
      createMockWellnessData({ date: '2025-01-01', sleepScore: undefined, sleepSecs: 5 * 3600 }),
      createMockWellnessData({ date: '2025-01-02', sleepScore: undefined, sleepSecs: 5.5 * 3600 }),
      createMockWellnessData({ date: '2025-01-03', sleepScore: undefined, sleepSecs: 6 * 3600 }),
    ];

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.red_flags.some((flag) => flag.includes('consecutive nights of poor sleep'))).toBe(
      true
    );
  });

  it('handles mixed score/no-score data', () => {
    const wellnessSummary = createMockWellnessSummary({ avg_sleep_score: 70 });
    const trainingSummary = createMockTrainingSummary();

    // Mixed: score-based poor + duration-based poor
    const wellnessData: WellnessData[] = [
      createMockWellnessData({ date: '2025-01-01', sleepScore: 55, sleepSecs: 8 * 3600 }), // Poor by score
      createMockWellnessData({ date: '2025-01-02', sleepScore: undefined, sleepSecs: 5 * 3600 }), // Poor by duration
      createMockWellnessData({ date: '2025-01-03', sleepScore: 50, sleepSecs: 8 * 3600 }), // Poor by score
    ];

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.red_flags.some((flag) => flag.includes('consecutive nights of poor sleep'))).toBe(
      true
    );
  });

  it('does not flag when score is good despite short duration', () => {
    const wellnessSummary = createMockWellnessSummary({ avg_sleep_score: 85 });
    const trainingSummary = createMockTrainingSummary();

    // Good score but short duration - should NOT count as poor
    const wellnessData: WellnessData[] = [
      createMockWellnessData({ date: '2025-01-01', sleepScore: 85, sleepSecs: 6 * 3600 }),
      createMockWellnessData({ date: '2025-01-02', sleepScore: 82, sleepSecs: 6.5 * 3600 }),
      createMockWellnessData({ date: '2025-01-03', sleepScore: 88, sleepSecs: 6 * 3600 }),
    ];

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.red_flags.some((flag) => flag.includes('consecutive nights of poor sleep'))).toBe(
      false
    );
  });
});

// ============================================================================
// generateRecoveryInsights Tests (Q-tier in sleep insight)
// ============================================================================

describe('generateRecoveryInsights - sleep insight', () => {
  it('includes Q-tier label when sleep score available', () => {
    const wellnessSummary = createMockWellnessSummary({ avg_sleep_score: 85 });
    const trainingSummary = createMockTrainingSummary();
    const wellnessData = [createMockWellnessData()];

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.insights.sleep_insight).toContain('Garmin Sleep Score: 85');
    expect(result.insights.sleep_insight).toContain('Good (Q2)');
  });

  it('includes correct tier for each Q level', () => {
    const trainingSummary = createMockTrainingSummary();
    const wellnessData = [createMockWellnessData()];

    // Q1
    let result = analyzeRecovery(
      wellnessData,
      createMockWellnessSummary({ avg_sleep_score: 95 }),
      trainingSummary,
      50,
      30,
      0
    );
    expect(result.insights.sleep_insight).toContain('Excellent (Q1)');

    // Q3
    result = analyzeRecovery(
      wellnessData,
      createMockWellnessSummary({ avg_sleep_score: 75 }),
      trainingSummary,
      50,
      30,
      0
    );
    expect(result.insights.sleep_insight).toContain('Fair (Q3)');

    // Q6
    result = analyzeRecovery(
      wellnessData,
      createMockWellnessSummary({ avg_sleep_score: 40 }),
      trainingSummary,
      50,
      30,
      0
    );
    expect(result.insights.sleep_insight).toContain('Very Poor (Q6)');
  });

  it('omits Q-tier when score is missing', () => {
    const wellnessSummary = createMockWellnessSummary({
      avg_sleep_score: undefined,
      avg_sleep_hours: 8,
    });
    const trainingSummary = createMockTrainingSummary();
    const wellnessData = [createMockWellnessData()];

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.insights.sleep_insight).not.toContain('Garmin Sleep Score');
    expect(result.insights.sleep_insight).not.toContain('(Q');
  });
});

// ============================================================================
// generateRecoveryRecommendations Tests (Q-tier specific advice)
// ============================================================================

describe('generateRecoveryRecommendations - sleep', () => {
  it('includes Q6 recommendation for very poor sleep score', () => {
    const wellnessSummary = createMockWellnessSummary({ avg_sleep_score: 40 });
    const trainingSummary = createMockTrainingSummary();
    const wellnessData = [createMockWellnessData()];

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.recommendations.some((r) => r.includes('Q6'))).toBe(true);
    expect(result.recommendations.some((r) => r.includes('sleep study'))).toBe(true);
  });

  it('includes Q5 recommendation for poor sleep score', () => {
    const wellnessSummary = createMockWellnessSummary({ avg_sleep_score: 55 });
    const trainingSummary = createMockTrainingSummary();
    const wellnessData = [createMockWellnessData()];

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.recommendations.some((r) => r.includes('Q5'))).toBe(true);
    expect(result.recommendations.some((r) => r.includes('sleep hygiene'))).toBe(true);
  });

  it('includes Q3/Q4 recommendation for moderate sleep score', () => {
    const wellnessSummary = createMockWellnessSummary({ avg_sleep_score: 70 });
    const trainingSummary = createMockTrainingSummary();
    const wellnessData = [createMockWellnessData()];

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.recommendations.some((r) => r.includes('Q3/Q4'))).toBe(true);
    expect(result.recommendations.some((r) => r.includes('consistency'))).toBe(true);
  });
});

// ============================================================================
// Lifestyle Context Detection Tests
// ============================================================================

describe('detectLifestyleContext', () => {
  it('detects and includes lifestyle context flags in insights', () => {
    const wellnessData: WellnessData[] = [
      {
        ...createMockWellnessData(),
        date: '2025-11-18',
        context_flags: {
          alcohol: true,
          social_event: false,
          work_stress: true,
          illness_symptoms: false,
          travel: false,
          caffeine_late: false,
          poor_nutrition: false,
          environmental: false,
          medication: false,
          injury_pain: false,
        },
      },
      {
        ...createMockWellnessData(),
        date: '2025-11-19',
        context_flags: {
          alcohol: false,
          social_event: true,
          work_stress: false,
          illness_symptoms: true,
          travel: false,
          caffeine_late: false,
          poor_nutrition: false,
          environmental: false,
          medication: false,
          injury_pain: false,
        },
      },
    ];

    const wellnessSummary = createMockWellnessSummary();
    const trainingSummary = createMockTrainingSummary();

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.insights.subjective_insight).toContain(
      'LIFESTYLE CONTEXT: Lifestyle factors detected'
    );
    expect(result.insights.subjective_insight).toContain('2025-11-18');
    expect(result.insights.subjective_insight).toContain('alcohol');
    expect(result.insights.subjective_insight).toContain('work stress');
    expect(result.insights.subjective_insight).toContain('2025-11-19');
    expect(result.insights.subjective_insight).toContain('social event');
    expect(result.insights.subjective_insight).toContain('illness');
  });

  it('includes context notes in lifestyle insights', () => {
    const wellnessData: WellnessData[] = [
      {
        ...createMockWellnessData(),
        date: '2025-11-18',
        context_notes: 'Had late dinner, poor sleep quality',
      },
      {
        ...createMockWellnessData(),
        date: '2025-11-19',
        context_notes: 'Stressful work presentation',
      },
    ];

    const wellnessSummary = createMockWellnessSummary();
    const trainingSummary = createMockTrainingSummary();

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.insights.subjective_insight).toContain(
      'LIFESTYLE CONTEXT: Lifestyle factors detected'
    );
    expect(result.insights.subjective_insight).toContain('2025-11-18');
    expect(result.insights.subjective_insight).toContain('Had late dinner, poor sleep quality');
    expect(result.insights.subjective_insight).toContain('2025-11-19');
    expect(result.insights.subjective_insight).toContain('Stressful work presentation');
  });

  it('returns empty string when no lifestyle context detected', () => {
    const wellnessData: WellnessData[] = [createMockWellnessData(), createMockWellnessData()];

    const wellnessSummary = createMockWellnessSummary();
    const trainingSummary = createMockTrainingSummary();

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.insights.subjective_insight).not.toContain('LIFESTYLE CONTEXT:');
  });

  it('detects all context flag types', () => {
    const wellnessData: WellnessData[] = [
      {
        ...createMockWellnessData(),
        date: '2025-11-18',
        context_flags: {
          alcohol: true,
          social_event: true,
          work_stress: true,
          illness_symptoms: true,
          travel: true,
          caffeine_late: true,
          poor_nutrition: true,
          environmental: true,
          medication: true,
          injury_pain: true,
        },
      },
    ];

    const wellnessSummary = createMockWellnessSummary();
    const trainingSummary = createMockTrainingSummary();

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.insights.subjective_insight).toContain('alcohol');
    expect(result.insights.subjective_insight).toContain('social event');
    expect(result.insights.subjective_insight).toContain('work stress');
    expect(result.insights.subjective_insight).toContain('illness');
    expect(result.insights.subjective_insight).toContain('travel');
    expect(result.insights.subjective_insight).toContain('late caffeine');
    expect(result.insights.subjective_insight).toContain('poor nutrition');
    expect(result.insights.subjective_insight).toContain('environmental stress');
    expect(result.insights.subjective_insight).toContain('medication');
    expect(result.insights.subjective_insight).toContain('injury/pain');
  });

  it('handles mixed context flags and notes', () => {
    const wellnessData: WellnessData[] = [
      {
        ...createMockWellnessData(),
        date: '2025-11-18',
        context_flags: {
          alcohol: true,
          social_event: false,
          work_stress: false,
          illness_symptoms: false,
          travel: false,
          caffeine_late: false,
          poor_nutrition: false,
          environmental: false,
          medication: false,
          injury_pain: false,
        },
        context_notes: 'Party night',
      },
    ];

    const wellnessSummary = createMockWellnessSummary();
    const trainingSummary = createMockTrainingSummary();

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.insights.subjective_insight).toContain('alcohol');
    expect(result.insights.subjective_insight).toContain('Party night');
    expect(result.insights.subjective_insight).toContain('2 day(s)'); // Both flag day and note day counted as separate entries
  });

  it('skips days with null or missing dates', () => {
    const wellnessData: WellnessData[] = [
      {
        ...createMockWellnessData(),
        date: null as unknown as string,
        context_notes: 'Should be skipped',
      },
      {
        ...createMockWellnessData(),
        date: undefined,
        context_flags: {
          alcohol: true,
          social_event: false,
          work_stress: false,
          illness_symptoms: false,
          travel: false,
          caffeine_late: false,
          poor_nutrition: false,
          environmental: false,
          medication: false,
          injury_pain: false,
        },
      },
      {
        ...createMockWellnessData(),
        date: '2025-11-18',
        context_notes: 'Should be included',
      },
    ];

    const wellnessSummary = createMockWellnessSummary();
    const trainingSummary = createMockTrainingSummary();

    const result = analyzeRecovery(wellnessData, wellnessSummary, trainingSummary, 50, 30, 0);

    expect(result.insights.subjective_insight).toContain('Should be included');
    expect(result.insights.subjective_insight).not.toContain('Should be skipped');
    expect(result.insights.subjective_insight).toContain('1 day(s)');
  });
});

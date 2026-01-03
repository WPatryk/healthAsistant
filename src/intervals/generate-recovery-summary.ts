/**
 * Recovery Summary Generator
 *
 * Generates lightweight, human-readable recovery summaries
 * automatically after weekly analysis completes.
 */

import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type {
  RecoveryAnalysis,
  WellnessSummary,
  TrainingSummary,
} from '../types/intervals-types.js';

export interface RecoverySummaryOptions {
  weekStart: string;
  outputDir?: string;
}

/**
 * Generate and save a quick recovery summary markdown file
 */
export function generateRecoverySummary(
  recoveryAnalysis: RecoveryAnalysis,
  wellnessSummary: WellnessSummary,
  trainingSummary: TrainingSummary,
  ctl: number,
  atl: number,
  tsb: number,
  options: RecoverySummaryOptions
): string {
  const { weekStart, outputDir = 'reports/training' } = options;

  // Ensure directory exists
  mkdirSync(outputDir, { recursive: true });

  // Generate markdown content
  const markdown = createRecoveryMarkdown(
    recoveryAnalysis,
    wellnessSummary,
    trainingSummary,
    ctl,
    atl,
    tsb,
    weekStart
  );

  // Save to file
  const filePath = join(outputDir, `${weekStart}_recovery-summary.md`);
  writeFileSync(filePath, markdown, 'utf-8');

  return filePath;
}

/**
 * Create the recovery markdown content
 */
function createRecoveryMarkdown(
  recovery: RecoveryAnalysis,
  wellness: WellnessSummary,
  training: TrainingSummary,
  ctl: number,
  atl: number,
  tsb: number,
  weekStart: string
): string {
  const weekEnd = getWeekEndDate(weekStart);
  const emoji = getRecoveryStatusEmoji(recovery.overall_status);
  const now = new Date().toISOString();

  const markdown = `# Recovery Summary: Week of ${weekStart}

**Period:** ${weekStart} to ${weekEnd}
**Generated:** ${new Date(now).toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })}

---

## ${emoji} Overall Recovery Status: ${formatStatus(recovery.overall_status)}

${getStatusDescription(recovery.overall_status)}

---

## 📊 Quick Stats

### Recovery Indicators
- **HRV Status:** ${formatStatusWithEmoji(recovery.hrv_status, 'hrv')}
- **Sleep Status:** ${formatStatusWithEmoji(recovery.sleep_status, 'sleep')}
- **Readiness Status:** ${formatStatusWithEmoji(recovery.readiness_status, 'readiness')}

### Wellness Metrics
- **Average HRV (rMSSD):** ${wellness.avg_hrv_rmssd?.toFixed(1) || 'N/A'} ms (${wellness.hrv_trend || 'N/A'})
- **Average Sleep:** ${wellness.avg_sleep_hours?.toFixed(1) || 'N/A'} hours/night
- **Average Resting HR:** ${wellness.avg_resting_hr?.toFixed(0) || 'N/A'} bpm (${wellness.resting_hr_trend || 'N/A'})

### Training Load
- **Weekly TSS:** ${training.total_load_tss} (${training.total_hours_formatted || training.total_hours.toFixed(1) + 'h'})
- **CTL (Fitness):** ${ctl.toFixed(1)}
- **ATL (Fatigue):** ${atl.toFixed(1)}
- **TSB (Form):** ${tsb.toFixed(1)} → ${interpretTSB(tsb)}

---

${
  recovery.red_flags.length > 0
    ? `## 🚨 Red Flags

${recovery.red_flags.map((flag, i) => `${i + 1}. ${flag}`).join('\n')}

`
    : '## ✅ No Red Flags Detected\n\nRecovery markers are within normal ranges.\n\n'
}---

## 💡 Key Recommendations

${getTopRecommendations(recovery, tsb)
  .map((rec, i) => `${i + 1}. ${rec}`)
  .join('\n')}

---

## 🔍 Detailed Insights

${formatInsight('HRV', recovery.insights.hrv_insight)}
${formatInsight('Sleep', recovery.insights.sleep_insight)}
${formatInsight('Training Load', recovery.insights.load_insight)}
${formatInsight('Subjective Wellness', recovery.insights.subjective_insight)}

---

## 📈 Correlations

${
  recovery.hrv_vs_load_correlation !== undefined
    ? `**HRV vs Training Load:** ${formatCorrelation(recovery.hrv_vs_load_correlation)}\n`
    : ''
}${
    recovery.sleep_vs_performance_correlation !== undefined
      ? `**Sleep vs Performance:** ${formatCorrelation(recovery.sleep_vs_performance_correlation)}\n`
      : ''
  }

---

## 📅 Next Steps

For comprehensive AI-powered analysis with historical comparison and personalized guidance, run:

\`\`\`
/training-analyst
\`\`\`

Or use the complete weekly review workflow:

\`\`\`
/intervals-weekly-review
\`\`\`

---

*This is an automated recovery summary. For medical concerns or ACL-specific questions, consult with your medical trainer.*
`;

  return markdown;
}

/**
 * Helper Functions
 */

function getWeekEndDate(weekStart: string): string {
  const date = new Date(weekStart);
  date.setDate(date.getDate() + 6);
  return date.toISOString().split('T')[0];
}

function getRecoveryStatusEmoji(status: string): string {
  const emojiMap: Record<string, string> = {
    well_recovered: '🟢',
    recovering: '🟡',
    fatigued: '🟠',
    at_risk: '🔴',
  };
  return emojiMap[status] || '⚪';
}

function formatStatus(status: string): string {
  return status
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function formatStatusWithEmoji(status: string, type: 'hrv' | 'sleep' | 'readiness'): string {
  const emojiMaps = {
    hrv: { good: '🟢', moderate: '🟡', low: '🔴' },
    sleep: { good: '🟢', moderate: '🟡', poor: '🔴' },
    readiness: { high: '🟢', moderate: '🟡', low: '🔴' },
  };

  const emoji = emojiMaps[type][status as keyof (typeof emojiMaps)[typeof type]] || '⚪';
  return `${emoji} ${formatStatus(status)}`;
}

function getStatusDescription(status: string): string {
  const descriptions: Record<string, string> = {
    well_recovered:
      'Your body is well-recovered and ready for training. Recovery markers are strong, and you can proceed with planned workouts.',
    recovering:
      'You are currently recovering from recent training load. While not fully recovered, you can continue with moderate training. Avoid hard efforts until recovery improves.',
    fatigued:
      'Significant fatigue is present. Your body needs additional recovery time. Consider reducing training volume and intensity, prioritize sleep, and monitor closely.',
    at_risk:
      '⚠️ **CRITICAL**: Multiple markers indicate high overtraining risk. Immediate rest is recommended. Consult with your medical trainer before resuming hard training.',
  };

  return descriptions[status] || 'Recovery status assessment complete.';
}

function interpretTSB(tsb: number): string {
  if (tsb > 25) return 'Well-rested (possible detraining)';
  if (tsb > 10) return 'Fresh and race-ready';
  if (tsb > -10) return 'Productive training zone';
  if (tsb > -30) return 'Fatigued but adapting';
  return 'Severely fatigued (overreaching risk)';
}

function getTopRecommendations(recovery: RecoveryAnalysis, tsb: number): string[] {
  const recommendations: string[] = [];

  // Add top 3-4 recommendations based on recovery status
  if (recovery.recommendations.length > 0) {
    recommendations.push(...recovery.recommendations.slice(0, 4));
  } else {
    // Fallback recommendations based on TSB
    if (tsb < -30) {
      recommendations.push('Take 2-3 days of complete rest or very easy active recovery');
      recommendations.push('Prioritize 8+ hours of sleep per night');
      recommendations.push("Reduce next week's training volume by 30-40%");
    } else if (tsb < -10) {
      recommendations.push('Include at least 2 rest days this week');
      recommendations.push('Keep intensity low-to-moderate (avoid Zone 4-5)');
      recommendations.push('Monitor HRV and sleep quality daily');
    } else {
      recommendations.push('Continue with planned training progression');
      recommendations.push('Maintain current recovery practices');
      recommendations.push('Monitor wellness metrics for any declines');
    }
  }

  return recommendations;
}

function formatInsight(category: string, insight?: string): string {
  if (!insight) return '';
  return `**${category}:** ${insight}\n`;
}

function formatCorrelation(correlation: number): string {
  const absCorr = Math.abs(correlation);
  let strength = 'Very weak';

  if (absCorr > 0.7) strength = 'Strong';
  else if (absCorr > 0.5) strength = 'Moderate';
  else if (absCorr > 0.3) strength = 'Weak';

  const direction = correlation > 0 ? 'positive' : 'negative';

  return `${correlation.toFixed(2)} (${strength} ${direction} correlation)`;
}

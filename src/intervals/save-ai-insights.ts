/**
 * AI Insights Persistence Module
 *
 * Handles saving and loading of Training Analyst insights
 * in both structured JSON and human-readable Markdown formats.
 */

import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { AIInsights, AgentCoordination, Comparisons } from '../types/ai-insights-types.js';

/**
 * Save AI insights in both JSON and Markdown formats
 *
 * @param insights - The AI insights data
 * @param markdownContent - The markdown content
 * @param dataDir - Directory for JSON data (default: 'data/training/analysis')
 * @param reportDir - Directory for markdown reports (default: 'reports/weekly')
 */
export function saveAIInsights(
  insights: AIInsights,
  markdownContent: string,
  dataDir: string = 'data/training/analysis',
  reportDir: string = 'reports/weekly'
): { jsonPath: string; markdownPath: string } {
  const weekStart = insights.week_start;

  // Ensure directories exist
  mkdirSync(dataDir, { recursive: true });
  mkdirSync(reportDir, { recursive: true });

  // Save JSON to data directory
  const jsonPath = join(dataDir, `${weekStart}_ai-insights.json`);
  writeFileSync(jsonPath, JSON.stringify(insights, null, 2), 'utf-8');

  // Save Markdown to reports directory
  const markdownPath = join(reportDir, `${weekStart}_weekly-report.md`);
  writeFileSync(markdownPath, markdownContent, 'utf-8');

  return { jsonPath, markdownPath };
}

/**
 * Load AI insights from JSON file
 */
export function loadAIInsights(
  weekStart: string,
  dataDir: string = 'data/training/analysis'
): AIInsights | null {
  const filePath = join(dataDir, `${weekStart}_ai-insights.json`);

  if (!existsSync(filePath)) {
    return null;
  }

  try {
    const content = readFileSync(filePath, 'utf-8');
    return JSON.parse(content) as AIInsights;
  } catch (error) {
    console.error(`Error loading AI insights from ${filePath}:`, error);
    return null;
  }
}

/**
 * Load multiple weeks of AI insights for comparison
 */
export function loadHistoricalInsights(
  weekStarts: string[],
  dataDir: string = 'data/training/analysis'
): AIInsights[] {
  const insights: AIInsights[] = [];

  for (const weekStart of weekStarts) {
    const insight = loadAIInsights(weekStart, dataDir);
    if (insight) {
      insights.push(insight);
    }
  }

  return insights;
}

/**
 * Load Markdown report
 */
export function loadMarkdownReport(
  weekStart: string,
  reportDir: string = 'reports/weekly'
): string | null {
  const filePath = join(reportDir, `${weekStart}_weekly-report.md`);

  if (!existsSync(filePath)) {
    return null;
  }

  try {
    return readFileSync(filePath, 'utf-8');
  } catch (error) {
    console.error(`Error loading Markdown report from ${filePath}:`, error);
    return null;
  }
}

/**
 * Check if AI insights exist for a given week
 */
export function hasAIInsights(
  weekStart: string,
  dataDir: string = 'data/training/analysis'
): boolean {
  const jsonPath = join(dataDir, `${weekStart}_ai-insights.json`);
  return existsSync(jsonPath);
}

/**
 * Generate Markdown report from structured insights
 */
export function generateMarkdownReport(insights: AIInsights): string {
  const { week_start, analyzed_at, executive_summary } = insights;
  const {
    wellness_assessment,
    training_assessment,
    fitness_assessment,
    acl_assessment,
    recommendations,
  } = insights;

  const date = new Date(analyzed_at);
  const formattedDate = date.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const weekEnd = getWeekEndDate(week_start);

  const markdown = `# Training Analysis: Week of ${week_start}

**Period:** ${week_start} to ${weekEnd}
**Generated:** ${formattedDate}
**Version:** ${insights.analysis_version}

---

## 📋 Executive Summary

${executive_summary}

---

## 🏥 Wellness Status

**Overall Status:** ${formatStatus(wellness_assessment.overall_status)}

### HRV Analysis
- **Status:** ${formatStatus(wellness_assessment.hrv_status)}
- **Interpretation:** ${wellness_assessment.hrv_interpretation}

### Sleep Assessment
- **Status:** ${formatStatus(wellness_assessment.sleep_status)}
- **Analysis:** ${wellness_assessment.sleep_interpretation}

### Readiness
- **Status:** ${formatStatus(wellness_assessment.readiness_status)}
- **Assessment:** ${wellness_assessment.readiness_interpretation}

${
  wellness_assessment.red_flags.length > 0
    ? `### 🚨 Red Flags
${wellness_assessment.red_flags.map((flag) => `- ${flag}`).join('\n')}
`
    : ''
}

### Key Insights
${wellness_assessment.key_insights.map((insight) => `- ${insight}`).join('\n')}

---

## 📊 Training Load Assessment

**Load Status:** ${formatStatus(training_assessment.load_status)}
**Weekly TSS:** ${training_assessment.load_tss} (${training_assessment.load_vs_typical})

### Load Analysis
${training_assessment.load_interpretation}

### Intensity Distribution
- **Status:** ${formatStatus(training_assessment.intensity_distribution_status)}
- **Analysis:** ${training_assessment.intensity_interpretation}

### Discipline Balance
- **Status:** ${formatStatus(training_assessment.discipline_balance_status)}
- **Assessment:** ${training_assessment.discipline_interpretation}

### Recovery Adequacy
- **Status:** ${formatStatus(training_assessment.recovery_adequacy)}
- **Analysis:** ${training_assessment.recovery_interpretation}

### Key Insights
${training_assessment.key_insights.map((insight) => `- ${insight}`).join('\n')}

---

## 💪 Fitness & Form Analysis

**CTL (Fitness):** ${fitness_assessment.ctl} (${fitness_assessment.ctl_status}, ${fitness_assessment.ctl_trend})
**ATL (Fatigue):** ${fitness_assessment.atl} (${fitness_assessment.atl_status}, ${fitness_assessment.atl_trend})
**TSB (Form):** ${fitness_assessment.tsb} (${fitness_assessment.tsb_status})
**Acute:Chronic Ratio:** ${fitness_assessment.acute_chronic_ratio.toFixed(2)}

### TSB Interpretation
${fitness_assessment.tsb_interpretation}

### Fitness Trajectory
- **Status:** ${formatStatus(fitness_assessment.fitness_trajectory)}
- **Form Forecast:** ${formatStatus(fitness_assessment.form_forecast)}

### Key Insights
${fitness_assessment.key_insights.map((insight) => `- ${insight}`).join('\n')}

---

## ⚠️ ACL Recovery Considerations

**Load Safety:** ${acl_assessment.load_safe_for_phase ? '✅ Safe' : '⚠️ Unsafe'}
**Risk Level:** ${formatRiskLevel(acl_assessment.risk_level)}
**Clearance Status:** ${formatStatus(acl_assessment.clearance_status)}

### Risk Assessment
${acl_assessment.risk_interpretation}

${
  acl_assessment.concerns.length > 0
    ? `### Concerns
${acl_assessment.concerns.map((concern) => `- ${concern}`).join('\n')}
`
    : ''
}

${
  acl_assessment.medical_consultation_needed
    ? `
### ⚠️ Medical Consultation Required
This training load or pattern requires review by your medical trainer before proceeding.
`
    : ''
}

---

## 💡 Recommendations

**Priority:** ${formatPriority(recommendations.priority)}

### Immediate Actions (Next 1-3 Days)
${recommendations.immediate_actions.map((action, i) => `${i + 1}. ${action}`).join('\n')}

### Next Week Guidance
- **Target TSS:** ${recommendations.next_week_plan.target_tss_min}-${recommendations.next_week_plan.target_tss_max} (${recommendations.next_week_plan.change_from_current})
- **Focus:** ${formatStatus(recommendations.next_week_plan.focus)}
- **Intensity:** ${formatStatus(recommendations.next_week_plan.intensity_guidance)}
- **Rest Days:** ${recommendations.next_week_plan.rest_days}

${
  recommendations.next_week_plan.specific_modifications.length > 0
    ? `#### Specific Modifications
${recommendations.next_week_plan.specific_modifications.map((mod) => `- ${mod}`).join('\n')}
`
    : ''
}

${
  recommendations.additional_guidance.length > 0
    ? `### Additional Guidance
${recommendations.additional_guidance.map((guidance) => `- ${guidance}`).join('\n')}
`
    : ''
}

### Agent Coordination Required
${formatAgentCoordination(recommendations.agent_coordination)}

---

${insights.comparisons ? formatComparisons(insights.comparisons) : ''}

${insights.follow_up ? formatFollowUp(insights.follow_up) : ''}

---

**Analysis Complete.** Review this report regularly and track your progress over time.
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

function formatStatus(status: string): string {
  return status
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function formatRiskLevel(level: string): string {
  const emoji: Record<string, string> = {
    low: '🟢',
    moderate: '🟡',
    high: '🟠',
    critical: '🔴',
  };
  return `${emoji[level] || ''} ${formatStatus(level)}`;
}

function formatPriority(priority: string): string {
  const emoji: Record<string, string> = {
    routine: '📝',
    important: '⚠️',
    urgent: '🚨',
    critical: '🔴',
  };
  return `${emoji[priority] || ''} ${formatStatus(priority)}`;
}

function formatAgentCoordination(coordination: AgentCoordination): string {
  const items: string[] = [];

  if (coordination.medical_trainer) {
    items.push(`- **Medical Trainer:** ${coordination.medical_trainer}`);
  }
  if (coordination.triathlon_coach) {
    items.push(`- **Triathlon Coach:** ${coordination.triathlon_coach}`);
  }
  if (coordination.strength_coach) {
    items.push(`- **Strength Coach:** ${coordination.strength_coach}`);
  }
  if (coordination.nutritionist) {
    items.push(`- **Nutritionist:** ${coordination.nutritionist}`);
  }

  return items.length > 0 ? items.join('\n') : '- None required at this time';
}

function formatComparisons(comparisons: Comparisons): string {
  let section = '## 📈 Historical Comparison\n\n';

  if (comparisons.vs_previous_week) {
    const prev = comparisons.vs_previous_week;
    section += `### vs Previous Week (${prev.previous_week_date})
- **TSS Change:** ${prev.tss_change_percent > 0 ? '+' : ''}${prev.tss_change_percent}% (${prev.tss_change_absolute > 0 ? '+' : ''}${prev.tss_change_absolute} TSS)
- **HRV Change:** ${prev.hrv_change_percent > 0 ? '+' : ''}${prev.hrv_change_percent}% (${prev.hrv_change_absolute > 0 ? '+' : ''}${prev.hrv_change_absolute} ms)
- **TSB Change:** ${prev.tsb_change > 0 ? '+' : ''}${prev.tsb_change}
- **Sleep Change:** ${prev.sleep_change_hours > 0 ? '+' : ''}${prev.sleep_change_hours} hours

**Trend:** ${prev.trend_interpretation}

`;
  }

  if (comparisons.vs_4_week_average) {
    const multi = comparisons.vs_4_week_average;
    section += `### vs 4-Week Average
- **Average TSS:** ${multi.avg_tss} (current deviation: ${multi.tss_deviation_percent > 0 ? '+' : ''}${multi.tss_deviation_percent}%)
- **Average HRV:** ${multi.avg_hrv} ms (current deviation: ${multi.hrv_deviation_percent > 0 ? '+' : ''}${multi.hrv_deviation_percent}%)
- **Average TSB:** ${multi.avg_tsb}
- **Trend:** ${formatStatus(multi.trend)}

#### Key Observations
${multi.key_observations.map((obs) => `- ${obs}`).join('\n')}

`;
  }

  if (comparisons.patterns_detected && comparisons.patterns_detected.length > 0) {
    section += `### Patterns Detected
${comparisons.patterns_detected.map((pattern) => `- ${pattern}`).join('\n')}

`;
  }

  if (comparisons.recommendation_adherence) {
    const adh = comparisons.recommendation_adherence;
    section += `### Recommendation Adherence
**Previous Recommendations (${adh.previous_recommendation_date}):**
- Recommended TSS: ${adh.recommended_tss}
- Actual TSS: ${adh.actual_tss}
- Recommended Rest Days: ${adh.recommended_rest_days}
- Actual Rest Days: ${adh.actual_rest_days}
- **Status:** ${formatStatus(adh.adherence_status)}

**Impact:** ${adh.impact_on_current_status}

`;
  }

  section += '---\n\n';
  return section;
}

function formatFollowUp(followUp: {
  check_in_date: string;
  success_criteria: string[];
  metrics_to_monitor: string[];
  escalation_triggers: string[];
}): string {
  return `## 📅 Follow-Up Plan

**Next Check-In:** ${followUp.check_in_date}

### Success Criteria
${followUp.success_criteria.map((criterion: string) => `- ${criterion}`).join('\n')}

### Metrics to Monitor
${followUp.metrics_to_monitor.map((metric: string) => `- ${metric}`).join('\n')}

### Escalation Triggers
${followUp.escalation_triggers.map((trigger: string) => `- ${trigger}`).join('\n')}

`;
}

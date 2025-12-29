/**
 * Plan Comparison Summary Generator
 *
 * Generates lightweight, human-readable plan vs actual comparison summaries
 * automatically after weekly analysis completes.
 */

import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type {
  PlanComparison,
  AdherenceSummary,
  LoadComparison,
  MissedWorkout,
  UnplannedWorkout,
} from '../types/plan-comparison-types.js';

export interface PlanComparisonSummaryOptions {
  weekStart: string;
  outputDir?: string;
}

/**
 * Generate and save a quick plan comparison summary markdown file
 */
export function generatePlanComparisonSummary(
  planComparison: PlanComparison,
  options: PlanComparisonSummaryOptions
): string {
  const { weekStart, outputDir = 'reports/training' } = options;

  // Ensure directory exists
  mkdirSync(outputDir, { recursive: true });

  // Generate markdown content
  const markdown = createPlanComparisonMarkdown(planComparison, weekStart);

  // Save to file
  const filePath = join(outputDir, `${weekStart}_plan-comparison-summary.md`);
  writeFileSync(filePath, markdown, 'utf-8');

  return filePath;
}

/**
 * Create the plan comparison markdown content
 */
function createPlanComparisonMarkdown(comparison: PlanComparison, weekStart: string): string {
  const weekEnd = comparison.week_end;
  const adherence = comparison.adherence_summary;
  const load = comparison.load_comparison;
  const now = new Date().toISOString();

  const adherenceEmoji = getAdherenceEmoji(adherence.adherence_rate);
  // loadEmoji can be used for future enhancements
  // const loadEmoji = getLoadAdherenceEmoji(load.load_difference_percent);

  const markdown = `# Plan vs Actual: Week of ${weekStart}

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

## ${adherenceEmoji} Adherence Scorecard

### Workout Completion
- **Adherence Rate:** ${adherence.adherence_rate}% → ${interpretAdherenceRate(adherence.adherence_rate)}
- **Planned Workouts:** ${adherence.total_planned}
- **Completed Workouts:** ${adherence.total_completed}
- **Matched:** ${adherence.matched} ${adherence.matched === adherence.total_planned ? '✓' : ''}
- **Missed:** ${adherence.missed} ${adherence.missed > 0 ? '⚠️' : ''}
- **Unplanned:** ${adherence.unplanned} ${adherence.unplanned > 0 ? 'ℹ️' : ''}

### Load Adherence
- **Load Adherence:** ${adherence.load_adherence_rate}% → ${interpretLoadAdherence(load.load_difference_percent)}
- **Planned Total:** ${load.planned_total_load} TSS
- **Actual Total:** ${load.actual_total_load} TSS
- **Difference:** ${formatLoadDifference(load.load_difference)} TSS (${formatLoadDifferencePercent(load.load_difference_percent)}%)

${load.load_difference_percent > 20 ? '⚠️ **Significant load deviation detected**' : load.load_difference_percent > 10 ? 'ℹ️ Moderate load deviation' : '✓ Load well-matched to plan'}

---

## 📅 Daily Breakdown

| Day | Planned | Actual | Diff | Status |
|-----|---------|--------|------|--------|
${load.by_day
  .map(
    (day) =>
      `| ${day.day_name} | ${day.planned_load} | ${day.actual_load} | ${formatDifference(day.difference)} | ${formatAdherenceStatus(day.adherence_status)} |`
  )
  .join('\n')}

**Legend:** ✓ Matched · ⬇️ Under · ⬆️ Over · 💤 Rest Day

---

## 🏃 Discipline-Specific Adherence

${
  load.by_discipline.length > 0
    ? load.by_discipline
        .map((disc) => {
          const deviation = Math.abs(disc.difference_percent);
          const emoji = deviation <= 10 ? '✓' : deviation <= 20 ? 'ℹ️' : '⚠️';
          return `### ${emoji} ${disc.discipline}
- **Planned:** ${disc.planned_load} TSS
- **Actual:** ${disc.actual_load} TSS
- **Difference:** ${formatDifference(disc.difference)} TSS (${formatLoadDifferencePercent(disc.difference_percent)}%)`;
        })
        .join('\n\n')
    : 'No discipline-specific data available.'
}

---

## 📊 Workout Analysis

### ✓ Matched Workouts (${comparison.matched_workouts.length})
${
  comparison.matched_workouts.length > 0
    ? comparison.matched_workouts
        .map((m) => {
          const qualityBadge =
            m.match_quality === 'exact' ? '🎯' : m.match_quality === 'close' ? '🎪' : '⚪';
          const deviationCount = m.deviations.length;
          return `- **${m.date}** ${qualityBadge} ${m.match_quality} match${deviationCount > 0 ? ` (${deviationCount} deviation${deviationCount > 1 ? 's' : ''})` : ''}
  - Planned: ${m.planned.name || m.planned.category}
  - Actual: ${m.actual.name || m.actual.type}${deviationCount > 0 ? `\n  - Deviations: ${m.deviations.map((d) => `${d.aspect} (${d.severity})`).join(', ')}` : ''}`;
        })
        .join('\n')
    : 'No matched workouts this week.'
}

**Match Quality Legend:** 🎯 Exact · 🎪 Close · ⚪ Loose

### ❌ Missed Workouts (${comparison.missed_workouts.length})
${
  comparison.missed_workouts.length > 0
    ? comparison.missed_workouts
        .map((m) => {
          const impactBadge = m.impact === 'high' ? '🔴' : m.impact === 'medium' ? '🟡' : '🟢';
          return `- **${m.date}** ${impactBadge} ${m.impact} impact
  - ${m.planned.name || m.planned.category}${m.planned.load ? ` (${m.planned.load} TSS)` : ''}`;
        })
        .join('\n')
    : 'No missed workouts - excellent execution! ✓'
}

**Impact Legend:** 🔴 High · 🟡 Medium · 🟢 Low

### ➕ Unplanned Workouts (${comparison.unplanned_workouts.length})
${
  comparison.unplanned_workouts.length > 0
    ? comparison.unplanned_workouts
        .map((u) => {
          const categoryBadge =
            u.category === 'recovery'
              ? '♻️'
              : u.category === 'make_up'
                ? '📝'
                : u.category === 'spontaneous'
                  ? '⚡'
                  : '❓';
          const impactBadge = u.impact === 'positive' ? '➕' : u.impact === 'negative' ? '➖' : '•';
          return `- **${u.date}** ${categoryBadge} ${u.category} ${impactBadge} ${u.impact}
  - ${u.actual.name || u.actual.type}${u.actual.icu_training_load ? ` (${u.actual.icu_training_load} TSS)` : ''}`;
        })
        .join('\n')
    : 'No unplanned workouts - strict plan adherence! ✓'
}

**Category Legend:** ♻️ Recovery · 📝 Make-up · ⚡ Spontaneous
**Impact Legend:** ➕ Positive · • Neutral · ➖ Negative

---

## 💡 Key Insights

${comparison.insights.map((insight, i) => `${i + 1}. ${insight}`).join('\n')}

---

## 🎯 Adherence Assessment

${getAdherenceAssessment(adherence, load)}

---

## 📋 Recommendations

${getAdherenceRecommendations(adherence, load, comparison)}

---

## 📈 Next Steps

${
  adherence.adherence_rate < 80 || Math.abs(load.load_difference_percent) > 20
    ? `⚠️ **Plan adjustment recommended.** Consider consulting with:
- **/triathlon-coach** - Adjust training plan for better feasibility
- **/training-analyst** - Deep dive into patterns and constraints

Or use the complete weekly review:
\`\`\`
/intervals-weekly-review
\`\`\``
    : `✓ Plan execution is on track. Continue with current approach.

For comprehensive AI-powered analysis:
\`\`\`
/training-analyst
\`\`\`

For weekly review:
\`\`\`
/intervals-weekly-review
\`\`\``
}

---

*This is an automated plan comparison summary. For comprehensive insights and personalized guidance, use the Training Analyst agent.*
`;

  return markdown;
}

/**
 * Helper Functions
 */

function getAdherenceEmoji(rate: number): string {
  if (rate >= 90) return '🟢';
  if (rate >= 70) return '🟡';
  if (rate >= 50) return '🟠';
  return '🔴';
}

// Unused currently but kept for future enhancements
/* function getLoadAdherenceEmoji(percentDiff: number): string {
  const abs = Math.abs(percentDiff);
  if (abs <= 10) return '🟢';
  if (abs <= 20) return '🟡';
  if (abs <= 40) return '🟠';
  return '🔴';
} */

function interpretAdherenceRate(rate: number): string {
  if (rate >= 90) return 'Excellent';
  if (rate >= 70) return 'Good';
  if (rate >= 50) return 'Moderate';
  return 'Needs Improvement';
}

function interpretLoadAdherence(percentDiff: number): string {
  const abs = Math.abs(percentDiff);
  if (abs <= 10) return 'Excellent match';
  if (abs <= 20) return 'Good match';
  if (abs <= 40) return 'Moderate deviation';
  return 'Significant deviation';
}

function formatLoadDifference(diff: number): string {
  if (diff > 0) return `+${diff}`;
  return `${diff}`;
}

function formatLoadDifferencePercent(percent: number): string {
  if (percent > 0) return `+${percent.toFixed(1)}`;
  return `${percent.toFixed(1)}`;
}

function formatDifference(diff: number): string {
  if (diff === 0) return '0';
  if (diff > 0) return `+${diff}`;
  return `${diff}`;
}

function formatAdherenceStatus(status: string): string {
  switch (status) {
    case 'matched':
      return '✓ Matched';
    case 'under':
      return '⬇️ Under';
    case 'over':
      return '⬆️ Over';
    case 'rest_day':
      return '💤 Rest';
    default:
      return status;
  }
}

function getAdherenceAssessment(adherence: AdherenceSummary, load: LoadComparison): string {
  const rate = adherence.adherence_rate;
  const loadDiff = Math.abs(load.load_difference_percent);

  if (rate >= 90 && loadDiff <= 10) {
    return `**🌟 Outstanding Execution!**

You're executing the plan exceptionally well with ${rate}% adherence and load matching within ${loadDiff.toFixed(1)}%. This level of consistency is excellent for steady progress. Keep up the great work!`;
  }

  if (rate >= 70 && loadDiff <= 20) {
    return `**✓ Solid Execution**

You're executing the plan well with ${rate}% adherence. ${loadDiff > 10 ? `Load deviation of ${loadDiff.toFixed(1)}% suggests minor adjustments may help, but overall execution is good.` : 'Load is well-matched to the plan.'}`;
  }

  if (rate >= 50) {
    return `**⚠️ Moderate Execution**

Adherence at ${rate}% indicates some challenges with plan execution. ${loadDiff > 20 ? `Combined with ${loadDiff.toFixed(1)}% load deviation, this suggests the plan may need significant adjustment.` : 'However, load matching is reasonable when workouts are completed.'} Consider reviewing feasibility of the current plan.`;
  }

  return `**🔴 Poor Execution**

Adherence at ${rate}% indicates the current plan is not sustainable or realistic. ${loadDiff > 20 ? `Load deviation of ${loadDiff.toFixed(1)}% compounds this concern.` : ''} Recommend immediate plan review and adjustment to match your current capacity, schedule, and constraints.`;
}

function getAdherenceRecommendations(
  adherence: AdherenceSummary,
  load: LoadComparison,
  comparison: PlanComparison
): string {
  const recommendations: string[] = [];
  const rate = adherence.adherence_rate;
  const loadDiff = Math.abs(load.load_difference_percent);

  // Adherence-based recommendations
  if (rate < 50) {
    recommendations.push('**Immediate Plan Adjustment Required:**');
    recommendations.push('- Review plan feasibility with current life constraints');
    recommendations.push('- Consider reducing workout frequency or volume by 30-40%');
    recommendations.push('- Focus on consistency over intensity until adherence improves');
  } else if (rate < 70) {
    recommendations.push('**Plan Modification Suggested:**');
    recommendations.push('- Identify patterns in missed workouts (time of day, workout type)');
    recommendations.push('- Consider adjusting difficult time slots or workout types');
    recommendations.push('- Build in more flexibility for life events');
  } else if (rate >= 90) {
    recommendations.push('**Maintain Current Approach:**');
    recommendations.push('- Current plan is well-matched to your capacity');
    recommendations.push('- Continue monitoring for any emerging patterns');
  }

  // Load-based recommendations
  if (loadDiff > 40) {
    recommendations.push('**Critical Load Mismatch:**');
    if (load.load_difference > 0) {
      recommendations.push('- Consistently exceeding plan by >40% risks overtraining');
      recommendations.push('- Either increase planned load or reduce actual execution intensity');
      recommendations.push('- Monitor recovery metrics closely');
    } else {
      recommendations.push('- Consistently undershooting plan by >40% limits fitness gains');
      recommendations.push('- Either reduce planned load or investigate barriers to completion');
    }
  } else if (loadDiff > 20) {
    recommendations.push('**Moderate Load Adjustment Needed:**');
    if (load.load_difference > 0) {
      recommendations.push(
        '- Exceeding plan suggests either plan is too conservative or unplanned intensity creep'
      );
      recommendations.push('- Review if unplanned hard efforts are disrupting recovery');
    } else {
      recommendations.push(
        '- Undershooting plan consistently - review if fatigue or time constraints are limiting'
      );
    }
  }

  // Missed workout patterns
  const highImpactMissed = comparison.missed_workouts.filter(
    (m: MissedWorkout) => m.impact === 'high'
  ).length;
  if (highImpactMissed > 0) {
    recommendations.push(`**Address High-Impact Misses:**`);
    recommendations.push(
      `- ${highImpactMissed} key workout(s) missed - these are critical for progression`
    );
    recommendations.push(
      '- Prioritize scheduling key sessions when you are most likely to complete them'
    );
    recommendations.push('- Consider if these workouts are too difficult or poorly timed');
  }

  // Unplanned workout impacts
  const negativeUnplanned = comparison.unplanned_workouts.filter(
    (u: UnplannedWorkout) => u.impact === 'negative'
  ).length;
  if (negativeUnplanned > 0) {
    recommendations.push(`**Manage Unplanned Intensity:**`);
    recommendations.push(
      `- ${negativeUnplanned} unplanned high-intensity session(s) may disrupt recovery`
    );
    recommendations.push(
      '- If spontaneous rides/runs occur, reduce intensity to avoid plan disruption'
    );
    recommendations.push('- Build social/group workout opportunities into the plan proactively');
  }

  return recommendations.length > 0
    ? recommendations.join('\n')
    : 'Continue current approach. Execution is excellent.';
}

/**
 * AI Insights Types for Training Analysis
 *
 * Structured format for persisting Training Analyst insights
 * to enable historical comparison and pattern recognition.
 */

// ============================================================================
// AI Insights Types
// ============================================================================

export interface AIInsights {
  week_start: string; // YYYY-MM-DD (Monday)
  analyzed_at: string; // ISO 8601 timestamp
  analysis_version: string; // Semantic version for tracking changes

  executive_summary: string;

  wellness_assessment: WellnessAssessment;
  training_assessment: TrainingAssessment;
  fitness_assessment: FitnessAssessment;
  acl_assessment: ACLAssessment;
  recommendations: Recommendations;
  comparisons?: Comparisons; // Optional, only when comparing to previous weeks
  follow_up?: FollowUp;
}

export interface WellnessAssessment {
  overall_status: 'excellent' | 'good' | 'adequate' | 'fatigued' | 'poor';
  hrv_status: 'high' | 'normal' | 'declining' | 'low' | 'concerning';
  hrv_interpretation: string;
  sleep_status: 'excellent' | 'adequate' | 'insufficient' | 'poor';
  sleep_interpretation: string;
  readiness_status: 'high' | 'moderate' | 'low' | 'very_low';
  readiness_interpretation: string;
  red_flags: string[]; // List of specific concerns
  key_insights: string[]; // Key wellness observations
}

export interface TrainingAssessment {
  load_status: 'very_low' | 'low' | 'appropriate' | 'high' | 'excessive' | 'dangerous';
  load_tss: number;
  load_vs_typical: string; // e.g., "+50%", "-20%"
  load_interpretation: string;
  intensity_distribution_status: 'excellent' | 'good' | 'suboptimal' | 'poor';
  intensity_interpretation: string;
  discipline_balance_status: 'balanced' | 'unbalanced' | 'focused';
  discipline_interpretation: string;
  recovery_adequacy: 'excellent' | 'adequate' | 'insufficient' | 'poor';
  recovery_interpretation: string;
  key_insights: string[];
}

export interface FitnessAssessment {
  ctl: number;
  atl: number;
  tsb: number;
  ctl_status: 'very_low' | 'low' | 'moderate' | 'high' | 'very_high';
  ctl_trend: 'declining' | 'stable' | 'building_slowly' | 'building' | 'building_rapidly';
  atl_status: 'very_low' | 'low' | 'moderate' | 'high' | 'very_high' | 'extreme';
  atl_trend: 'declining' | 'stable' | 'increasing' | 'spiking';
  tsb_status:
    | 'overtrained'
    | 'severely_fatigued'
    | 'fatigued'
    | 'productive'
    | 'fresh'
    | 'rested'
    | 'detraining';
  tsb_interpretation: string;
  form_forecast: 'improving' | 'stable' | 'declining' | 'critical';
  fitness_trajectory: 'excellent' | 'good' | 'sustainable' | 'unsustainable' | 'poor' | 'dangerous';
  acute_chronic_ratio: number; // ATL/CTL
  key_insights: string[];
}

export interface ACLAssessment {
  load_safe_for_phase: boolean;
  risk_level: 'low' | 'moderate' | 'high' | 'critical';
  risk_interpretation: string;
  concerns: string[];
  medical_consultation_needed: boolean;
  clearance_status: 'approved' | 'conditional' | 'requires_review' | 'not_approved';
}

export interface Recommendations {
  priority: 'routine' | 'important' | 'urgent' | 'critical';
  immediate_actions: string[];
  next_week_plan: NextWeekPlan;
  agent_coordination: AgentCoordination;
  additional_guidance: string[];
}

export interface NextWeekPlan {
  target_tss_min: number;
  target_tss_max: number;
  change_from_current: string; // e.g., "-40%"
  focus: 'recovery' | 'maintenance' | 'base_building' | 'build' | 'peak' | 'taper';
  intensity_guidance:
    | 'rest'
    | 'only_low_intensity'
    | 'mostly_low_intensity'
    | 'polarized'
    | 'threshold_focus';
  rest_days: number;
  specific_modifications: string[];
}

export interface AgentCoordination {
  medical_trainer?: string; // Action needed from medical trainer
  triathlon_coach?: string; // Action needed from triathlon coach
  strength_coach?: string; // Action needed from strength coach
  nutritionist?: string; // Action needed from nutritionist
}

export interface Comparisons {
  vs_previous_week?: WeekComparison;
  vs_4_week_average?: MultiWeekComparison;
  patterns_detected?: string[];
  recommendation_adherence?: RecommendationAdherence;
}

export interface WeekComparison {
  previous_week_date: string;
  tss_change_percent: number;
  tss_change_absolute: number;
  hrv_change_percent: number;
  hrv_change_absolute: number;
  tsb_change: number;
  sleep_change_hours: number;
  trend_interpretation: string;
}

export interface MultiWeekComparison {
  weeks_compared: number;
  avg_tss: number;
  tss_deviation_percent: number;
  avg_hrv: number;
  hrv_deviation_percent: number;
  avg_tsb: number;
  trend: 'improving' | 'stable' | 'declining' | 'volatile' | 'unsustainable_spike' | 'crash';
  key_observations: string[];
}

export interface RecommendationAdherence {
  previous_recommendation_date: string;
  recommended_tss: string;
  actual_tss: number;
  recommended_rest_days: number;
  actual_rest_days: number;
  adherence_status: 'followed' | 'partially_followed' | 'not_followed' | 'exceeded';
  impact_on_current_status: string;
}

export interface FollowUp {
  check_in_date: string; // YYYY-MM-DD
  success_criteria: string[];
  metrics_to_monitor: string[];
  escalation_triggers: string[]; // What would trigger urgent action
}

// ============================================================================
// Historical Pattern Types
// ============================================================================

export interface HistoricalPattern {
  pattern_type:
    | 'recurring_crash'
    | 'recovery_deficit'
    | 'overreaching_cycle'
    | 'adaptation_success'
    | 'injury_risk_pattern';
  description: string;
  occurrences: PatternOccurrence[];
  first_detected: string; // ISO 8601
  last_occurred: string; // ISO 8601
  frequency: string; // e.g., "every 3 weeks", "monthly"
  severity: 'low' | 'moderate' | 'high' | 'critical';
  recommendations: string[];
}

export interface PatternOccurrence {
  week_start: string;
  context: string;
  outcome: string;
}

// ============================================================================
// Report Generation Types
// ============================================================================

export interface MarkdownReport {
  title: string;
  week_period: string;
  generated_at: string;
  sections: ReportSection[];
}

export interface ReportSection {
  heading: string;
  level: number; // H1=1, H2=2, etc.
  content: string; // Markdown formatted content
  subsections?: ReportSection[];
}

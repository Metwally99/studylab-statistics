export type PeriodKey = "G1" | "G2" | "G3";

export interface SubjectInfo {
  id: string;
  name: string;
  filename: string;
  total_rows: number;
  description: string;
}

export interface FilterOptions {
  school: string[];
  sex: string[];
  studytime: string[];
  schoolsup: string[];
  internet: string[];
}

export interface SubjectsResponse {
  subjects: SubjectInfo[];
  filter_options: FilterOptions;
}

export interface FiltersApplied {
  incomplete_rows: number;
  exclude_zeros: boolean;
  exclude_outliers: boolean;
  school: string | null;
  sex: string | null;
  studytime: string | null;
  schoolsup: string | null;
  internet: string | null;
}

export interface PeriodDescriptive {
  period: PeriodKey;
  label: string;
  n: number;
  mean: number;
  sd: number;
  se: number;
  ci_lower: number;
  ci_upper: number;
  median: number;
  q1: number;
  q3: number;
  iqr: number;
  min: number;
  max: number;
  zeros_count: number;
}

export interface NormalityPeriodResult {
  period: PeriodKey;
  w_stat: number;
  p_value: number;
  is_normal: boolean;
  skewness: number;
  kurtosis: number;
}

export interface QQPoint {
  theoretical: number;
  sample: number;
}

export interface NormalityDiagnostics {
  test: string;
  results: NormalityPeriodResult[];
  all_normal: boolean;
  clt_robust: boolean;
  note: string;
  qq_plots: Record<PeriodKey, QQPoint[]>;
}

export interface FlaggedOutlierRecord {
  student_id: number;
  period: PeriodKey | string;
  score: number;
  reason: string;
  severity: string;
  g1: number;
  g2: number;
  g3: number;
}

export interface OutliersDiagnostics {
  method: string;
  total_flagged_students: number;
  mild_iqr_count: number;
  extreme_iqr_count: number;
  zscore_count: number;
  zero_score_students: number;
  flagged_records: FlaggedOutlierRecord[];
}

export interface SphericityDiagnostics {
  test: string;
  w_stat: number;
  chi_square: number;
  df: number;
  p_value: number;
  sphericity_met: boolean;
  correction_required: boolean;
  note: string;
}

export interface AssumptionsBlock {
  normality: NormalityDiagnostics;
  outliers: OutliersDiagnostics;
  sphericity: SphericityDiagnostics;
}

export interface AnovaBlock {
  f_statistic: number;
  df_between: number;
  df_error: number;
  p_value: number;
  ss_between: number;
  ss_subjects: number;
  ss_error: number;
  ss_total: number;
  ms_between: number;
  ms_error: number;
  significant: boolean;
}

export interface CorrectionDetail {
  epsilon: number;
  df_between: number;
  df_error: number;
  p_value: number;
  significant: boolean;
}

export interface CorrectedResultsBlock {
  correction_required: boolean;
  active_method: string;
  active_df_between: number;
  active_df_error: number;
  active_p_value: number;
  active_significant: boolean;
  critical_f: number;
  greenhouse_geisser: CorrectionDetail;
  huynh_feldt: CorrectionDetail;
}

export interface PartialEtaSquaredBlock {
  value: number;
  generalized_eta_squared: number;
  magnitude: string;
  percent_variance_explained: number;
}

export interface PairwiseComparison {
  pair: string;
  from_period: PeriodKey | string;
  to_period: PeriodKey | string;
  mean_from: number;
  mean_to: number;
  mean_diff: number;
  ci_lower: number;
  ci_upper: number;
  t_stat: number;
  df: number;
  p_raw: number;
  p_bonferroni: number;
  cohens_d: number;
  significant: boolean;
  direction: "Increased" | "Decreased" | "Unchanged" | string;
}

export interface FriedmanRobustness {
  chi_square: number;
  df: number;
  p_value: number;
  significant: boolean;
  agrees_with_anova: boolean;
}

export interface PlainEnglishInterpretation {
  headline: string;
  preference: "higher" | "lower" | "neutral";
  overall_direction: "improvement" | "decline" | "no_change" | string;
  overall_gain: number;
  overall_gain_percent: number;
  summary: string;
  key_takeaways: string[];
}

export interface TrendPoint {
  period: PeriodKey;
  label: string;
  mean: number;
  ci_lower: number;
  ci_upper: number;
  sd: number;
}

export interface BoxplotItem {
  period: PeriodKey;
  stats: [number, number, number, number, number];
  outliers: number[];
}

export interface IndividualTrajectory {
  student_id: number;
  scores: [number, number, number];
}

export interface ChartsBlock {
  trend_series: TrendPoint[];
  boxplots: BoxplotItem[];
  individual_trajectories: IndividualTrajectory[];
}

export interface AnalysisResponse {
  subject_analyzed: string;
  subject_id: string;
  student_count: number;
  total_rows_before_filters: number;
  excluded_rows: number;
  alpha: number;
  filters_applied: FiltersApplied;
  descriptives: PeriodDescriptive[];
  assumptions: AssumptionsBlock;
  anova: AnovaBlock;
  corrected_results: CorrectedResultsBlock;
  partial_eta_squared: PartialEtaSquaredBlock;
  pairwise_comparisons: PairwiseComparison[];
  friedman_robustness: FriedmanRobustness;
  apa_report: string;
  plain_english_interpretation: PlainEnglishInterpretation;
  charts: ChartsBlock;
}

export interface FilterQueryState {
  exclude_zeros: boolean;
  exclude_outliers: boolean;
  school: string;
  sex: string;
  studytime: string;
  schoolsup: string;
  internet: string;
  alpha: number;
}

export const DEFAULT_FILTERS: FilterQueryState = {
  exclude_zeros: false,
  exclude_outliers: false,
  school: "",
  sex: "",
  studytime: "",
  schoolsup: "",
  internet: "",
  alpha: 0.05,
};

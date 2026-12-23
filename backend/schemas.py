"""Pydantic v2 response schemas for the Repeated Measures ANOVA backend."""

from __future__ import annotations

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


class HealthResponse(BaseModel):
    status: str = "ok"
    version: str = "1.0.0"


class SubjectInfo(BaseModel):
    id: str
    name: str
    filename: str
    total_rows: int
    description: str


class FilterOptions(BaseModel):
    school: List[str]
    sex: List[str]
    studytime: List[str]
    schoolsup: List[str]
    internet: List[str]


class SubjectsResponse(BaseModel):
    subjects: List[SubjectInfo]
    filter_options: FilterOptions


class FiltersApplied(BaseModel):
    incomplete_rows: int = 0
    exclude_zeros: bool = False
    exclude_outliers: bool = False
    school: Optional[str] = None
    sex: Optional[str] = None
    studytime: Optional[str] = None
    schoolsup: Optional[str] = None
    internet: Optional[str] = None


class PeriodDescriptive(BaseModel):
    period: Literal["G1", "G2", "G3"]
    label: str
    n: int
    mean: float
    sd: float
    se: float
    ci_lower: float
    ci_upper: float
    median: float
    q1: float
    q3: float
    iqr: float
    min: float
    max: float
    zeros_count: int


class QQPoint(BaseModel):
    theoretical: float
    sample: float


class NormalityPeriodResult(BaseModel):
    period: Literal["G1", "G2", "G3"]
    w_stat: float
    p_value: float
    is_normal: bool
    skewness: float
    kurtosis: float


class NormalityResult(BaseModel):
    test: str
    results: List[NormalityPeriodResult]
    all_normal: bool
    clt_robust: bool
    note: str
    qq_plots: Dict[str, List[QQPoint]]


class FlaggedOutlierRecord(BaseModel):
    student_id: int
    period: Literal["G1", "G2", "G3"]
    score: float
    reason: str
    severity: Literal["mild", "extreme", "zero_score"]
    g1: float
    g2: float
    g3: float


class OutliersResult(BaseModel):
    method: str
    total_flagged_students: int
    mild_iqr_count: int
    extreme_iqr_count: int
    zscore_count: int
    zero_score_students: int
    flagged_records: List[FlaggedOutlierRecord]


class SphericityResult(BaseModel):
    test: str
    w_stat: float
    chi_square: float
    df: int
    p_value: float
    sphericity_met: bool
    correction_required: bool
    note: str


class AssumptionsResult(BaseModel):
    normality: NormalityResult
    outliers: OutliersResult
    sphericity: SphericityResult


class AnovaResult(BaseModel):
    f_statistic: float
    df_between: int
    df_error: int
    p_value: float
    ss_between: float
    ss_subjects: float
    ss_error: float
    ss_total: float
    ms_between: float
    ms_error: float
    significant: bool


class EpsilonCorrection(BaseModel):
    epsilon: float
    df_between: float
    df_error: float
    p_value: float
    significant: bool


class CorrectedResults(BaseModel):
    correction_required: bool
    active_method: Literal["Greenhouse-Geisser", "Sphericity Assumed"]
    active_df_between: float
    active_df_error: float
    active_p_value: float
    active_significant: bool
    critical_f: float
    greenhouse_geisser: EpsilonCorrection
    huynh_feldt: EpsilonCorrection


class PartialEtaSquared(BaseModel):
    value: float
    generalized_eta_squared: float
    magnitude: Literal["Negligible", "Small", "Medium", "Large"]
    percent_variance_explained: float


class PairwiseComparison(BaseModel):
    pair: str
    from_period: Literal["G1", "G2", "G3"]
    to_period: Literal["G1", "G2", "G3"]
    mean_from: float
    mean_to: float
    mean_diff: float
    ci_lower: float
    ci_upper: float
    t_stat: float
    df: int
    p_raw: float
    p_bonferroni: float
    cohens_d: float
    significant: bool
    direction: Literal["Increased", "Decreased", "Unchanged"]


class FriedmanResult(BaseModel):
    chi_square: float
    df: int
    p_value: float
    significant: bool
    agrees_with_anova: bool


class PlainEnglishInterpretation(BaseModel):
    headline: str
    overall_direction: Literal["improvement", "decline", "no_change", "increase", "decrease"]
    preference: Literal["higher", "lower", "neutral"]
    overall_gain: float
    overall_gain_percent: float
    summary: str
    key_takeaways: List[str]


class TrendPoint(BaseModel):
    period: Literal["G1", "G2", "G3"]
    label: str
    mean: float
    ci_lower: float
    ci_upper: float
    sd: float


class BoxplotItem(BaseModel):
    period: Literal["G1", "G2", "G3"]
    stats: List[float] = Field(..., min_length=5, max_length=5)
    outliers: List[float]


class StudentTrajectory(BaseModel):
    student_id: int
    scores: List[float] = Field(..., min_length=3, max_length=3)


class ChartsPayload(BaseModel):
    trend_series: List[TrendPoint]
    boxplots: List[BoxplotItem]
    individual_trajectories: List[StudentTrajectory]


class AnalysisResponse(BaseModel):
    model_config = ConfigDict(ser_json_inf_nan="null")

    subject_analyzed: str
    subject_id: str
    student_count: int
    total_rows_before_filters: int
    excluded_rows: int
    alpha: float
    filters_applied: FiltersApplied
    descriptives: List[PeriodDescriptive]
    assumptions: AssumptionsResult
    anova: AnovaResult
    corrected_results: CorrectedResults
    partial_eta_squared: PartialEtaSquared
    pairwise_comparisons: List[PairwiseComparison]
    friedman_robustness: FriedmanResult
    apa_report: str
    plain_english_interpretation: PlainEnglishInterpretation
    charts: ChartsPayload

"""Pure-Python Repeated Measures ANOVA statistical engine (NumPy + SciPy)."""

from __future__ import annotations

import math
from typing import Dict, List, Literal, Tuple

import numpy as np
import pandas as pd
from scipy import stats

from schemas import (
    AnalysisResponse,
    AnovaResult,
    AssumptionsResult,
    BoxplotItem,
    ChartsPayload,
    CorrectedResults,
    EpsilonCorrection,
    FiltersApplied,
    FlaggedOutlierRecord,
    FriedmanResult,
    NormalityPeriodResult,
    NormalityResult,
    OutliersResult,
    PairwiseComparison,
    PartialEtaSquared,
    PeriodDescriptive,
    PlainEnglishInterpretation,
    QQPoint,
    SphericityResult,
    StudentTrajectory,
    TrendPoint,
)

PERIODS: Tuple[Literal["G1", "G2", "G3"], ...] = ("G1", "G2", "G3")
PERIOD_LABELS: Dict[str, str] = {
    "G1": "Period 1 (G1)",
    "G2": "Period 2 (G2)",
    "G3": "Final Grade (G3)",
}
MAX_QQ_POINTS = 120
MAX_TRAJECTORIES = 80


def _safe_float(value: float, default: float = 0.0) -> float:
    """Convert numeric scalar to a finite JSON-safe Python float."""
    try:
        f = float(value)
    except (TypeError, ValueError):
        return default
    if not math.isfinite(f):
        return default
    return f


def _fmt_apa_p(p: float) -> str:
    """Format a p-value in APA 7th edition style (omitting leading zero)."""
    p = _safe_float(p, 1.0)
    if p < 0.001:
        return "< .001"
    if p >= 0.9995:
        return "= 1.00"
    formatted = f"{p:.3f}"
    if formatted.startswith("0."):
        formatted = formatted[1:]
    return f"= {formatted}"


def _fmt_apa_stat(val: float, decimals: int = 2) -> str:
    return f"{_safe_float(val):.{decimals}f}"


def _fmt_apa_eta(val: float) -> str:
    formatted = f"{_safe_float(val):.3f}"
    if formatted.startswith("0."):
        return formatted[1:]
    return formatted


def _compute_descriptives(X: np.ndarray) -> List[PeriodDescriptive]:
    n = X.shape[0]
    t_crit = float(stats.t.ppf(0.975, df=n - 1)) if n > 1 else 0.0
    descriptives: List[PeriodDescriptive] = []

    for idx, period in enumerate(PERIODS):
        vals = X[:, idx]
        mean = _safe_float(np.mean(vals))
        sd = _safe_float(np.std(vals, ddof=1)) if n > 1 else 0.0
        se = _safe_float(sd / math.sqrt(n)) if n > 0 else 0.0
        ci_lower = _safe_float(mean - t_crit * se)
        ci_upper = _safe_float(mean + t_crit * se)
        q1, median, q3 = [float(q) for q in np.percentile(vals, [25, 50, 75])]
        iqr = _safe_float(q3 - q1)
        descriptives.append(
            PeriodDescriptive(
                period=period,
                label=PERIOD_LABELS[period],
                n=n,
                mean=round(mean, 4),
                sd=round(sd, 4),
                se=round(se, 4),
                ci_lower=round(ci_lower, 4),
                ci_upper=round(ci_upper, 4),
                median=round(median, 4),
                q1=round(q1, 4),
                q3=round(q3, 4),
                iqr=round(iqr, 4),
                min=round(_safe_float(np.min(vals)), 4),
                max=round(_safe_float(np.max(vals)), 4),
                zeros_count=int(np.sum(vals == 0.0)),
            )
        )
    return descriptives


def _compute_normality(X: np.ndarray, alpha: float) -> NormalityResult:
    n = X.shape[0]
    results: List[NormalityPeriodResult] = []
    qq_plots: Dict[str, List[QQPoint]] = {}

    for idx, period in enumerate(PERIODS):
        vals = X[:, idx]
        if float(np.ptp(vals)) <= 1e-12:
            w_stat, p_val, skewness, kurtosis = 1.0, 1.0, 0.0, 0.0
        else:
            shapiro_res = stats.shapiro(vals)
            w_stat = _safe_float(shapiro_res.statistic, 1.0)
            p_val = _safe_float(shapiro_res.pvalue, 1.0)
            skewness = _safe_float(stats.skew(vals, bias=False)) if n >= 3 else 0.0
            kurtosis = _safe_float(stats.kurtosis(vals, fisher=True, bias=False)) if n >= 4 else 0.0

        results.append(
            NormalityPeriodResult(
                period=period,
                w_stat=round(w_stat, 6),
                p_value=_safe_float(p_val),
                is_normal=bool(p_val > alpha),
                skewness=round(skewness, 4),
                kurtosis=round(kurtosis, 4),
            )
        )

        # Deterministic Q-Q coordinates capped at MAX_QQ_POINTS
        osm, osr = stats.probplot(vals, dist="norm", fit=False)
        if len(osm) > MAX_QQ_POINTS:
            indices = np.linspace(0, len(osm) - 1, MAX_QQ_POINTS, dtype=int)
            osm = osm[indices]
            osr = osr[indices]
        qq_plots[period] = [
            QQPoint(
                theoretical=round(_safe_float(t), 4),
                sample=round(_safe_float(s), 4),
            )
            for t, s in zip(osm, osr)
        ]

    all_normal = all(r.is_normal for r in results)
    clt_robust = bool(n >= 30)

    if all_normal:
        note = (
            f"Shapiro-Wilk tests indicate no significant departure from normality across G1, G2, and G3 "
            f"(all p > {alpha:.2f}; N = {n})."
        )
    elif clt_robust:
        note = (
            f"Shapiro-Wilk detects non-normality in one or more grading periods (common in discrete scores "
            f"at large N = {n}). By the Central Limit Theorem (N ≥ 30), Repeated Measures ANOVA remains robust; "
            f"results are cross-validated with the non-parametric Friedman test."
        )
    else:
        note = (
            f"Shapiro-Wilk indicates non-normality with a small sample (N = {n} < 30). "
            f"Interpret parametric F-test alongside the non-parametric Friedman test."
        )

    return NormalityResult(
        test="Shapiro-Wilk",
        results=results,
        all_normal=all_normal,
        clt_robust=clt_robust,
        note=note,
        qq_plots=qq_plots,
    )


def _compute_outliers(student_ids: np.ndarray, X: np.ndarray) -> OutliersResult:
    n = X.shape[0]
    mild_iqr_count = 0
    extreme_iqr_count = 0
    zscore_count = 0
    zero_students: set[int] = set()
    flagged_students: set[int] = set()
    records: List[FlaggedOutlierRecord] = []

    for idx, period in enumerate(PERIODS):
        vals = X[:, idx]
        q1, q3 = [float(q) for q in np.percentile(vals, [25, 75])]
        iqr = q3 - q1
        mean = float(np.mean(vals))
        sd = float(np.std(vals, ddof=1)) if n > 1 else 0.0

        for i in range(n):
            score = float(vals[i])
            sid = int(student_ids[i])
            is_zero = score == 0.0
            is_ext_iqr = iqr > 0 and (score < q1 - 3.0 * iqr or score > q3 + 3.0 * iqr)
            is_mild_iqr = (
                iqr > 0
                and (not is_ext_iqr)
                and (score < q1 - 1.5 * iqr or score > q3 + 1.5 * iqr)
            )
            is_z = sd > 0 and abs((score - mean) / sd) > 3.0

            if is_zero:
                zero_students.add(sid)
            if is_mild_iqr:
                mild_iqr_count += 1
            if is_ext_iqr:
                extreme_iqr_count += 1
            if is_z:
                zscore_count += 1

            if is_zero or is_ext_iqr or is_mild_iqr or is_z:
                flagged_students.add(sid)
                reasons: List[str] = []
                if is_zero:
                    reasons.append("Zero score")
                if is_ext_iqr:
                    reasons.append("Extreme IQR (>3.0×)")
                elif is_mild_iqr:
                    reasons.append("Mild IQR (>1.5×)")
                if is_z:
                    z_val = (score - mean) / sd
                    reasons.append(f"Z-score (z={z_val:+.2f})")

                severity: Literal["mild", "extreme", "zero_score"]
                if is_ext_iqr or is_z:
                    severity = "extreme"
                elif is_zero:
                    severity = "zero_score"
                else:
                    severity = "mild"

                records.append(
                    FlaggedOutlierRecord(
                        student_id=sid,
                        period=period,
                        score=round(score, 4),
                        reason="; ".join(reasons),
                        severity=severity,
                        g1=round(float(X[i, 0]), 4),
                        g2=round(float(X[i, 1]), 4),
                        g3=round(float(X[i, 2]), 4),
                    )
                )

    severity_rank = {"extreme": 0, "zero_score": 1, "mild": 2}
    records.sort(key=lambda r: (severity_rank[r.severity], r.student_id, r.period))

    return OutliersResult(
        method="Tukey IQR (1.5× mild / 3.0× extreme), Z-Score (|z| > 3), & Zero Scores",
        total_flagged_students=len(flagged_students),
        mild_iqr_count=mild_iqr_count,
        extreme_iqr_count=extreme_iqr_count,
        zscore_count=zscore_count,
        zero_score_students=len(zero_students),
        flagged_records=records,
    )


def _compute_sphericity_and_epsilons(
    X: np.ndarray, alpha: float
) -> Tuple[SphericityResult, float, float]:
    """Compute Mauchly's Test of Sphericity plus exact GG & HF epsilons."""
    n, k = X.shape
    p_dim = k - 1  # 2 for 3 time points
    S = np.cov(X, rowvar=False, ddof=1)

    # Orthonormal Helmert contrast matrix C (2x3)
    C = np.array(
        [
            [1.0 / math.sqrt(2.0), -1.0 / math.sqrt(2.0), 0.0],
            [1.0 / math.sqrt(6.0), 1.0 / math.sqrt(6.0), -2.0 / math.sqrt(6.0)],
        ],
        dtype=float,
    )
    S_c = C @ S @ C.T
    trace_sc = float(np.trace(S_c))
    det_sc = float(np.linalg.det(S_c))
    df_mauchly = p_dim * (p_dim + 1) // 2 - 1  # 2

    if trace_sc <= 1e-12:
        w_stat = 1.0
        chi2_stat = 0.0
        p_val = 1.0
    else:
        denom_w = (trace_sc / p_dim) ** p_dim
        raw_w = det_sc / denom_w if denom_w > 0 else 1.0
        w_stat = float(np.clip(raw_w, 1e-12, 1.0))
        f_corr = (2.0 * (p_dim**2) + p_dim + 2.0) / (6.0 * p_dim * (n - 1))
        chi2_stat = max(0.0, -(n - 1) * (1.0 - f_corr) * math.log(w_stat))
        p_val = _safe_float(stats.chi2.sf(chi2_stat, df_mauchly), 1.0)

    sphericity_met = bool(p_val > alpha)
    correction_required = not sphericity_met

    # Double-centered covariance matrix S_dc for Greenhouse-Geisser & Huynh-Feldt
    S_mean = float(np.mean(S))
    S_row = np.mean(S, axis=1, keepdims=True)
    S_col = np.mean(S, axis=0, keepdims=True)
    S_dc = S - S_row - S_col + S_mean
    tr_sdc = float(np.trace(S_dc))
    tr_sdc_sq = float(np.trace(S_dc @ S_dc))
    denom_gg = (k - 1) * tr_sdc_sq

    if denom_gg <= 1e-15:
        eps_gg = 1.0
        eps_hf = 1.0
    else:
        eps_gg = float(np.clip((tr_sdc**2) / denom_gg, 1.0 / (k - 1), 1.0))
        hf_denom = (k - 1) * (n - 1 - (k - 1) * eps_gg)
        if hf_denom <= 1e-12:
            eps_hf = 1.0
        else:
            raw_hf = (n * (k - 1) * eps_gg - 2.0) / hf_denom
            eps_hf = float(np.clip(raw_hf, eps_gg, 1.0))

    if sphericity_met:
        note = (
            f"Mauchly's test indicates that the assumption of sphericity has been met "
            f"(W = {w_stat:.4f}, χ²({df_mauchly}) = {chi2_stat:.2f}, p {_fmt_apa_p(p_val)}). "
            "Standard uncorrected Repeated Measures ANOVA degrees of freedom are used."
        )
    else:
        note = (
            f"Mauchly's test indicates that the assumption of sphericity has been violated "
            f"(W = {w_stat:.4f}, χ²({df_mauchly}) = {chi2_stat:.2f}, p {_fmt_apa_p(p_val)}). "
            f"Greenhouse-Geisser correction (ε = {eps_gg:.3f}) has been automatically activated."
        )

    sphericity = SphericityResult(
        test="Mauchly's Test of Sphericity",
        w_stat=round(_safe_float(w_stat), 6),
        chi_square=round(_safe_float(chi2_stat), 4),
        df=df_mauchly,
        p_value=_safe_float(p_val),
        sphericity_met=sphericity_met,
        correction_required=correction_required,
        note=note,
    )
    return sphericity, eps_gg, eps_hf


class UndefinedAnovaError(ValueError):
    """The repeated-measures F ratio cannot be evaluated."""


def _compute_anova(X: np.ndarray, alpha: float) -> AnovaResult:
    n, k = X.shape
    grand_mean = float(np.mean(X))
    col_means = np.mean(X, axis=0)
    row_means = np.mean(X, axis=1)

    ss_between = float(n * np.sum((col_means - grand_mean) ** 2))
    ss_subjects = float(k * np.sum((row_means - grand_mean) ** 2))
    ss_total = float(np.sum((X - grand_mean) ** 2))
    # Direct residuals avoid subtracting nearly equal sums of squares.
    residuals = X - row_means[:, None] - col_means + grand_mean
    ss_error = float(np.sum(residuals ** 2))

    df_between = k - 1
    df_error = (n - 1) * (k - 1)
    ms_between = ss_between / df_between
    ms_error = ss_error / df_error

    if ss_error <= np.finfo(float).eps ** 2 * max(ss_total, float(np.sum(X ** 2))) * 16:
        raise UndefinedAnovaError(
            "The repeated measures F ratio is undefined because residual variance is zero. "
            "All rows have the same pattern of change. Check the three measurement columns."
        )
    f_stat = ms_between / ms_error
    p_val = _safe_float(stats.f.sf(f_stat, df_between, df_error), 1.0)

    return AnovaResult(
        f_statistic=_safe_float(f_stat),
        df_between=df_between,
        df_error=df_error,
        p_value=_safe_float(p_val),
        ss_between=_safe_float(ss_between),
        ss_subjects=_safe_float(ss_subjects),
        ss_error=_safe_float(ss_error),
        ss_total=_safe_float(ss_total),
        ms_between=_safe_float(ms_between),
        ms_error=_safe_float(ms_error),
        significant=bool(p_val < alpha),
    )


def _compute_corrected_results(
    anova: AnovaResult,
    sphericity: SphericityResult,
    eps_gg: float,
    eps_hf: float,
    alpha: float,
) -> CorrectedResults:
    gg_df1 = anova.df_between * eps_gg
    gg_df2 = anova.df_error * eps_gg
    gg_p = _safe_float(stats.f.sf(anova.f_statistic, gg_df1, gg_df2), 1.0)

    hf_df1 = anova.df_between * eps_hf
    hf_df2 = anova.df_error * eps_hf
    hf_p = _safe_float(stats.f.sf(anova.f_statistic, hf_df1, hf_df2), 1.0)

    gg = EpsilonCorrection(
        epsilon=round(_safe_float(eps_gg), 6),
        df_between=round(_safe_float(gg_df1), 4),
        df_error=round(_safe_float(gg_df2), 4),
        p_value=_safe_float(gg_p),
        significant=bool(gg_p < alpha),
    )
    hf = EpsilonCorrection(
        epsilon=round(_safe_float(eps_hf), 6),
        df_between=round(_safe_float(hf_df1), 4),
        df_error=round(_safe_float(hf_df2), 4),
        p_value=_safe_float(hf_p),
        significant=bool(hf_p < alpha),
    )

    if sphericity.correction_required:
        active_method: Literal["Greenhouse-Geisser", "Sphericity Assumed"] = "Greenhouse-Geisser"
        active_df1 = gg_df1
        active_df2 = gg_df2
        active_p = gg.p_value
        active_sig = gg.significant
    else:
        active_method = "Sphericity Assumed"
        active_df1 = float(anova.df_between)
        active_df2 = float(anova.df_error)
        active_p = anova.p_value
        active_sig = anova.significant

    return CorrectedResults(
        correction_required=sphericity.correction_required,
        active_method=active_method,
        active_df_between=active_df1,
        active_df_error=active_df2,
        active_p_value=active_p,
        active_significant=active_sig,
        critical_f=float(stats.f.isf(alpha, active_df1, active_df2)),
        greenhouse_geisser=gg,
        huynh_feldt=hf,
    )


def _compute_effect_size(anova: AnovaResult) -> PartialEtaSquared:
    denom_partial = anova.ss_between + anova.ss_error
    eta_p2 = (anova.ss_between / denom_partial) if denom_partial > 0 else 0.0

    denom_gen = anova.ss_between + anova.ss_subjects + anova.ss_error
    eta_g2 = (anova.ss_between / denom_gen) if denom_gen > 0 else 0.0

    eta_p2 = float(np.clip(_safe_float(eta_p2), 0.0, 1.0))
    eta_g2 = float(np.clip(_safe_float(eta_g2), 0.0, 1.0))

    magnitude: Literal["Negligible", "Small", "Medium", "Large"]
    if eta_p2 < 0.01:
        magnitude = "Negligible"
    elif eta_p2 < 0.06:
        magnitude = "Small"
    elif eta_p2 < 0.14:
        magnitude = "Medium"
    else:
        magnitude = "Large"

    return PartialEtaSquared(
        value=round(eta_p2, 6),
        generalized_eta_squared=round(eta_g2, 6),
        magnitude=magnitude,
        percent_variance_explained=round(eta_p2 * 100.0, 2),
    )


def _compute_pairwise(X: np.ndarray, alpha: float) -> List[PairwiseComparison]:
    n = X.shape[0]
    df_pair = n - 1
    t_crit = float(stats.t.ppf(0.975, df=df_pair)) if df_pair > 0 else 0.0
    pairs: List[Tuple[int, int, Literal["G1", "G2", "G3"], Literal["G1", "G2", "G3"]]] = [
        (0, 1, "G1", "G2"),
        (1, 2, "G2", "G3"),
        (0, 2, "G1", "G3"),
    ]
    num_comparisons = len(pairs)
    comparisons: List[PairwiseComparison] = []

    for i_from, i_to, p_from, p_to in pairs:
        x_from = X[:, i_from]
        x_to = X[:, i_to]
        diff = x_to - x_from
        mean_from = float(np.mean(x_from))
        mean_to = float(np.mean(x_to))
        mean_diff = float(np.mean(diff))
        sd_diff = float(np.std(diff, ddof=1)) if n > 1 else 0.0
        se_diff = sd_diff / math.sqrt(n) if n > 0 else 0.0
        ci_lower = mean_diff - t_crit * se_diff
        ci_upper = mean_diff + t_crit * se_diff

        if sd_diff <= 1e-15:
            if abs(mean_diff) <= 1e-15:
                t_stat = 0.0
                p_raw = 1.0
                cohens_d = 0.0
            else:
                t_stat = math.copysign(1e12, mean_diff)
                p_raw = 0.0
                cohens_d = math.copysign(1e6, mean_diff)
        else:
            t_stat = mean_diff / se_diff
            p_raw = _safe_float(2.0 * stats.t.sf(abs(t_stat), df=df_pair), 1.0)
            cohens_d = mean_diff / sd_diff

        p_bonf = min(1.0, p_raw * num_comparisons)
        significant = bool(p_bonf < alpha)

        direction: Literal["Increased", "Decreased", "Unchanged"]
        if significant and mean_diff > 0:
            direction = "Increased"
        elif significant and mean_diff < 0:
            direction = "Decreased"
        else:
            direction = "Unchanged"

        comparisons.append(
            PairwiseComparison(
                pair=f"{p_from} vs {p_to}",
                from_period=p_from,
                to_period=p_to,
                mean_from=round(_safe_float(mean_from), 4),
                mean_to=round(_safe_float(mean_to), 4),
                mean_diff=round(_safe_float(mean_diff), 4),
                ci_lower=round(_safe_float(ci_lower), 4),
                ci_upper=round(_safe_float(ci_upper), 4),
                t_stat=round(_safe_float(t_stat), 4),
                df=df_pair,
                p_raw=_safe_float(p_raw),
                p_bonferroni=_safe_float(p_bonf),
                cohens_d=round(_safe_float(cohens_d), 4),
                significant=significant,
                direction=direction,
            )
        )
    return comparisons


def _compute_friedman(X: np.ndarray, alpha: float, anova_active_sig: bool) -> FriedmanResult:
    try:
        stat, p_val = stats.friedmanchisquare(X[:, 0], X[:, 1], X[:, 2])
        chi2 = _safe_float(stat, 0.0)
        p_clean = _safe_float(p_val, 1.0)
    except Exception:
        chi2 = 0.0
        p_clean = 1.0

    sig = bool(p_clean < alpha)
    return FriedmanResult(
        chi_square=round(chi2, 4),
        df=2,
        p_value=p_clean,
        significant=sig,
        agrees_with_anova=bool(sig == anova_active_sig),
    )


def _build_apa_report(
    subject_analyzed: str,
    n: int,
    descriptives: List[PeriodDescriptive],
    sphericity: SphericityResult,
    anova: AnovaResult,
    corrected: CorrectedResults,
    effect: PartialEtaSquared,
    pairwise: List[PairwiseComparison],
    friedman: FriedmanResult,
) -> str:
    d_g1, d_g2, d_g3 = descriptives[0], descriptives[1], descriptives[2]

    if sphericity.correction_required:
        spher_clause = (
            f"Mauchly's test indicated that the assumption of sphericity had been violated, "
            f"χ²({sphericity.df}) = {sphericity.chi_square:.2f}, p {_fmt_apa_p(sphericity.p_value)}; "
            f"therefore, degrees of freedom were corrected using Greenhouse-Geisser estimates of sphericity "
            f"(ε = {corrected.greenhouse_geisser.epsilon:.3f})."
        )
        df_str = f"{corrected.active_df_between:.2f}, {corrected.active_df_error:.2f}"
    else:
        spher_clause = (
            f"Mauchly's test indicated that the assumption of sphericity was met, "
            f"χ²({sphericity.df}) = {sphericity.chi_square:.2f}, p {_fmt_apa_p(sphericity.p_value)}."
        )
        df_str = f"{anova.df_between}, {anova.df_error}"

    if corrected.active_significant:
        main_effect = (
            f"Results showed a statistically significant effect of period on scores, "
            f"F({df_str}) = {anova.f_statistic:.2f}, p {_fmt_apa_p(corrected.active_p_value)}, "
            f"ηp² = {_fmt_apa_eta(effect.value)} ({effect.magnitude.lower()} effect size)."
        )
    else:
        main_effect = (
            f"Results showed no statistically significant effect of period on scores, "
            f"F({df_str}) = {anova.f_statistic:.2f}, p {_fmt_apa_p(corrected.active_p_value)}, "
            f"ηp² = {_fmt_apa_eta(effect.value)}."
        )

    means_clause = (
        f"Mean scores across the three periods were G1 (M = {d_g1.mean:.2f}, SD = {d_g1.sd:.2f}), "
        f"G2 (M = {d_g2.mean:.2f}, SD = {d_g2.sd:.2f}), and G3 (M = {d_g3.mean:.2f}, SD = {d_g3.sd:.2f})."
    )

    sig_pairs = [p for p in pairwise if p.significant]
    if sig_pairs:
        pair_bits = [
            (
                f"{p.from_period} to {p.to_period} "
                f"(ΔM = {p.mean_diff:+.2f}, p {_fmt_apa_p(p.p_bonferroni)}, d = {p.cohens_d:+.2f})"
            )
            for p in sig_pairs
        ]
        posthoc_clause = (
            "Bonferroni-adjusted pairwise comparisons revealed statistically significant differences for "
            + ", ".join(pair_bits)
            + "."
        )
    else:
        posthoc_clause = (
            "Bonferroni-adjusted pairwise comparisons did not reveal statistically significant "
            "differences between any pair of periods."
        )

    friedman_clause = (
        f"A non-parametric Friedman test {'corroborated' if friedman.agrees_with_anova else 'diverged from'} "
        f"the parametric conclusion, χ²({friedman.df}) = {friedman.chi_square:.2f}, p {_fmt_apa_p(friedman.p_value)}."
    )

    return (
        f"A one-way repeated measures ANOVA was conducted to evaluate changes in {subject_analyzed} "
        f"scores across three periods (G1, G2, and G3; N = {n}). "
        f"{spher_clause} {main_effect} {means_clause} {posthoc_clause} {friedman_clause}"
    )


def _build_plain_english(
    subject_analyzed: str,
    n: int,
    descriptives: List[PeriodDescriptive],
    outliers: OutliersResult,
    sphericity: SphericityResult,
    corrected: CorrectedResults,
    effect: PartialEtaSquared,
    pairwise: List[PairwiseComparison],
    friedman: FriedmanResult,
    preference: str,
) -> PlainEnglishInterpretation:
    g1, g2, g3 = descriptives[0], descriptives[1], descriptives[2]
    overall_gain = round(g3.mean - g1.mean, 4)
    overall_gain_pct = round((overall_gain / g1.mean * 100.0) if abs(g1.mean) > 1e-9 else 0.0, 2)

    endpoint = next(p for p in pairwise if p.from_period == "G1" and p.to_period == "G3")
    if endpoint.significant:
        rising = endpoint.mean_diff > 0
        if preference == "neutral":
            direction = "increase" if rising else "decrease"
        else:
            direction = "improvement" if rising == (preference == "higher") else "decline"
        headline = f"Significant G1 to G3 {direction} in {subject_analyzed} ({overall_gain:+.2f})"
    else:
        direction = "no_change"
        headline = ("Periods differ, but G1 and G3 show no significant difference"
                    if corrected.active_significant else "No significant difference between G1 and G3")
    summary = (
        f"Mean scores for {subject_analyzed} (N = {n}) were {g1.mean:.2f}, {g2.mean:.2f} and {g3.mean:.2f}. "
        f"The {corrected.active_method} ANOVA found "
        f"{'a' if corrected.active_significant else 'no'} significant difference across periods "
        f"(p {_fmt_apa_p(corrected.active_p_value)}). "
        f"The G1 to G3 comparison was {'significant' if endpoint.significant else 'not significant'} "
        f"after Bonferroni adjustment (Δ = {endpoint.mean_diff:+.2f}, p {_fmt_apa_p(endpoint.p_bonferroni)})."
    )
    if not friedman.agrees_with_anova:
        summary += " Friedman and ANOVA disagree. Interpret the result cautiously."

    sig_count = sum(1 for p in pairwise if p.significant)
    takeaways: List[str] = [
        (
            f"Overall G1 → G3 shift: {g1.mean:.2f} → {g3.mean:.2f} ({overall_gain:+.2f} points, "
            f"{overall_gain_pct:+.1f}%), with {sig_count} of 3 Bonferroni-adjusted pairwise steps statistically significant."
        ),
        (
            f"Effect magnitude is {effect.magnitude} (partial η² = {effect.value:.3f}), accounting for "
            f"{effect.percent_variance_explained:.2f}% of within-student error-adjusted score variance."
        ),
        (
            f"Sphericity was {'met' if sphericity.sphericity_met else 'violated'} (Mauchly W = {sphericity.w_stat:.3f}, "
            f"p {_fmt_apa_p(sphericity.p_value)}); {corrected.active_method} df is active and "
            f"the non-parametric Friedman test {'agrees' if friedman.agrees_with_anova else 'differs'} "
            f"(χ² = {friedman.chi_square:.2f}, p {_fmt_apa_p(friedman.p_value)})."
        ),
    ]
    if outliers.zero_score_students > 0:
        takeaways.append(
            f"Sensitivity flag: {outliers.zero_score_students} participant(s) have a 0 score in at least one period "
            f"({outliers.total_flagged_students} total flagged students)—use the sensitivity toggles to verify robustness."
        )
    else:
        takeaways.append(
            f"Data quality: No zero scores present in the active sample "
            f"({outliers.total_flagged_students} participant(s) flagged under IQR/Z-score diagnostics)."
        )

    return PlainEnglishInterpretation(
        headline=headline,
        overall_direction=direction,
        preference=preference,
        overall_gain=overall_gain,
        overall_gain_percent=overall_gain_pct,
        summary=summary,
        key_takeaways=takeaways,
    )


def _build_charts(
    student_ids: np.ndarray, X: np.ndarray, descriptives: List[PeriodDescriptive]
) -> ChartsPayload:
    trend_series = [
        TrendPoint(
            period=d.period,
            label=d.label,
            mean=d.mean,
            ci_lower=d.ci_lower,
            ci_upper=d.ci_upper,
            sd=d.sd,
        )
        for d in descriptives
    ]

    boxplots: List[BoxplotItem] = []
    for idx, period in enumerate(PERIODS):
        vals = X[:, idx]
        q1, med, q3 = [float(q) for q in np.percentile(vals, [25, 50, 75])]
        iqr = q3 - q1
        lower_fence = q1 - 1.5 * iqr
        upper_fence = q3 + 1.5 * iqr
        inliers = vals[(vals >= lower_fence) & (vals <= upper_fence)]
        if len(inliers) > 0:
            lower_whisker = float(np.min(inliers))
            upper_whisker = float(np.max(inliers))
        else:
            lower_whisker = float(np.min(vals))
            upper_whisker = float(np.max(vals))
        outlier_vals = sorted(
            round(_safe_float(v), 4)
            for v in vals[(vals < lower_fence) | (vals > upper_fence)]
        )
        boxplots.append(
            BoxplotItem(
                period=period,
                stats=[
                    round(_safe_float(lower_whisker), 4),
                    round(_safe_float(q1), 4),
                    round(_safe_float(med), 4),
                    round(_safe_float(q3), 4),
                    round(_safe_float(upper_whisker), 4),
                ],
                outliers=outlier_vals,
            )
        )

    n = X.shape[0]
    if n > MAX_TRAJECTORIES:
        sample_indices = np.linspace(0, n - 1, MAX_TRAJECTORIES, dtype=int)
    else:
        sample_indices = np.arange(n, dtype=int)

    trajectories = [
        StudentTrajectory(
            student_id=int(student_ids[i]),
            scores=[
                round(_safe_float(X[i, 0]), 4),
                round(_safe_float(X[i, 1]), 4),
                round(_safe_float(X[i, 2]), 4),
            ],
        )
        for i in sample_indices
    ]

    return ChartsPayload(
        trend_series=trend_series,
        boxplots=boxplots,
        individual_trajectories=trajectories,
    )


def run_repeated_measures_analysis(
    df: pd.DataFrame,
    *,
    subject_analyzed: str,
    subject_id: str,
    total_rows_before_filters: int,
    excluded_rows: int,
    filters_applied: FiltersApplied,
    alpha: float = 0.05,
    preference: str = "higher",
) -> AnalysisResponse:
    """Execute the full Repeated Measures ANOVA pipeline on a validated dataframe."""
    if len(df) < 3:
        raise ValueError("At least 3 students are required for Repeated Measures ANOVA.")

    student_ids = df["student_id"].to_numpy(dtype=int)
    X = df[["G1", "G2", "G3"]].to_numpy(dtype=float)
    n = int(X.shape[0])

    descriptives = _compute_descriptives(X)
    normality = _compute_normality(X, alpha=alpha)
    outliers = _compute_outliers(student_ids, X)
    sphericity, eps_gg, eps_hf = _compute_sphericity_and_epsilons(X, alpha=alpha)
    anova = _compute_anova(X, alpha=alpha)
    corrected = _compute_corrected_results(anova, sphericity, eps_gg, eps_hf, alpha=alpha)
    effect_size = _compute_effect_size(anova)
    pairwise = _compute_pairwise(X, alpha=alpha)
    friedman = _compute_friedman(X, alpha=alpha, anova_active_sig=corrected.active_significant)

    apa_report = _build_apa_report(
        subject_analyzed=subject_analyzed,
        n=n,
        descriptives=descriptives,
        sphericity=sphericity,
        anova=anova,
        corrected=corrected,
        effect=effect_size,
        pairwise=pairwise,
        friedman=friedman,
    )
    plain_english = _build_plain_english(
        preference=preference,
        subject_analyzed=subject_analyzed,
        n=n,
        descriptives=descriptives,
        outliers=outliers,
        sphericity=sphericity,
        corrected=corrected,
        effect=effect_size,
        pairwise=pairwise,
        friedman=friedman,
    )
    charts = _build_charts(student_ids, X, descriptives)

    return AnalysisResponse(
        subject_analyzed=subject_analyzed,
        subject_id=subject_id,
        student_count=n,
        total_rows_before_filters=total_rows_before_filters,
        excluded_rows=excluded_rows,
        alpha=round(_safe_float(alpha), 4),
        filters_applied=filters_applied,
        descriptives=descriptives,
        assumptions=AssumptionsResult(
            normality=normality,
            outliers=outliers,
            sphericity=sphericity,
        ),
        anova=anova,
        corrected_results=corrected,
        partial_eta_squared=effect_size,
        pairwise_comparisons=pairwise,
        friedman_robustness=friedman,
        apa_report=apa_report,
        plain_english_interpretation=plain_english,
        charts=charts,
    )

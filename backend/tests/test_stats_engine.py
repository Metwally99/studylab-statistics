"""Comprehensive unit & integration tests for the Repeated Measures ANOVA backend."""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient
from scipy import stats
from statsmodels.stats.anova import AnovaRM

# Ensure backend directory is importable regardless of pytest working directory
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from data_loader import apply_filters, load_preset_dataframe  # noqa: E402
from main import app  # noqa: E402
from stats_engine import run_repeated_measures_analysis  # noqa: E402

client = TestClient(app)

EXPECTED_TOP_LEVEL_KEYS = {
    "subject_analyzed",
    "subject_id",
    "student_count",
    "total_rows_before_filters",
    "excluded_rows",
    "alpha",
    "filters_applied",
    "descriptives",
    "assumptions",
    "anova",
    "corrected_results",
    "partial_eta_squared",
    "pairwise_comparisons",
    "friedman_robustness",
    "apa_report",
    "plain_english_interpretation",
    "charts",
}


def _assert_all_finite_json(obj) -> None:
    """Recursively verify there are no NaN or Inf values anywhere in a response payload."""
    if isinstance(obj, float):
        assert math.isfinite(obj), f"Non-finite float detected: {obj}"
    elif isinstance(obj, dict):
        for v in obj.values():
            _assert_all_finite_json(v)
    elif isinstance(obj, list):
        for item in obj:
            _assert_all_finite_json(item)


def _statsmodels_rm_anova(df: pd.DataFrame) -> tuple[float, float]:
    """Compute reference F-statistic and p-value using statsmodels AnovaRM."""
    long_df = df.melt(
        id_vars="student_id",
        value_vars=["G1", "G2", "G3"],
        var_name="period",
        value_name="score",
    )
    # Cast period to Python object dtype for pandas 3.x + patsy compatibility
    long_df["period"] = pd.Series(long_df["period"].tolist(), dtype=object)
    fit = AnovaRM(long_df, depvar="score", subject="student_id", within=["period"]).fit()
    f_val = float(fit.anova_table["F Value"].iloc[0])
    p_val = float(fit.anova_table["Pr > F"].iloc[0])
    return f_val, p_val


@pytest.mark.parametrize(
    ("subject_id", "exclude_zeros", "expected_n"),
    [
        ("portuguese", False, 649),
        ("portuguese", True, 633),
        ("mathematics", False, 395),
        ("mathematics", True, 357),
    ],
)
def test_exact_parity_with_statsmodels_anova_rm(
    subject_id: str, exclude_zeros: bool, expected_n: int
) -> None:
    """F-statistic and p-value must match statsmodels AnovaRM within 1e-6."""
    raw_df = load_preset_dataframe(subject_id)
    filtered_df, total_before, excluded, filters = apply_filters(
        raw_df, exclude_zeros=exclude_zeros
    )
    assert len(filtered_df) == expected_n

    result = run_repeated_measures_analysis(
        filtered_df,
        subject_analyzed=subject_id.title(),
        subject_id=subject_id,
        total_rows_before_filters=total_before,
        excluded_rows=excluded,
        filters_applied=filters,
        alpha=0.05,
    )

    sm_f, sm_p = _statsmodels_rm_anova(filtered_df)
    assert abs(result.anova.f_statistic - sm_f) < 1e-6
    assert abs(result.anova.p_value - sm_p) < 1e-6

    # Verify SS decomposition identity: SS_total = SS_between + SS_subjects + SS_error
    ss_sum = result.anova.ss_between + result.anova.ss_subjects + result.anova.ss_error
    assert abs(ss_sum - result.anova.ss_total) < 1e-2


def test_portuguese_full_statistical_diagnostics() -> None:
    """Verify Mauchly's W/chi2/p, GG/HF epsilons, partial eta^2, Bonferroni, Friedman, APA & interpretation."""
    raw_df = load_preset_dataframe("portuguese")
    filtered_df, total_before, excluded, filters = apply_filters(raw_df)
    res = run_repeated_measures_analysis(
        filtered_df,
        subject_analyzed="Portuguese",
        subject_id="portuguese",
        total_rows_before_filters=total_before,
        excluded_rows=excluded,
        filters_applied=filters,
        alpha=0.05,
    )

    # Descriptives benchmarks
    means = {d.period: d.mean for d in res.descriptives}
    assert abs(means["G1"] - 11.3991) < 1e-3
    assert abs(means["G2"] - 11.5701) < 1e-3
    assert abs(means["G3"] - 11.9060) < 1e-3

    # RM-ANOVA & partial eta^2 benchmarks
    assert abs(res.anova.f_statistic - 36.2869) < 1e-3
    assert abs(res.partial_eta_squared.value - 0.0530) < 1e-3
    assert res.partial_eta_squared.magnitude == "Small"
    assert res.partial_eta_squared.percent_variance_explained == pytest.approx(5.3, abs=0.05)

    # Mauchly's test & Greenhouse-Geisser active
    sph = res.assumptions.sphericity
    assert sph.df == 2
    assert 0.0 < sph.w_stat < 1.0
    assert abs(sph.w_stat - 0.8271) < 1e-3
    assert abs(sph.chi_square - 122.8137) < 1e-2
    assert sph.p_value < 0.001
    assert sph.sphericity_met is False
    assert sph.correction_required is True

    corr = res.corrected_results
    assert corr.active_method == "Greenhouse-Geisser"
    assert abs(corr.greenhouse_geisser.epsilon - 0.8526) < 1e-3
    assert corr.huynh_feldt.epsilon >= corr.greenhouse_geisser.epsilon
    assert corr.huynh_feldt.epsilon <= 1.0
    assert corr.active_significant is True

    # Bonferroni pairwise comparisons (all 3 significant positive gains)
    assert len(res.pairwise_comparisons) == 3
    for pair in res.pairwise_comparisons:
        assert pair.df == 648
        assert pair.p_bonferroni < 0.05
        assert pair.significant is True
        assert pair.direction == "Increased"
        assert pair.mean_diff > 0
        assert pair.ci_lower < pair.mean_diff < pair.ci_upper
        assert pair.p_bonferroni == pytest.approx(min(1.0, pair.p_raw * 3.0), rel=1e-6)

    # Cross-check Friedman test against scipy directly
    ref_chi2, ref_p = stats.friedmanchisquare(
        raw_df["G1"].to_numpy(), raw_df["G2"].to_numpy(), raw_df["G3"].to_numpy()
    )
    assert abs(res.friedman_robustness.chi_square - float(ref_chi2)) < 1e-3
    assert abs(res.friedman_robustness.p_value - float(ref_p)) < 1e-6
    assert res.friedman_robustness.df == 2
    assert res.friedman_robustness.significant is True
    assert res.friedman_robustness.agrees_with_anova is True

    # APA 7th report & plain-English interpretation
    assert "Greenhouse-Geisser" in res.apa_report
    assert "N = 649" in res.apa_report
    assert "ηp²" in res.apa_report
    assert res.plain_english_interpretation.overall_direction == "improvement"
    assert res.plain_english_interpretation.overall_gain > 0
    assert 3 <= len(res.plain_english_interpretation.key_takeaways) <= 5

    # Chart caps & Q-Q plot capping
    for period in ("G1", "G2", "G3"):
        assert len(res.assumptions.normality.qq_plots[period]) == 120
    assert len(res.charts.individual_trajectories) == 80
    assert len(res.charts.boxplots) == 3
    for bp in res.charts.boxplots:
        assert len(bp.stats) == 5
        assert bp.stats[0] <= bp.stats[1] <= bp.stats[2] <= bp.stats[3] <= bp.stats[4]


def test_portuguese_exclude_zeros_sensitivity_jump() -> None:
    """Excluding zero-score dropouts raises Portuguese F to ~104.14 and partial eta^2 to ~0.1415 (Large)."""
    resp = client.get("/api/analyze/preset/portuguese", params={"exclude_zeros": True})
    assert resp.status_code == 200
    data = resp.json()
    _assert_all_finite_json(data)

    assert data["student_count"] == 633
    assert data["total_rows_before_filters"] == 649
    assert data["excluded_rows"] == 16
    assert abs(data["anova"]["f_statistic"] - 104.1400) < 1e-2
    assert abs(data["partial_eta_squared"]["value"] - 0.1415) < 1e-3
    assert data["partial_eta_squared"]["magnitude"] == "Large"
    assert data["assumptions"]["outliers"]["zero_score_students"] == 0


def test_api_health_and_subjects() -> None:
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json() == {"status": "ok", "version": "1.0.0"}

    subjects = client.get("/api/subjects")
    assert subjects.status_code == 200
    payload = subjects.json()
    assert len(payload["subjects"]) == 2
    by_id = {s["id"]: s for s in payload["subjects"]}
    assert by_id["portuguese"]["total_rows"] == 649
    assert by_id["portuguese"]["filename"] == "student-por.csv"
    assert by_id["mathematics"]["total_rows"] == 395
    assert by_id["mathematics"]["filename"] == "student-mat.csv"
    assert payload["filter_options"] == {
        "school": ["GP", "MS"],
        "sex": ["F", "M"],
        "studytime": ["1", "2", "3", "4"],
        "schoolsup": ["yes", "no"],
        "internet": ["yes", "no"],
    }


def test_api_presets_filters_and_mathematics() -> None:
    # Default Portuguese response contract check
    resp_por = client.get("/api/analyze/preset/portuguese")
    assert resp_por.status_code == 200
    por_data = resp_por.json()
    assert set(por_data.keys()) == EXPECTED_TOP_LEVEL_KEYS
    _assert_all_finite_json(por_data)
    # Ensure strict standard JSON serialization (no NaN/Infinity tokens)
    json.dumps(por_data, allow_nan=False)

    # Exclude outliers toggle
    resp_no_out = client.get("/api/analyze/preset/portuguese", params={"exclude_outliers": True})
    assert resp_no_out.status_code == 200
    no_out_data = resp_no_out.json()
    assert no_out_data["student_count"] < 649
    assert no_out_data["filters_applied"]["exclude_outliers"] is True
    _assert_all_finite_json(no_out_data)

    # Cohort filters
    resp_cohort = client.get(
        "/api/analyze/preset/portuguese",
        params={"school": "GP", "sex": "F", "internet": "yes"},
    )
    assert resp_cohort.status_code == 200
    cohort_data = resp_cohort.json()
    assert 3 <= cohort_data["student_count"] < 649
    assert cohort_data["filters_applied"]["school"] == "GP"
    assert cohort_data["filters_applied"]["sex"] == "F"
    assert cohort_data["filters_applied"]["internet"] == "yes"
    _assert_all_finite_json(cohort_data)

    # Mathematics preset: verify downward trend is cleanly detected
    resp_mat = client.get("/api/analyze/preset/mathematics")
    assert resp_mat.status_code == 200
    mat_data = resp_mat.json()
    assert set(mat_data.keys()) == EXPECTED_TOP_LEVEL_KEYS
    assert mat_data["student_count"] == 395
    assert mat_data["plain_english_interpretation"]["overall_direction"] == "decline"
    assert mat_data["plain_english_interpretation"]["overall_gain"] < 0
    assert mat_data["assumptions"]["outliers"]["zero_score_students"] == 38
    _assert_all_finite_json(mat_data)

    # Unknown preset -> 404
    resp_404 = client.get("/api/analyze/preset/physics")
    assert resp_404.status_code == 404


def test_api_upload_comma_and_semicolon_and_errors() -> None:
    # 1. Comma-separated CSV with clear upward trend
    comma_csv = (
        "student_id,G1,G2,G3\n"
        "1,10,12,15\n"
        "2,11,13,16\n"
        "3,9,11,14\n"
        "4,12,14,17\n"
        "5,8,10,13\n"
        "6,13,14,18\n"
    )
    r_comma = client.post(
        "/api/analyze/upload",
        files={"file": ("biology_scores.csv", comma_csv.encode("utf-8"), "text/csv")},
        data={"subject_name": "Biology Cohort"},
    )
    assert r_comma.status_code == 200
    c_data = r_comma.json()
    assert set(c_data.keys()) == EXPECTED_TOP_LEVEL_KEYS
    assert c_data["subject_analyzed"] == "Biology Cohort"
    assert c_data["student_count"] == 6
    assert c_data["plain_english_interpretation"]["overall_direction"] == "improvement"
    _assert_all_finite_json(c_data)

    # 2. Semicolon-separated CSV with custom column names
    semi_csv = (
        "T1;T2;T3\n"
        "12;13;14\n"
        "14;15;17\n"
        "10;12;15\n"
        "11;12;14\n"
        "15;16;18\n"
    )
    r_semi = client.post(
        "/api/analyze/upload",
        files={"file": ("custom_semi.csv", semi_csv.encode("utf-8"), "text/csv")},
        data={"col_g1": "T1", "col_g2": "T2", "col_g3": "T3"},
    )
    assert r_semi.status_code == 200
    s_data = r_semi.json()
    assert s_data["student_count"] == 5
    assert s_data["subject_analyzed"] == "Custom Semi"
    _assert_all_finite_json(s_data)

    # 3. Invalid CSV — missing column -> 400
    missing_col_csv = "G1,G2\n10,12\n11,13\n12,14\n"
    r_missing = client.post(
        "/api/analyze/upload",
        files={"file": ("bad.csv", missing_col_csv.encode("utf-8"), "text/csv")},
    )
    assert r_missing.status_code == 400

    # 4. Invalid CSV — non-numeric grade value -> 400
    non_num_csv = "G1,G2,G3\n10,12,14\n11,abc,15\n12,13,16\n"
    r_non_num = client.post(
        "/api/analyze/upload",
        files={"file": ("non_num.csv", non_num_csv.encode("utf-8"), "text/csv")},
    )
    assert r_non_num.status_code == 400
    assert "non-numeric" in r_non_num.json()["detail"].lower()

    # 5. Invalid CSV — fewer than 3 students -> 400
    too_few_csv = "G1,G2,G3\n10,12,14\n11,13,15\n"
    r_few = client.post(
        "/api/analyze/upload",
        files={"file": ("few.csv", too_few_csv.encode("utf-8"), "text/csv")},
    )
    assert r_few.status_code == 400
    assert "at least 3" in r_few.json()["detail"].lower()

    # 6. Invalid CSV — empty file -> 400
    r_empty = client.post(
        "/api/analyze/upload",
        files={"file": ("empty.csv", b"", "text/csv")},
    )
    assert r_empty.status_code == 400


def test_middle_peak_is_not_endpoint_improvement():
    rows = "".join(f"{i},{10+i%3},{16+i%4},{10+i%3+(-1)**i+int(i==1)}\n" for i in range(1,21))
    response = client.post("/api/analyze/upload", files={"file": ("peak.csv", "student_id,G1,G2,G3\n"+rows)})
    data = response.json()
    assert data["corrected_results"]["active_significant"]
    assert not data["pairwise_comparisons"][-1]["significant"]
    assert data["plain_english_interpretation"]["overall_direction"] == "no_change"
    assert "Periods differ" in data["plain_english_interpretation"]["headline"]


@pytest.mark.parametrize("preference,expected", [("higher","decline"), ("lower","improvement"), ("neutral","decrease")])
def test_measure_preference(preference, expected):
    csv = "G1,G2,G3\n15,13,10\n14,11,9\n16,15,8\n14,12,8\n16,12,9\n13,11,9\n"
    response = client.post("/api/analyze/upload", data={"preference":preference}, files={"file": ("trial.csv",csv)})
    assert response.json()["plain_english_interpretation"]["overall_direction"] == expected


def test_incomplete_rows_are_accounted_for_before_zero_filter():
    csv = "G1,G2,G3\n10,11,12\n5,,8\n9,11,0\n11,14,13\n7,12,11\n8,10,11\n"
    response = client.post("/api/analyze/upload",data={"exclude_zeros":"true"},files={"file":("missing.csv",csv)})
    result = response.json()
    assert result["filters_applied"]["incomplete_rows"] == 1
    assert result["total_rows_before_filters"] == 6
    assert result["excluded_rows"] == 2
    assert result["student_count"] == 4


@pytest.mark.parametrize("alpha", [0.01, 0.05, 0.10])
@pytest.mark.parametrize("sample", ["portuguese", "placebo"])
def test_f_cutoff_uses_the_active_reference_distribution(alpha, sample):
    if sample == "portuguese":
        result = client.get("/api/analyze/preset/portuguese", params={"alpha": alpha}).json()
    else:
        csv = (BACKEND_DIR.parent / "sample_datasets" / "04_placebo_no_effect.csv").read_bytes()
        result = client.post("/api/analyze/upload", files={"file": ("placebo.csv", csv)},
                             data={"alpha": alpha, "col_g1":"week0", "col_g2":"week4", "col_g3":"week8"}).json()
    c = result["corrected_results"]
    observed = result["anova"]["f_statistic"]
    dfs = c["active_df_between"], c["active_df_error"]
    assert stats.f.sf(c["critical_f"], *dfs) == pytest.approx(alpha, abs=1e-10)
    assert stats.f.sf(observed, *dfs) == pytest.approx(c["active_p_value"], rel=1e-6)
    assert (observed > c["critical_f"]) == c["active_significant"]
    assert c["active_significant"] == (sample == "portuguese")


def test_parallel_changes_return_an_explanation_instead_of_artificial_f():
    csv = "G1,G2,G3\n1,2,3\n2,3,4\n3,4,5\n4,5,6\n"
    response = client.post("/api/analyze/upload", files={"file": ("parallel.csv", csv)})
    assert response.status_code == 422
    assert "residual variance is zero" in response.json()["detail"]

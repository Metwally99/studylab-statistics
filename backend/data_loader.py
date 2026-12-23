"""Dataset loading, caching, CSV delimiter auto-detection, and cohort/sensitivity filtering."""

from __future__ import annotations

import csv
import io
import os
import sys
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np
import pandas as pd
from fastapi import HTTPException

from schemas import FilterOptions, FiltersApplied, SubjectInfo


def _resolve_uci_data_dir() -> Path:
    """Resolve the UCI data directory across normal dev, Light bundle, and PyInstaller frozen modes."""
    env_override = os.environ.get("ANOVA_DATA_DIR")
    if env_override:
        return Path(env_override)
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return Path(sys._MEIPASS) / "data" / "uci_raw"
    return Path(__file__).resolve().parent.parent / "data" / "uci_raw"


PROJECT_ROOT = Path(__file__).resolve().parent.parent
UCI_DATA_DIR = _resolve_uci_data_dir()


@dataclass(frozen=True)
class PresetMeta:
    id: str
    name: str
    filename: str
    description: str


PRESETS: Dict[str, PresetMeta] = {
    "portuguese": PresetMeta(
        id="portuguese",
        name="Portuguese",
        filename="student-por.csv",
        description=(
            "UCI Student Performance — Portuguese Language course (649 secondary school "
            "students across 3 grading periods G1, G2, G3 on a 0–20 scale)."
        ),
    ),
    "mathematics": PresetMeta(
        id="mathematics",
        name="Mathematics",
        filename="student-mat.csv",
        description=(
            "UCI Student Performance — Mathematics course (395 secondary school "
            "students across 3 grading periods G1, G2, G3 on a 0–20 scale)."
        ),
    ),
}

DEFAULT_FILTER_OPTIONS = FilterOptions(
    school=["GP", "MS"],
    sex=["F", "M"],
    studytime=["1", "2", "3", "4"],
    schoolsup=["yes", "no"],
    internet=["yes", "no"],
)


@lru_cache(maxsize=4)
def load_preset_dataframe(subject_id: str) -> pd.DataFrame:
    """Load and cache a UCI preset CSV with synthesized 1-based student_id."""
    key = subject_id.strip().lower()
    if key not in PRESETS:
        raise HTTPException(
            status_code=404,
            detail=f"Unknown preset subject '{subject_id}'. Valid options: {', '.join(PRESETS.keys())}.",
        )

    meta = PRESETS[key]
    csv_path = UCI_DATA_DIR / meta.filename
    if not csv_path.exists():
        raise HTTPException(
            status_code=500,
            detail=f"Preset dataset file not found: {csv_path}",
        )

    df = pd.read_csv(csv_path, sep=";")
    df = df.copy()
    df.insert(0, "student_id", np.arange(1, len(df) + 1, dtype=int))
    for col in ("G1", "G2", "G3"):
        df[col] = pd.to_numeric(df[col], errors="raise").astype(float)
    return df


def get_subjects_catalog() -> Tuple[List[SubjectInfo], FilterOptions]:
    """Return preset metadata with exact row counts and cohort filter options."""
    subjects: List[SubjectInfo] = []
    for key, meta in PRESETS.items():
        df = load_preset_dataframe(key)
        subjects.append(
            SubjectInfo(
                id=meta.id,
                name=meta.name,
                filename=meta.filename,
                total_rows=int(len(df)),
                description=meta.description,
            )
        )
    return subjects, DEFAULT_FILTER_OPTIONS


def detect_delimiter(sample_text: str) -> str:
    """Auto-detect `;` vs `,` (or tab) delimiter on uploaded CSV text."""
    lines = [line for line in sample_text.splitlines() if line.strip()][:10]
    header_sample = "\n".join(lines)
    if not header_sample:
        return ","

    first_line = lines[0]
    semi_count = first_line.count(";")
    comma_count = first_line.count(",")

    try:
        dialect = csv.Sniffer().sniff(header_sample, delimiters=";,")
        if dialect.delimiter in (";", ","):
            return dialect.delimiter
    except csv.Error:
        pass

    return ";" if semi_count > comma_count else ","


def parse_uploaded_csv(
    raw_bytes: bytes,
    col_g1: str = "G1",
    col_g2: str = "G2",
    col_g3: str = "G3",
) -> pd.DataFrame:
    """Parse an uploaded CSV file, validate G1/G2/G3 numeric columns, and standardize columns."""
    if not raw_bytes or not raw_bytes.strip():
        raise HTTPException(status_code=400, detail="Uploaded CSV file is empty.")

    try:
        text = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        try:
            text = raw_bytes.decode("latin-1")
        except UnicodeDecodeError as exc:
            raise HTTPException(
                status_code=400, detail=f"Unable to decode uploaded CSV file: {exc}"
            ) from exc

    delimiter = detect_delimiter(text)
    try:
        df = pd.read_csv(io.StringIO(text), sep=delimiter)
    except Exception as exc:
        raise HTTPException(
            status_code=400, detail=f"Failed to parse CSV file: {exc}"
        ) from exc

    if df.empty or len(df.columns) < 3:
        raise HTTPException(
            status_code=400,
            detail="CSV must contain at least 3 columns representing the three grading periods.",
        )

    # Strip whitespace around column names
    df.columns = [str(c).strip() for c in df.columns]

    requested_cols = [col_g1.strip(), col_g2.strip(), col_g3.strip()]
    if len(set(requested_cols)) < 3:
        raise HTTPException(
            status_code=400,
            detail="Period columns (col_g1, col_g2, col_g3) must refer to three distinct columns.",
        )

    missing = [c for c in requested_cols if c not in df.columns]
    if missing:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Missing required column(s): {', '.join(missing)}. "
                f"Available columns: {', '.join(df.columns.tolist()[:20])}"
            ),
        )

    # Validate numeric values and drop/flag non-numeric rows cleanly
    clean_df = pd.DataFrame()
    if "student_id" in df.columns:
        sid_num = pd.to_numeric(df["student_id"], errors="coerce")
        if sid_num.notna().all():
            clean_df["student_id"] = sid_num.astype(int)
        else:
            clean_df["student_id"] = np.arange(1, len(df) + 1, dtype=int)
    else:
        clean_df["student_id"] = np.arange(1, len(df) + 1, dtype=int)

    for target, src in zip(("G1", "G2", "G3"), requested_cols):
        series = df[src]
        converted = pd.to_numeric(series, errors="coerce")
        non_null_original = series.notna() & (series.astype(str).str.strip() != "")
        invalid_mask = non_null_original & converted.isna()
        if invalid_mask.any():
            bad_examples = series[invalid_mask].astype(str).head(3).tolist()
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Column '{src}' contains non-numeric values (e.g., {', '.join(bad_examples)}). "
                    "All grade columns must be numeric."
                ),
            )
        if np.isinf(converted).any():
            raise HTTPException(status_code=400, detail=f"Column '{src}' contains infinite values.")
        clean_df[target] = converted.astype(float)

    # Drop rows with missing NaN scores in G1/G2/G3 (repeated measures requires complete cases)
    complete_df = clean_df.dropna(subset=["G1", "G2", "G3"]).reset_index(drop=True)
    if len(complete_df) < 3:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Insufficient complete student records ({len(complete_df)}). "
                "At least 3 students with numeric G1, G2, and G3 scores are required for Repeated Measures ANOVA."
            ),
        )

    complete_df.attrs["incomplete_rows"] = len(df) - len(complete_df)
    return complete_df


def apply_filters(
    df: pd.DataFrame,
    *,
    exclude_zeros: bool = False,
    exclude_outliers: bool = False,
    school: Optional[str] = None,
    sex: Optional[str] = None,
    studytime: Optional[str] = None,
    schoolsup: Optional[str] = None,
    internet: Optional[str] = None,
) -> Tuple[pd.DataFrame, int, int, FiltersApplied]:
    """Apply cohort filters and sensitivity exclusions cleanly.

    Returns:
        (filtered_df, total_rows_before_filters, excluded_rows, filters_applied)
    """
    total_before = int(len(df))
    working = df.copy()

    def _norm(val: Optional[str]) -> Optional[str]:
        if val is None:
            return None
        stripped = str(val).strip()
        if not stripped or stripped.lower() == "all":
            return None
        return stripped

    f_school = _norm(school)
    f_sex = _norm(sex)
    f_studytime = _norm(studytime)
    f_schoolsup = _norm(schoolsup)
    f_internet = _norm(internet)

    cohort_specs = [
        ("school", f_school),
        ("sex", f_sex),
        ("studytime", f_studytime),
        ("schoolsup", f_schoolsup),
        ("internet", f_internet),
    ]
    for col, val in cohort_specs:
        if val is not None and col in working.columns:
            working = working[working[col].astype(str).str.lower() == val.lower()]

    if exclude_zeros:
        non_zero_mask = (working["G1"] != 0) & (working["G2"] != 0) & (working["G3"] != 0)
        working = working[non_zero_mask]

    if exclude_outliers and len(working) >= 3:
        outlier_mask = np.zeros(len(working), dtype=bool)
        for col in ("G1", "G2", "G3"):
            vals = working[col].to_numpy(dtype=float)
            q1, q3 = np.percentile(vals, [25, 75])
            iqr = q3 - q1
            if iqr > 0:
                iqr_flag = (vals < q1 - 1.5 * iqr) | (vals > q3 + 1.5 * iqr)
            else:
                iqr_flag = np.zeros(len(vals), dtype=bool)
            sd = float(np.std(vals, ddof=1)) if len(vals) > 1 else 0.0
            if sd > 0:
                z_flag = np.abs((vals - float(np.mean(vals))) / sd) > 3.0
            else:
                z_flag = np.zeros(len(vals), dtype=bool)
            outlier_mask |= iqr_flag | z_flag
        working = working[~outlier_mask]

    working = working.reset_index(drop=True)
    if len(working) < 3:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Only {len(working)} student(s) remain after applying filters. "
                "At least 3 students are required for Repeated Measures ANOVA."
            ),
        )

    filters_applied = FiltersApplied(
        exclude_zeros=exclude_zeros,
        exclude_outliers=exclude_outliers,
        school=f_school,
        sex=f_sex,
        studytime=f_studytime,
        schoolsup=f_schoolsup,
        internet=f_internet,
    )
    excluded_rows = total_before - int(len(working))
    return working, total_before, excluded_rows, filters_applied

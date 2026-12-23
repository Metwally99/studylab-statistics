"""FastAPI application for the Repeated Measures ANOVA Student Learning Progress backend."""

from __future__ import annotations

from pathlib import Path
from typing import Optional, Literal

from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from data_loader import (
    PRESETS,
    apply_filters,
    get_subjects_catalog,
    load_preset_dataframe,
    parse_uploaded_csv,
)
from schemas import AnalysisResponse, HealthResponse, SubjectsResponse
from fastapi.responses import JSONResponse
from stats_engine import UndefinedAnovaError, run_repeated_measures_analysis

app = FastAPI(
    title="Student Learning Progress — Repeated Measures ANOVA API",
    version="1.0.0",
    description=(
        "Pure-Python FastAPI statistical engine for one-way Repeated Measures ANOVA "
        "across three grading periods (G1, G2, G3) with Mauchly's sphericity, "
        "Greenhouse-Geisser & Huynh-Feldt corrections, Bonferroni post-hoc tests, "
        "Friedman robustness verification, and APA 7th reporting."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(UndefinedAnovaError)
async def undefined_anova_handler(request, exc: UndefinedAnovaError):
    return JSONResponse(status_code=422, content={"detail": str(exc)})


def _validate_alpha(alpha: float) -> float:
    if not (0.0001 <= alpha <= 0.5):
        raise HTTPException(
            status_code=400,
            detail="Significance level alpha must be between 0.0001 and 0.5.",
        )
    return alpha


@app.get("/api/health", response_model=HealthResponse, tags=["System"])
def health_check() -> HealthResponse:
    return HealthResponse(status="ok", version="1.0.0")


@app.get("/api/subjects", response_model=SubjectsResponse, tags=["Datasets"])
def list_subjects() -> SubjectsResponse:
    subjects, filter_options = get_subjects_catalog()
    return SubjectsResponse(subjects=subjects, filter_options=filter_options)


@app.get("/api/analyze/preset/{subject}", response_model=AnalysisResponse, tags=["Analysis"])
def analyze_preset(
    subject: str,
    exclude_zeros: bool = Query(False, description="Exclude students with any 0 score in G1, G2, or G3"),
    exclude_outliers: bool = Query(False, description="Exclude students flagged as IQR (1.5x) or Z-score (|z|>3) outliers"),
    school: Optional[str] = Query(None, description="Filter by school (GP or MS)"),
    sex: Optional[str] = Query(None, description="Filter by sex (F or M)"),
    studytime: Optional[str] = Query(None, description="Filter by weekly study time bracket (1-4)"),
    schoolsup: Optional[str] = Query(None, description="Filter by extra educational support (yes or no)"),
    internet: Optional[str] = Query(None, description="Filter by home internet access (yes or no)"),
    alpha: float = Query(0.05, description="Significance level alpha (default 0.05)"),
) -> AnalysisResponse:
    alpha = _validate_alpha(alpha)
    key = subject.strip().lower()
    if key not in PRESETS:
        raise HTTPException(
            status_code=404,
            detail=f"Unknown preset subject '{subject}'. Use 'portuguese' or 'mathematics'.",
        )

    raw_df = load_preset_dataframe(key)
    filtered_df, total_before, excluded_rows, filters_applied = apply_filters(
        raw_df,
        exclude_zeros=exclude_zeros,
        exclude_outliers=exclude_outliers,
        school=school,
        sex=sex,
        studytime=studytime,
        schoolsup=schoolsup,
        internet=internet,
    )

    meta = PRESETS[key]
    return run_repeated_measures_analysis(
        filtered_df,
        subject_analyzed=meta.name,
        subject_id=meta.id,
        total_rows_before_filters=total_before,
        excluded_rows=excluded_rows,
        filters_applied=filters_applied,
        alpha=alpha,
    )


@app.post("/api/analyze/upload", response_model=AnalysisResponse, tags=["Analysis"])
async def analyze_upload(
    file: UploadFile = File(...),
    preference: Literal["higher", "lower", "neutral"] = Form("higher"),
    subject_name: str = Form(""),
    col_g1: str = Form("G1"),
    col_g2: str = Form("G2"),
    col_g3: str = Form("G3"),
    exclude_zeros: bool = Form(False),
    exclude_outliers: bool = Form(False),
    alpha: float = Form(0.05),
) -> AnalysisResponse:
    alpha = _validate_alpha(alpha)
    raw_bytes = await file.read()
    parsed_df = parse_uploaded_csv(
        raw_bytes,
        col_g1=col_g1,
        col_g2=col_g2,
        col_g3=col_g3,
    )

    filtered_df, total_before, excluded_rows, filters_applied = apply_filters(
        parsed_df,
        exclude_zeros=exclude_zeros,
        exclude_outliers=exclude_outliers,
    )

    filters_applied.incomplete_rows = parsed_df.attrs["incomplete_rows"]
    total_before += filters_applied.incomplete_rows
    excluded_rows += filters_applied.incomplete_rows
    display_name = subject_name.strip()
    if not display_name:
        filename = file.filename or "Uploaded Dataset"
        display_name = Path(filename).stem.replace("_", " ").replace("-", " ").title() or "Uploaded Dataset"

    return run_repeated_measures_analysis(
        filtered_df,
        subject_analyzed=display_name,
        subject_id="custom_upload",
        preference=preference,
        total_rows_before_filters=total_before,
        excluded_rows=excluded_rows,
        filters_applied=filters_applied,
        alpha=alpha,
    )

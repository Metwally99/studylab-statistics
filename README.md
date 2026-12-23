# StudyLab — Statistical computing and interactive analytics

**Full-stack source code · Python statistical engine · 3D visualizations**

![Interactive 3D bell curves](assets/bell-curves.png)

![StudyLab analytics dashboard](assets/dashboard.png)

Explore repeated-measures statistics through interactive visualizations, automated diagnostics and a reproducible statistical engine.

- [Full technical report](docs/Project_Report_Student_Learning_Progress_ANOVA.pdf)
- [Backend source and tests](backend/)
- [Frontend source](frontend/)
- [Sample datasets](sample_datasets/)

### Decision and post-hoc analysis

![F-distribution decision](assets/f-distribution.png)
![Bonferroni pairwise analysis](assets/pairwise.png)

---


## Student Learning Progress Over Time — Repeated Measures ANOVA

A full-stack statistical analytics application that evaluates within-subject student grade trajectories across three academic grading periods (**G1 → G2 → G3**) using a **100% pure-Python Repeated Measures ANOVA engine** (FastAPI + NumPy + SciPy — **no R, no SPSS**) paired with a **Dark Navy Engineering + Interactive 3D Shifting G1/G2/G3 Bell Curves + Technical Sans** Next.js + Apache ECharts + KaTeX analytics workbench.

---

## 1. Project Overview & UCI Dataset

Standard independent-samples ANOVA is invalid when the same students are measured repeatedly across time because within-student scores are correlated. This project implements a complete **one-way Repeated Measures ANOVA** pipeline on the **UCI Machine Learning Repository — Student Performance Dataset (Dataset ID 320)**, along with custom CSV upload support:

| Preset | Source File | Students (`N`) | Scale | Empirical Trend (`G1 → G2 → G3`) |
| :--- | :--- | :---: | :---: | :--- |
| **Portuguese** *(primary default)* | `data/uci_raw/student-por.csv` | `649` (`633` excl. zeros) | 0–20 | **Significant Improvement** (`11.40 → 11.57 → 11.91`; `F = 36.29`, `ηp² = 0.053` → `F = 104.14`, `ηp² = 0.1415` Large when excluding 16 zero-score dropouts) |
| **Mathematics** *(secondary)* | `data/uci_raw/student-mat.csv` | `395` (`357` excl. zeros) | 0–20 | **Significant Decline** (`10.91 → 10.71 → 10.42`; `F = 9.47`, driven by 38 `G3 = 0` dropouts; Friedman non-parametric check flags divergence) |

Both UCI files are semicolon-delimited (`;`) with 33 demographic/behavioral attributes (`school`, `sex`, `studytime`, `schoolsup`, `internet`, etc.) and three numeric grading periods (`G1`, `G2`, `G3`).

---

## 2. Statistical Engine Capabilities (Pure Python)

All 9 core statistical computations + robustness diagnostics are computed natively in `backend/stats_engine.py` using NumPy and SciPy, verified to `< 1e-6` numerical parity against `statsmodels.stats.anova.AnovaRM`:

1. **Period Descriptives (`G1`, `G2`, `G3`)**: `n`, mean, SD, SE, Student-*t* 95% confidence intervals, median, Q1, Q3, IQR, min/max, and zero-score counts.
2. **Normality Diagnostics**: Shapiro-Wilk (`W`, `p`), skewness, excess kurtosis, Central Limit Theorem robustness flag (`N ≥ 30`), and deterministic normal Q-Q plot coordinates (capped at 120 evenly sampled points).
3. **Outlier & Dropout Detection**: Tukey IQR (`1.5×` mild / `3.0×` extreme), Z-score (`|z| > 3`), and zero-score dropout flagging with per-student audit records and live sensitivity exclusion toggles.
4. **Mauchly's Test of Sphericity**: Exact orthonormal Helmert contrast covariance matrix `S_c = C S Cᵀ`, Mauchly's `W`, Bartlett-corrected `χ²(2)`, and `p`-value.
5. **Greenhouse-Geisser & Huynh-Feldt Corrections**: Exact double-centered covariance `ε_GG` and `ε_HF`, adjusted `df₁`/`df₂` and `p`-values, with automatic activation of Greenhouse-Geisser whenever sphericity is violated (`p ≤ α`).
6. **One-Way Within-Subjects RM-ANOVA**: Exact variance decomposition (`SS_between`, `SS_subjects`, `SS_error`, `SS_total`, `MS_between`, `MS_error`, `df`, `F`, `p`).
7. **Effect Size**: Partial Eta Squared (`ηp² = SS_between / (SS_between + SS_error)`), Generalized Eta Squared (`ηG²`), Cohen magnitude thresholds (`Negligible` / `Small` / `Medium` / `Large`), and `%` variance explained.
8. **Bonferroni Post-Hoc Pairwise Comparisons**: Paired *t*-tests for `G1 vs G2`, `G2 vs G3`, and `G1 vs G3` with 95% CI of mean difference, raw and Bonferroni-adjusted `p` (`min(1, 3p)`), paired Cohen's `d_z`, and direction badge.
9. **Non-Parametric Robustness & Publication Reporting**: Friedman `χ²(2)` cross-check (`agrees_with_anova`), auto-generated **APA 7th edition** paragraph (with 1-click Copy), executive plain-English summary, and live KaTeX formula substitution drawer.

---

## 3. Repository Structure

```text
.
├── README.md                                          # Project documentation & run guide
├── docs/Project_Report_Student_Learning_Progress_ANOVA.pdf # Full publication-grade project report
├── .gitignore
├── start_app.ps1                                      # 1-click PowerShell launcher (Windows)
├── start_app.bat                                      # 1-click Batch launcher (Windows)
├── data/
│   └── uci_raw/
│       ├── student-por.csv                            # UCI Portuguese grades (N = 649)
│       ├── student-mat.csv                            # UCI Mathematics grades (N = 395)
│       └── student.txt                                # UCI attribute codebook
├── backend/
│   ├── main.py                                        # FastAPI app & CORS routes
│   ├── schemas.py                                     # Pydantic v2 response contracts
│   ├── data_loader.py                                 # Preset caching, CSV sniffer, filtering
│   ├── stats_engine.py                                # Pure-Python RM-ANOVA math engine
│   ├── requirements.txt                               # Python dependencies
│   └── tests/
│       └── test_stats_engine.py                       # Pytest parity & API integration suite
└── frontend/
    ├── package.json                                   # Next.js 15, Tailwind, ECharts, KaTeX, Lucide
    ├── next.config.ts
    └── src/
        ├── app/                                       # App Router layout, page, print stylesheet
        ├── lib/                                       # Typed API client & formatters
        └── components/                                # 3D Bell-Curve background, Dark Navy UI, ECharts, KaTeX, tables, upload modal
```

---

## 4. Quick Start (1-Click Launch)

### Windows PowerShell (Recommended)
```powershell
.\start_app.ps1
```

### Windows Command Prompt / Double-Click
Double-click `start_app.bat` or run:
```cmd
start_app.bat
```

Both launchers automatically ensure frontend dependencies/build exist and open:
- **Analytics Dashboard**: `http://localhost:3000`
- **FastAPI Swagger UI**: `http://localhost:8000/docs`
- **API Health Check**: `http://localhost:8000/api/health`

---

## 5. Manual Setup & Run Commands

### Backend (FastAPI — Port 8000)
```powershell
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

### Frontend (Next.js — Port 3000)
```powershell
cd frontend
npm ci
npm run build
npm run start -- -p 3000
```
*(Optional: set `NEXT_PUBLIC_API_URL=http://localhost:8000` if hosting the backend on a custom origin.)*

---

## 6. REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health & version probe (`{"status": "ok", "version": "1.0.0"}`) |
| `GET` | `/api/subjects` | Lists UCI preset datasets (`portuguese`, `mathematics`) and cohort `filter_options` |
| `GET` | `/api/analyze/preset/{subject}` | Runs full RM-ANOVA on `portuguese` or `mathematics`. Supports query params: `exclude_zeros`, `exclude_outliers`, `school`, `sex`, `studytime`, `schoolsup`, `internet`, `alpha` |
| `POST` | `/api/analyze/upload` | Multipart CSV upload (`file`, `subject_name`, `col_g1`, `col_g2`, `col_g3`, `exclude_zeros`, `exclude_outliers`, `alpha`) with automatic `,` / `;` delimiter detection |

---

## 7. Testing & Verification

### Run Backend Pytest Suite (Numerical Parity + API Contract)
```powershell
cd backend
pytest -v
```
Expected: **21 tests passed** (verifying `< 1e-6` F/p parity against `statsmodels.stats.anova.AnovaRM`, Mauchly's sphericity, Greenhouse-Geisser/Huynh-Feldt corrections, partial `η²`, Bonferroni post-hoc tests, Friedman agreement, finite JSON safety, and CSV upload error handling).

### Verify Frontend TypeScript & Production Build
```powershell
cd frontend
npm run build
```
Expected: **0 TypeScript errors, 0 ESLint warnings**.



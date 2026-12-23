# Student Learning Progress Over Time

**MAT231 · One-way repeated measures ANOVA**

Do students’ mean grades change across three grading periods? This interactive dashboard follows the same students through G1, G2 and G3. It shows the statistical decision first, then lets you trace that decision back to the measurements, assumptions and calculations.

**Main finding.** Among 649 students in the Portuguese course, mean scores rose from 11.40 to 11.57 to 11.91 out of 20. The Greenhouse–Geisser corrected test found a period effect, *F*(1.71, 1104.96) = 36.29, *p* < .001, partial η² = .053. The adjusted G1–G3 comparison showed a mean increase of 0.51 points. These observations alone cannot establish what caused the change.

## What changed in this version

The existing dashboard, statistical engine, dataset presets, charts and 3D introduction remain in place. The updates put the repeated measures analysis at the center of the presentation.

| Area | What was added or improved |
| --- | --- |
| Opening and header | A shared title design, a three-curve mark and colors matching G1, G2 and G3. The title has more space above the opening visualization. |
| Hypothesis decision | A panel showing both hypotheses, the observed F, the critical F, the active degrees of freedom, α and the decision. |
| F distribution | An interactive chart highlights the rejection region. An arrow identifies an off-screen result. **Show full F range** reveals its actual position. |
| Worked analysis | Five calculation steps using the selected sample, an expandable explanation of the period sum of squares and an interactive variance breakdown. |
| Sensitivity analysis | Two trajectories share a scale. Select either sample to apply it to the dashboard. The comparison now follows the main analysis and post-hoc tests. |
| Interpretation | The app checks the adjusted G1–G3 contrast before claiming endpoint improvement or decline. It flags disagreement between ANOVA and Friedman. |
| CSV uploads | Column suggestions, higher-is-better, lower-is-better and neutral reporting options, plus a count of incomplete records. |
| Numerical safeguards | The app uses unrounded values for inference, calculates the critical F from the active degrees of freedom and explains when zero residual variance makes the F ratio undefined. |

## Run the dashboard

On Windows, open [Start-Dashboard.cmd](Start-Dashboard.cmd). It serves the bundled frontend and Python API together, selects an available local port between 8000 and 8020 and opens the browser. Keep the terminal open while using the app. Press **Ctrl+C** there to stop it.

If the Python dependencies are missing, run these commands from the extracted project folder in PowerShell.

```powershell
python -m pip install -r backend/requirements.txt
.\Start-Dashboard.cmd
```

The bundled frontend is in `frontend/out`. Node.js is needed to rebuild it after frontend edits. The launcher requires Python even when the frontend has already been built.

## Walk through the analysis

1. **Select Portuguese** and leave zero and outlier exclusions off. Verify that the sample size is 649 and α is .05.
2. **Read the decision.** The null hypothesis is μG1 = μG2 = μG3. The alternative is that at least one period mean differs. Compare the observed F with the critical F on the chart.
3. **Inspect the data.** Use the trajectory chart, boxplots, Q–Q plots, descriptive statistics and assumption checks. The opening bell curves are illustrative. Use the measured values and diagnostic plots for inference.
4. **Choose How was F calculated?** Inspect the ANOVA table, follow the five steps and open **Variance decomposition** to see how differences between students are separated from the residual.
5. **Check the paired comparisons.** A significant period effect tells you that the means are unequal. The Bonferroni-adjusted paired tests identify which differences are supported.
6. **Switch to Mathematics** and choose **Check zero scores**. Compare the two samples, then inspect the updated conclusion and APA-style report.

## How the repeated measures ANOVA works

Each row represents one student. The three grades in that row are related. The model separates stable differences between students from variation across periods. The analysis assumes that different students are independent.

### Worked example using the full Portuguese sample

| Source | Sum of squares | Uncorrected df | Mean square |
| --- | ---: | ---: | ---: |
| Grading period | 86.3308 | 2 | 43.1654 |
| Students | 15,606.2969 | 648 | 24.0838 |
| Residual error | 1,541.6692 | 1,296 | 1.1896 |
| Total | 17,234.2969 | 1,946 | — |

1. **Partition variation.** The period sum of squares equals the number of students times the sum of squared deviations of the three period means from the grand mean. The student sum of squares uses each student's mean and a multiplier of three. The residual is the remaining variation.
2. **Count degrees of freedom.** With 649 students and three periods, the period df is 3 − 1 = 2. The residual df is (649 − 1) × (3 − 1) = 1,296.
3. **Calculate mean squares.** Divide each sum of squares by its corresponding degrees of freedom.
4. **Calculate F.** Divide the period mean square by the residual mean square. Using unrounded values gives 43.16538 / 1.18956 ≈ **36.29**.
5. **Apply the correction and decide.** Mauchly’s test found evidence against sphericity, *W* = .8271, *p* < .001. Greenhouse–Geisser ε = .852593 changes the reference degrees of freedom to 1.71 and 1104.96. The F ratio stays the same. At α = .05, **36.29 exceeds 3.18**, so reject H₀.

**Effect size.** Partial η² = SS period / (SS period + SS error) ≈ .053. This is 5.3% of the combined period and residual variation. The denominator excludes stable differences between students.

### Which periods differ?

The change below is the later period mean minus the earlier period mean. Each adjusted p-value accounts for three paired comparisons.

| Comparison | Mean change | Bonferroni-adjusted p |
| --- | ---: | ---: |
| G1 → G2 | +0.1710 | .0100 |
| G2 → G3 | +0.3359 | < .001 |
| G1 → G3 | +0.5069 | < .001 |

All three comparisons are significant at α = .05. In a different dataset, a large G2 peak can produce a significant ANOVA even when G1 and G3 are nearly equal. The dashboard reports those two conclusions separately.

## Why zero scores matter

These results use the [UCI Student Performance data](https://archive.ics.uci.edu/dataset/320/student+performance) bundled in [data/uci_raw](data/uci_raw/). The following runs use α = .05 with no demographic or outlier filters. Excluding zeros removes a student's entire row if any of the three measurements is zero.

| Course and sample | N | G1 | G2 | G3 | G3 − G1 | F | ANOVA p | Friedman p |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Portuguese, all | 649 | 11.40 | 11.57 | 11.91 | +0.51 | 36.29 | < .001 | < .001 |
| Portuguese, no zeros | 633 | 11.52 | 11.76 | 12.19 | +0.67 | 104.14 | < .001 | < .001 |
| Mathematics, all | 395 | 10.91 | 10.71 | 10.42 | −0.49 | 9.47 | < .001 | .228 |
| Mathematics, no zeros | 357 | 11.27 | 11.36 | 11.52 | +0.25 | 7.19 | .0025 | .026 |

The direction reverses in Mathematics after 38 students are excluded. The full-sample ANOVA and Friedman test also disagree at α = .05. A zero score does not establish that a student withdrew. Exclusion changes who is represented and can introduce selection bias. Keep the full sample as the primary result unless there is an independent reason to exclude records.

## Analyze another CSV

Use **Upload Custom CSV**. The file needs three distinct numeric measurement columns and at least three complete rows after filtering. Use one row per person, keep the measurement order consistent and confirm the suggested column mapping.

```csv
student_id,G1,G2,G3
1,10,12,15
2,11,13,16
3,9,11,13
4,12,14,17
5,8,10,12
```

- Choose **Higher is better** for grades or strength, **Lower is better** for anxiety scores or reaction time, or neutral reporting when direction has no inherent meaning.
- Comma and semicolon delimiters are supported. Incomplete rows are counted separately from optional exclusions.
- The outlier filter excludes a row when any measurement falls outside the 1.5 × IQR fences or has an absolute z-score above 3, where those measures are defined.
- Try the [synthetic sample files](sample_datasets/). The placebo example demonstrates a non-significant result. The missing-quiz example demonstrates the exclusion of three incomplete rows.

## Controls and exports

| Key | Action |
| --- | --- |
| 1 / 2 | Select Portuguese or Mathematics |
| Z | Toggle zero exclusion for a preset |
| F | Toggle the live mathematical equations |
| V / Esc | Toggle or exit the 3D view |
| C | Copy the APA-style report |

**Download JSON** saves the current analysis. **Print / PDF** opens the browser print dialog. The interactive walkthrough is designed for the live dashboard.

## Implementation and verification

| File | Responsibility |
| --- | --- |
| [backend/data_loader.py](backend/data_loader.py) | Preset loading, CSV validation, complete cases and filters |
| [backend/stats_engine.py](backend/stats_engine.py) | NumPy and SciPy calculations, diagnostics, contrasts and generated conclusions |
| [backend/main.py](backend/main.py) | FastAPI routes for health, subjects, preset analysis and uploads |
| [frontend/src/app/page.tsx](frontend/src/app/page.tsx) | Dashboard layout, active sample, controls and exports |
| [HypothesisDecision.tsx](frontend/src/components/HypothesisDecision.tsx) | Decision panel and interactive F distribution |
| [StudyLab.tsx](frontend/src/components/StudyLab.tsx) | Calculation steps, variance decomposition and sensitivity analysis |
| [ProjectTitle.tsx](frontend/src/components/workbench/ProjectTitle.tsx) | Shared opening and dashboard title |
| [backend/tests/test_stats_engine.py](backend/tests/test_stats_engine.py) | Reference comparisons, API checks and regression tests |

The frontend uses Next.js, React, TypeScript, Tailwind CSS, ECharts and KaTeX. The Python backend uses FastAPI, pandas, NumPy and SciPy. The tests compare the uncorrected repeated measures ANOVA against Statsmodels and check the active F cutoff at three significance levels.

Run the backend tests from the project root.

```powershell
python -m pytest backend -q
```

To rebuild the bundled dashboard after editing the frontend, run the following in PowerShell.

```powershell
Set-Location frontend
npm.cmd ci
$env:STATIC_EXPORT = "true"
npm.cmd run build
Set-Location ..
.\Start-Dashboard.cmd
```

The tested version passed 21 backend tests and a production build. Browser checks covered both hypothesis decisions, the calculation walkthrough, sample switching, CSV uploads, the 3D view and responsive header layouts.


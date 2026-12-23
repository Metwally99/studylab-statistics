"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Gauge,
  ShieldAlert,
} from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatTermPopover } from "@/components/ui/StatTermPopover";
import { formatDf, formatNumber, formatPValue } from "@/lib/formatters";
import type { AnalysisResponse } from "@/lib/types";

interface AssumptionsDeckProps {
  data: AnalysisResponse;
}

export function AssumptionsDeck({ data }: AssumptionsDeckProps) {
  const { assumptions, corrected_results, friedman_robustness } = data;
  const { normality, sphericity, outliers } = assumptions;

  const ggActive = sphericity.correction_required;

  return (
    <section
      aria-label="Statistical Assumptions Diagnostics"
      className="grid grid-cols-1 gap-4 xl:grid-cols-3"
    >
      {/* 1. Normality & Friedman Robustness */}
      <SurfaceCard
        accent={normality.clt_robust || normality.all_normal ? "emerald" : "amber"}
        className="flex flex-col p-5"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <Gauge className="h-4 w-4 text-blue-400" />
              <h3 className="font-display text-sm font-bold text-slate-100 print:text-slate-950">
                Normality &amp; Robustness
              </h3>
              <StatTermPopover term="shapiro_wilk" />
            </div>
            <p className="mt-0.5 text-xs text-slate-400">{normality.test}</p>
          </div>

          <span
            className={`rounded-md border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
              normality.all_normal
                ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-300"
                : "border-amber-400/45 bg-amber-500/15 text-amber-300"
            }`}

          >
            {normality.all_normal ? "No departure detected" : "Non-normal scores"}
          </span>
        </div>

        <div className="mt-3.5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800/90 text-[10px] uppercase tracking-wider text-slate-400">
                <th className="py-1.5 pr-2">Period</th>
                <th className="py-1.5 px-2 text-right">W</th>
                <th className="py-1.5 px-2 text-right">
                  <span className="normal-case">p</span>-value
                </th>
                <th className="py-1.5 px-2 text-right">Skew</th>
                <th className="py-1.5 pl-2 text-right">Kurt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11.5px]">
              {normality.results.map((r) => (
                <tr key={r.period} className="hover:bg-slate-800/30">
                  <td className="py-2 pr-2 font-semibold text-blue-300 print:text-slate-900">
                    {r.period}
                  </td>
                  <td className="py-2 px-2 text-right text-slate-200">
                    {formatNumber(r.w_stat, 4)}
                  </td>
                  <td
                    className={`py-2 px-2 text-right font-semibold ${
                      r.is_normal ? "text-emerald-300" : "text-amber-300"
                    }`}
                  >
                    {formatPValue(r.p_value)}
                  </td>
                  <td className="py-2 px-2 text-right text-slate-300">
                    {formatNumber(r.skewness, 2)}
                  </td>
                  <td className="py-2 pl-2 text-right text-slate-300">
                    {formatNumber(r.kurtosis, 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-[11.5px] leading-relaxed text-slate-400">
          These tests examine individual periods. Compare ANOVA with the rank-based Friedman test below to see whether the conclusions agree.
        </p>

        {/* Friedman Non-Parametric Cross-Check */}
        <div className="mt-auto pt-3.5">
          <div
            className={`rounded-lg border p-3 ${
              friedman_robustness.agrees_with_anova
                ? "border-emerald-400/25 bg-emerald-950/20"
                : "border-amber-400/30 bg-amber-950/20"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`flex items-center text-xs font-semibold ${
                  friedman_robustness.agrees_with_anova
                    ? "text-emerald-200"
                    : "text-amber-200"
                }`}
              >
                Friedman Robustness Check
                <StatTermPopover term="friedman" />
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                  friedman_robustness.agrees_with_anova
                    ? "border-emerald-400/45 bg-emerald-500/20 text-emerald-200"
                    : "border-amber-400/45 bg-amber-500/20 text-amber-200"
                }`}
              >
                {friedman_robustness.agrees_with_anova ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" />
                    Agrees with ANOVA
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3 w-3" />
                    Diverges
                  </>
                )}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-slate-300">
              <span>
                χ²({formatDf(friedman_robustness.df)}) ={" "}
                <strong
                  className={
                    friedman_robustness.agrees_with_anova
                      ? "text-emerald-200"
                      : "text-amber-200"
                  }
                >
                  {formatNumber(friedman_robustness.chi_square, 2)}
                </strong>
              </span>
              <span>
                p{" "}
                <strong
                  className={
                    friedman_robustness.agrees_with_anova
                      ? "text-emerald-200"
                      : "text-amber-200"
                  }
                >
                  {formatPValue(friedman_robustness.p_value)}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </SurfaceCard>

      {/* 2. Mauchly's Sphericity Card */}
      <SurfaceCard
        accent={ggActive ? "amber" : "emerald"}
        className="flex flex-col p-5"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <Compass
                className={`h-4 w-4 ${ggActive ? "text-amber-400" : "text-emerald-400"}`}
              />
              <h3 className="font-display text-sm font-bold text-slate-100 print:text-slate-950">
                Mauchly’s Test of Sphericity
              </h3>
              <StatTermPopover term="sphericity" />
            </div>

          </div>

          <span
            className={`rounded-md border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
              ggActive
                ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                : "border-emerald-400/45 bg-emerald-500/15 text-emerald-200"
            }`}
          >
            {ggActive ? "Violated → GG Active" : "Met → Assumed"}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-lg border border-slate-800 bg-[#070C17]/80 p-3">
            <span className="text-[10px] uppercase tracking-wider text-slate-400">
              Mauchly&apos;s W
            </span>
            <p className="mt-1 font-mono text-lg font-bold text-slate-100 print:text-slate-950">
              {formatNumber(sphericity.w_stat, 4)}
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#070C17]/80 p-3">
            <span className="text-[10px] uppercase tracking-wider text-slate-400">
              Approx.{" "}
              <span className="normal-case">
                χ² (df={formatDf(sphericity.df)})
              </span>
            </span>
            <p className="mt-1 font-mono text-lg font-bold text-slate-100 print:text-slate-950">
              {formatNumber(sphericity.chi_square, 2)}
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#070C17]/80 p-3">
            <span className="text-[10px] uppercase tracking-wider text-slate-400">
              Sphericity <span className="normal-case">p</span>-value
            </span>
            <p
              className={`mt-1 font-mono text-lg font-bold ${
                ggActive ? "text-amber-300" : "text-emerald-300"
              }`}
            >
              {formatPValue(sphericity.p_value)}
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#070C17]/80 p-3">
            <span className="text-[10px] uppercase tracking-wider text-slate-400">
              Epsilon (GG / HF)
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-sky-300 print:text-slate-950">
              {formatNumber(corrected_results.greenhouse_geisser.epsilon, 3)}{" "}
              <span className="text-slate-500">/</span>{" "}
              {formatNumber(corrected_results.huynh_feldt.epsilon, 3)}
            </p>
          </div>
        </div>

        <div className="mt-auto pt-3.5">
          <div
            className={`rounded-lg border p-3 text-[11.5px] leading-relaxed ${
              ggActive
                ? "border-amber-400/30 bg-amber-950/20 text-amber-100/90"
                : "border-emerald-400/25 bg-emerald-950/20 text-emerald-100/90"
            }`}
          >
            <strong className="block text-xs">
              {ggActive
                ? "Auto-Applied: Greenhouse-Geisser Correction"
                : "Sphericity Assumption Satisfied"}
            </strong>
            <span className="mt-0.5 block text-slate-300">{sphericity.note}</span>
          </div>
        </div>
      </SurfaceCard>

      {/* 3. Outliers & Zero Scores Inspector */}
      <SurfaceCard
        accent={
          outliers.extreme_iqr_count > 0 || outliers.zero_score_students > 0
            ? "rose"
            : "default"
        }
        className="flex flex-col p-5"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-rose-400" />
              <h3 className="font-display text-sm font-bold text-slate-100 print:text-slate-950">
                Outliers &amp; Zero Scores
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">Outliers exceed the 1.5 × IQR fences or have |z| &gt; 3. Counts can overlap.</p>
          </div>

          <span className="rounded-md border border-rose-400/40 bg-rose-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-rose-200">
            {outliers.total_flagged_students} students flagged
          </span>
        </div>

        {/* Summary Metric Pills */}
        <div className="mt-3.5 grid grid-cols-4 gap-2 text-center">
          <div className="rounded-lg border border-amber-400/25 bg-[#070C17]/80 px-1.5 py-2">
            <div className="font-mono text-sm font-bold text-amber-300">
              {outliers.zero_score_students}
            </div>
            <div className="text-[10px] text-slate-400">Students with zeros</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#070C17]/80 px-1.5 py-2">
            <div className="font-mono text-sm font-bold text-slate-200">
              {outliers.mild_iqr_count}
            </div>
            <div className="text-[10px] text-slate-400">Mild IQR</div>
          </div>
          <div className="rounded-lg border border-rose-400/25 bg-[#070C17]/80 px-1.5 py-2">
            <div className="font-mono text-sm font-bold text-rose-300">
              {outliers.extreme_iqr_count}
            </div>
            <div className="text-[10px] text-slate-400">Extreme IQR</div>
          </div>
          <div className="rounded-lg border border-sky-400/25 bg-[#070C17]/80 px-1.5 py-2">
            <div className="font-mono text-sm font-bold text-sky-300">
              {outliers.zscore_count}
            </div>
            <div className="text-[10px] text-slate-400">|Z| &gt; 3</div>
          </div>
        </div>

        <details className="mt-3 print:hidden">
          <summary className="cursor-pointer text-xs font-semibold text-sky-200">Inspect flagged scores{outliers.flagged_records.length > 60 ? " (first 60)" : ""}</summary>
        <div className="mt-3 max-h-44 flex-1 overflow-y-auto rounded-lg border border-slate-800/90 bg-[#070C17]/75">
          {outliers.flagged_records.length === 0 ? (
            <div className="flex h-28 flex-col items-center justify-center gap-1 px-4 text-center text-xs text-slate-400">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>
                No anomalous scores or zero scores flagged in this cohort.
              </span>
            </div>
          ) : (
            <table className="w-full text-left text-[11px]">
              <thead className="sticky top-0 bg-[#0B1222] text-[10px] uppercase tracking-wider text-slate-400">
                <tr className="border-b border-slate-800">
                  <th className="px-2.5 py-1.5">ID</th>
                  <th className="px-2 py-1.5">Period</th>
                  <th className="px-2 py-1.5">G1/G2/G3</th>
                  <th className="px-2.5 py-1.5 text-right">Flag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {outliers.flagged_records.slice(0, 60).map((rec, i) => {
                  const sevLower = rec.severity.toLowerCase();
                  const isExtreme =
                    sevLower.includes("extreme") ||
                    sevLower.includes("zero") ||
                    rec.score === 0;
                  const sevLabel =
                    sevLower === "zero_score"
                      ? "Zero score"
                      : sevLower === "extreme"
                        ? "Extreme"
                        : sevLower === "mild"
                          ? "Mild"
                          : rec.severity.replace(/_/g, " ");
                  return (
                    <tr
                      key={`${rec.student_id}-${rec.period}-${i}`}
                      className="hover:bg-slate-800/35"
                    >
                      <td className="px-2.5 py-1.5 text-slate-300">
                        #{rec.student_id}
                      </td>
                      <td className="px-2 py-1.5 text-sky-200">
                        {rec.period} ({rec.score})
                      </td>
                      <td className="px-2 py-1.5 text-slate-400">
                        {rec.g1}/{rec.g2}/{rec.g3}
                      </td>
                      <td className="px-2.5 py-1.5 text-right">
                        <span
                          title={rec.reason}
                          className={`inline-block rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${
                            isExtreme
                              ? "bg-rose-500/20 text-rose-300"
                              : "bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {sevLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        </details>
      </SurfaceCard>
    </section>
  );
}

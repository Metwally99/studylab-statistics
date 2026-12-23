"use client";

import {
  Activity,
  BarChart3,
  TrendingDown,
  TrendingUp,
  Users,
  Minus,
} from "lucide-react";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { SurfaceCard, type SurfaceAccent } from "@/components/ui/SurfaceCard";
import { StatTermPopover } from "@/components/ui/StatTermPopover";
import { formatDf, formatNumber, formatPValue } from "@/lib/formatters";
import type { AnalysisResponse } from "@/lib/types";

interface KpiHeroGridProps {
  data: AnalysisResponse;
}

export function KpiHeroGrid({ data }: KpiHeroGridProps) {
  const {
    student_count,
    total_rows_before_filters,
    excluded_rows,
    anova,
    corrected_results,
    partial_eta_squared,
    plain_english_interpretation,
    descriptives,
  } = data;

  const ggActive = corrected_results.correction_required;
  const g1 = descriptives.find((d) => d.period === "G1");
  const g3 = descriptives.find((d) => d.period === "G3");

  const gain = plain_english_interpretation.overall_gain;
  const gainPct = plain_english_interpretation.overall_gain_percent;
  const isGain =
    plain_english_interpretation.overall_direction === "improvement";
  const isDecline =
    plain_english_interpretation.overall_direction === "decline";

  const gainAccent: SurfaceAccent = isGain
    ? "emerald"
    : isDecline
      ? "rose"
      : "default";
  const GainIcon = gain > 0 ? TrendingUp : gain < 0 ? TrendingDown : Minus;

  const magnitudeLower = partial_eta_squared.magnitude.toLowerCase();
  const magBadgeClass =
    magnitudeLower === "large"
      ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-300"
      : magnitudeLower === "medium"
        ? "border-sky-400/45 bg-sky-500/15 text-sky-300"
        : "border-slate-600/80 bg-slate-800/70 text-slate-300";

  return (
    <section
      aria-label="Key Statistical Indicators"
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* Card 1: Students Analyzed */}
      <SurfaceCard accent="blue" className="p-4">
        <div className="flex items-start justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {data.subject_id==="custom_upload"?"Complete cases (N)":"Students Analyzed (N)"}
          </span>
          <div className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-700/80 bg-[#070C17]/80 text-blue-400">
            <Users className="h-3.5 w-3.5" />
          </div>
        </div>

        <div className="mt-2.5 flex items-baseline gap-2">
          <AnimatedNumber
            value={student_count}
            decimals={0}
            className="font-mono text-3xl font-bold tracking-tight text-slate-50 print:text-slate-950"
          />
          <span className="font-mono text-xs text-slate-400">
            / {total_rows_before_filters}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-1 text-xs">
          <span className="truncate font-medium text-slate-300">
            {data.subject_analyzed}
          </span>
          <span
            className={`rounded-md border px-2 py-0.5 font-mono text-[10px] ${
              excluded_rows > 0
                ? "border-amber-400/40 bg-amber-500/10 text-amber-300"
                : "border-emerald-400/35 bg-emerald-500/10 text-emerald-300"
            }`}
          >
            {excluded_rows > 0 ? `${excluded_rows} excluded` : "Full cohort"}
          </span>
        </div>
      </SurfaceCard>

      {/* Card 2: Active RM-ANOVA Result */}
      <SurfaceCard accent={ggActive ? "amber" : "sky"} className="p-4">
        <div className="flex items-start justify-between">
          <span className="flex items-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Active RM-ANOVA F
            <StatTermPopover term="greenhouse_geisser" />
          </span>
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-md border border-slate-700/80 bg-[#070C17]/80 ${
              ggActive ? "text-amber-400" : "text-sky-400"
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
          </div>
        </div>

        <div className="mt-2.5 flex items-baseline gap-2">
          <AnimatedNumber
            value={anova.f_statistic}
            decimals={2}
            className="font-mono text-3xl font-bold tracking-tight text-slate-50 print:text-slate-950"
          />
          <span
            className={`font-mono text-xs font-semibold ${
              corrected_results.active_significant
                ? "text-emerald-300"
                : "text-slate-400"
            }`}
          >
            p {corrected_results.active_p_value >= 0.001 ? "= " : ""}{formatPValue(corrected_results.active_p_value)}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 text-xs">
          <span className="font-mono text-[11px] text-slate-400">
            df=({formatDf(corrected_results.active_df_between)},{" "}
            {formatDf(corrected_results.active_df_error)})
          </span>
          <span
            className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
              ggActive
                ? "border-amber-400/45 bg-amber-500/15 text-amber-300"
                : "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
            }`}
          >
            {ggActive ? "GG Active" : "Sphericity Met"}
          </span>
        </div>
      </SurfaceCard>

      {/* Card 3: Partial Eta Squared */}
      <SurfaceCard accent="sky" className="p-4">
        <div className="flex items-start justify-between">
          <span className="flex items-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Effect Size (<span className="normal-case">η<sub>p</sub>²</span>)
            <StatTermPopover term="partial_eta_squared" />
          </span>
          <div className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-700/80 bg-[#070C17]/80 text-sky-400">
            <BarChart3 className="h-3.5 w-3.5" />
          </div>
        </div>

        <div className="mt-2.5 flex items-baseline gap-2">
          <AnimatedNumber
            value={partial_eta_squared.value}
            decimals={3}
            className="font-mono text-3xl font-bold tracking-tight text-sky-200 print:text-slate-950"
          />
          <span
            className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${magBadgeClass}`}
          >
            {partial_eta_squared.magnitude}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            <strong className="font-mono text-slate-200">
              {formatNumber(partial_eta_squared.percent_variance_explained, 2)}%
            </strong>{" "}
            of within-student variance
          </span>
          <span className="font-mono text-[11px] text-slate-500">
            ηG²={formatNumber(partial_eta_squared.generalized_eta_squared, 3)}
          </span>
        </div>
      </SurfaceCard>

      {/* Card 4: Overall Learning Gain (G1 -> G3) */}
      <SurfaceCard accent={gainAccent} className="p-4">
        <div className="flex items-start justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Mean Change (G1 → G3)
          </span>
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-md border border-slate-700/80 bg-[#070C17]/80 ${
              isGain
                ? "text-emerald-400"
                : isDecline
                  ? "text-rose-400"
                  : "text-blue-400"
            }`}
          >
            <GainIcon className="h-3.5 w-3.5" />
          </div>
        </div>

        <div className="mt-2.5 flex items-baseline gap-2">
          <AnimatedNumber
            value={gain}
            decimals={2}
            signed
            className={`font-mono text-3xl font-bold tracking-tight print:text-slate-950 ${
              isGain
                ? "text-emerald-300"
                : isDecline
                  ? "text-rose-300"
                  : "text-blue-200"
            }`}
          />
          <span
            className={`font-mono text-xs font-semibold ${
              isGain
                ? "text-emerald-300/90"
                : isDecline
                  ? "text-rose-300/90"
                  : "text-slate-400"
            }`}
          >
            ({gainPct > 0 ? "+" : ""}
            {formatNumber(gainPct, 2)}%)
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono text-[11px]">
            Mean: {formatNumber(g1?.mean, 2)} → {formatNumber(g3?.mean, 2)}
          </span>
          <span className="text-[11px] text-slate-400">{data.subject_id === "custom_upload" ? "Original units" : "0–20 grade scale"}</span>
        </div>
      </SurfaceCard>
    </section>
  );
}

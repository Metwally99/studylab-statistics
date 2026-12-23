"use client";

import {
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Sigma,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { KatexFormula } from "@/components/ui/KatexFormula";
import { SurfaceCard, type SurfaceAccent } from "@/components/ui/SurfaceCard";
import { StatTermPopover } from "@/components/ui/StatTermPopover";
import {
  formatDf,
  formatNumber,
  formatPValueLatex,
} from "@/lib/formatters";
import type { AnalysisResponse } from "@/lib/types";

interface VerdictAndFormulaPanelProps {
  data: AnalysisResponse;
  showMathBreakdown: boolean;
  apaCopied: boolean;
  onCopyApa: () => void;
  onToggleMathBreakdown: () => void;
}

export function VerdictAndFormulaPanel({
  data,
  showMathBreakdown,
  apaCopied,
  onCopyApa,
  onToggleMathBreakdown,
}: VerdictAndFormulaPanelProps) {
  const {
    plain_english_interpretation: interp,
    apa_report,
    anova,
    corrected_results,
    partial_eta_squared,
    pairwise_comparisons,
    friedman_robustness,
    alpha,
  } = data;

  const isImprovement = interp.overall_direction === "improvement";
  const isDecline = interp.overall_direction === "decline";
  const verdictAccent: SurfaceAccent = isImprovement
    ? "emerald"
    : isDecline
      ? "rose"
      : "blue";

  const VerdictIcon = isImprovement
    ? TrendingUp
    : isDecline
      ? TrendingDown
      : AlertTriangle;

  const primaryPair =
    [...pairwise_comparisons].sort(
      (a, b) => Math.abs(b.mean_diff) - Math.abs(a.mean_diff)
    )[0] || pairwise_comparisons[0];

  const gg = corrected_results.greenhouse_geisser;
  const fStatTex = `F = \\frac{MS_{\\text{time}}}{MS_{\\text{error}}} = \\frac{SS_{\\text{time}} / df_1}{SS_{\\text{error}} / df_2} = \\frac{${formatNumber(anova.ss_between, 2)} / ${formatDf(anova.df_between)}}{${formatNumber(anova.ss_error, 2)} / ${formatDf(anova.df_error)}} = \\frac{${formatNumber(anova.ms_between, 2)}}{${formatNumber(anova.ms_error, 3)}} = ${formatNumber(anova.f_statistic, 2)}`;

  const etaTex = `\\eta_p^2 = \\frac{SS_{\\text{time}}}{SS_{\\text{time}} + SS_{\\text{error}}} = \\frac{${formatNumber(anova.ss_between, 2)}}{${formatNumber(anova.ss_between, 2)} + ${formatNumber(anova.ss_error, 2)}} = ${formatNumber(partial_eta_squared.value, 4)} \\;\\;(${formatNumber(partial_eta_squared.percent_variance_explained, 2)}\\%)`;

  const ggTex = `\\hat{\\varepsilon}_{GG} = ${formatNumber(gg.epsilon, 4)}, \\quad df_{1,GG} = ${formatNumber(gg.epsilon, 3)} \\times ${formatDf(anova.df_between)} = ${formatNumber(gg.df_between, 2)}, \\quad df_{2,GG} = ${formatNumber(gg.epsilon, 3)} \\times ${formatDf(anova.df_error)} = ${formatNumber(gg.df_error, 2)}, \\quad p_{GG} ${formatPValueLatex(gg.p_value)}`;

  const bonfAlpha = alpha / Math.max(pairwise_comparisons.length, 3);
  const bonfTex = primaryPair
    ? `\\alpha_{\\text{adj}} = \\frac{${alpha}}{${pairwise_comparisons.length || 3}} = ${bonfAlpha.toFixed(4)}, \\quad d_z(\\text{${primaryPair.pair}}) = \\frac{${primaryPair.mean_diff >= 0 ? "+" : ""}${formatNumber(primaryPair.mean_diff, 3)}}{s_D} = ${primaryPair.cohens_d >= 0 ? "+" : ""}${formatNumber(primaryPair.cohens_d, 3)}, \\quad p_{\\text{Bonf}} ${formatPValueLatex(primaryPair.p_bonferroni)}`
    : `\\alpha_{\\text{adj}} = \\frac{${alpha}}{3} = ${bonfAlpha.toFixed(4)}`;

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Interpretation */}
        <SurfaceCard accent={verdictAccent} className="p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                  isImprovement
                    ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
                    : isDecline
                      ? "border-rose-400/35 bg-rose-500/15 text-rose-300"
                      : "border-blue-400/35 bg-blue-500/15 text-blue-300"
                }`}
              >
                <VerdictIcon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Interpretation
                </p>
                <h2 className="font-display text-base font-bold text-slate-50 sm:text-lg print:text-slate-950">
                  {interp.headline}
                </h2>
              </div>
            </div>

            <div
              className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                friedman_robustness.agrees_with_anova
                  ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-400/45 bg-amber-500/15 text-amber-200"
              }`}
            >
              {friedman_robustness.agrees_with_anova ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              <span>
                Friedman{" "}
                {friedman_robustness.agrees_with_anova ? "agrees" : "differs"}
              </span>
              <StatTermPopover term="friedman" align="right" />
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-300 print:text-slate-700">
            {interp.summary}
          </p>

          <p className="mt-3 border-t border-slate-700/70 pt-3 text-xs leading-relaxed text-slate-300">
            {friedman_robustness.agrees_with_anova
              ? "The analysis compares the same students across periods. It cannot establish what caused any change."
              : "The rank-based Friedman test and ANOVA disagree. Check how zero scores affect the result before drawing conclusions."}
          </p>
        </SurfaceCard>

        {/* APA 7th Edition Report Card */}
        <SurfaceCard accent="blue" className="flex flex-col p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-400" />
              <h3 className="font-display text-sm font-semibold text-slate-100 print:text-slate-950">
                APA 7th Edition Statistical Report
              </h3>
            </div>

            <button
              type="button"
              onClick={onCopyApa}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors print:hidden ${
                apaCopied
                  ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                  : "border-blue-400/40 bg-blue-500/15 text-blue-200 hover:border-blue-300/65 hover:bg-blue-500/25"
              }`}
            >
              {apaCopied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy APA</span>
                  <kbd className="rounded border border-blue-400/35 bg-[#070C17]/80 px-1 py-0.5 font-mono text-[9px]">
                    C
                  </kbd>
                </>
              )}
            </button>
          </div>

          <blockquote className="mt-3 flex-1 rounded-lg border border-slate-700/80 bg-[#070C17]/85 p-4 font-serif text-[13.5px] leading-relaxed text-slate-200 print:border-slate-300 print:bg-slate-50 print:text-slate-900">
            {apa_report}
          </blockquote>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              Active test:{" "}
              <strong className="text-slate-200">
                {corrected_results.active_method}
              </strong>
            </span>
            <button
              type="button"
              onClick={onToggleMathBreakdown}
              className="inline-flex items-center gap-1 font-medium text-sky-400 hover:text-sky-300 print:hidden"
            >
              <Sigma className="h-3.5 w-3.5" />
              <span>
                {showMathBreakdown ? "Hide" : "Inspect"} formulas
              </span>
              {showMathBreakdown ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </SurfaceCard>
      </div>

      {/* Collapsible Live KaTeX Formula Substitution Drawer */}
      {showMathBreakdown && (
        <SurfaceCard accent="blue" className="overflow-hidden p-5">
          <div id="live-equations" className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-400/35 bg-blue-500/15 text-blue-300">
                <Sigma className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-slate-100 print:text-slate-950">
                  Formula reference
                </h3>
                <p className="text-xs text-slate-400">
                  {data.subject_analyzed} (N ={" "}
                  {data.student_count}) · Values shown are rounded
                </p>
              </div>
            </div>

            <span className="rounded-md border border-slate-700 bg-[#070C17] px-2.5 py-0.5 font-mono text-[11px] text-sky-300">
              α = {alpha}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {/* 1. Repeated Measures F-Statistic */}
            <div className="rounded-lg border border-slate-700/80 border-l-2 border-l-blue-400 bg-[#070C17]/85 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-300">
                  1. Repeated Measures F-Ratio
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  SS_total = {formatNumber(anova.ss_total, 2)}
                </span>
              </div>
              <div className="overflow-x-auto text-sm text-slate-100">
                <KatexFormula tex={fStatTex} displayMode />
              </div>
            </div>

            {/* 2. Partial Eta Squared */}
            <div className="rounded-lg border border-slate-700/80 border-l-2 border-l-sky-400 bg-[#070C17]/85 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-sky-300">
                  2. Partial Eta Squared Effect Size
                </span>
                <span className="font-mono text-[11px] text-sky-200">
                  {partial_eta_squared.magnitude} Effect
                </span>
              </div>
              <div className="overflow-x-auto text-sm text-slate-100">
                <KatexFormula tex={etaTex} displayMode />
              </div>
            </div>

            {/* 3. Greenhouse-Geisser Correction */}
            <div className="rounded-lg border border-slate-700/80 border-l-2 border-l-amber-400 bg-[#070C17]/85 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-300">
                  3. Greenhouse-Geisser Sphericity Correction
                </span>
                <span className="font-mono text-[11px] text-amber-200">
                  {corrected_results.correction_required
                    ? "Active Correction"
                    : "Diagnostic Reference"}
                </span>
              </div>
              <div className="overflow-x-auto text-sm text-slate-100">
                <KatexFormula tex={ggTex} displayMode />
              </div>
            </div>

            {/* 4. Bonferroni & Paired Cohen's d */}
            <div className="rounded-lg border border-slate-700/80 border-l-2 border-l-emerald-400 bg-[#070C17]/85 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-300">
                  4. Bonferroni Family-Wise Control &amp; Paired Cohen&apos;s d
                  <sub>z</sub>
                </span>
                <span className="font-mono text-[11px] text-emerald-200">
                  {primaryPair?.pair}
                </span>
              </div>
              <div className="overflow-x-auto text-sm text-slate-100">
                <KatexFormula tex={bonfTex} displayMode />
              </div>
            </div>
          </div>
        </SurfaceCard>
      )}
    </section>
  );
}

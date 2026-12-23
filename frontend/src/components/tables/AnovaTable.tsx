"use client";

import { Layers } from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatTermPopover } from "@/components/ui/StatTermPopover";
import { formatDf, formatNumber, formatPValue } from "@/lib/formatters";
import type { AnalysisResponse } from "@/lib/types";

interface AnovaTableProps {
  data: AnalysisResponse;
}

export function AnovaTable({ data }: AnovaTableProps) {
  const { anova, corrected_results, partial_eta_squared, alpha } = data;
  const ggActive = corrected_results.correction_required;
  const gg = corrected_results.greenhouse_geisser;
  const hf = corrected_results.huynh_feldt;

  return (
    <SurfaceCard accent={ggActive ? "amber" : "blue"} className="p-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-blue-400" />
          <h3 className="font-display text-sm font-bold text-slate-100 print:text-slate-950">
            Repeated Measures ANOVA Summary Table
          </h3>
          <StatTermPopover term="greenhouse_geisser" />
        </div>
        <span className="font-mono text-[11px] text-slate-400">
          Active Inference:{" "}
          <strong className={ggActive ? "text-amber-300" : "text-emerald-300"}>
            {corrected_results.active_method}
          </strong>{" "}
          (α = {alpha})
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[740px] text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-[10.5px] uppercase tracking-wider text-slate-400">
              <th className="py-2.5 pr-3">Source / Sphericity Method</th>
              <th className="px-3 py-2.5 text-right">SS</th>
              <th className="px-3 py-2.5 text-right">
                <span className="normal-case">df</span>
              </th>
              <th className="px-3 py-2.5 text-right">MS</th>
              <th className="px-3 py-2.5 text-right">F</th>
              <th className="px-3 py-2.5 text-right">
                <span className="normal-case">ε</span>
              </th>
              <th className="px-3 py-2.5 text-right">
                <span className="normal-case">p</span>-value
              </th>
              <th className="px-3 py-2.5 text-right">
                Partial <span className="normal-case">η<sub>p</sub>²</span>
              </th>
              <th className="py-2.5 pl-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono text-xs">
            {/* Uncorrected / Sphericity Assumed */}
            <tr
              className={
                !ggActive
                  ? "bg-emerald-500/[0.08] ring-1 ring-inset ring-emerald-400/35"
                  : "opacity-80 hover:bg-slate-800/30"
              }
            >
              <td className="py-3 pr-3 font-sans">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-100 print:text-slate-950">
                    Time (Sphericity Assumed)
                  </span>
                  {!ggActive && (
                    <span className="rounded-md border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 font-mono text-[9.5px] font-bold text-emerald-200">
                      ACTIVE
                    </span>
                  )}
                </div>
              </td>
              <td className="px-3 py-3 text-right text-slate-200">
                {formatNumber(anova.ss_between, 2)}
              </td>
              <td className="px-3 py-3 text-right text-slate-300">
                {formatDf(anova.df_between)}, {formatDf(anova.df_error)}
              </td>
              <td className="px-3 py-3 text-right text-slate-300">
                {formatNumber(anova.ms_between, 2)}
              </td>
              <td className="px-3 py-3 text-right font-bold text-blue-300 print:text-slate-950">
                {formatNumber(anova.f_statistic, 3)}
              </td>
              <td className="px-3 py-3 text-right text-slate-400">1.000</td>
              <td className="px-3 py-3 text-right font-semibold text-slate-100">
                {formatPValue(anova.p_value)}
              </td>
              <td className="px-3 py-3 text-right text-sky-300">
                {formatNumber(partial_eta_squared.value, 4)}
              </td>
              <td className="py-3 pl-3 text-right">
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                    anova.significant
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-slate-700/60 text-slate-300"
                  }`}
                >
                  {anova.significant ? "Significant" : "Not Sig."}
                </span>
              </td>
            </tr>

            {/* Greenhouse-Geisser */}
            <tr
              className={
                ggActive
                  ? "bg-amber-500/[0.09] ring-1 ring-inset ring-amber-400/45"
                  : "hover:bg-slate-800/30"
              }
            >
              <td className="py-3 pr-3 font-sans">
                <div className="flex items-center gap-2">
                  <span
                    className={`font-semibold ${
                      ggActive
                        ? "text-amber-200 print:text-slate-950"
                        : "text-slate-200"
                    }`}
                  >
                    Time (Greenhouse-Geisser)
                  </span>
                  {ggActive && (
                    <span className="rounded-md border border-amber-400/60 bg-amber-500/20 px-2 py-0.5 font-mono text-[9.5px] font-bold text-amber-200">
                      ACTIVE
                    </span>
                  )}
                </div>
              </td>
              <td className="px-3 py-3 text-right text-slate-200">
                {formatNumber(anova.ss_between, 2)}
              </td>
              <td className="px-3 py-3 text-right font-semibold text-amber-200 print:text-slate-900">
                {formatNumber(gg.df_between, 2)}, {formatNumber(gg.df_error, 2)}
              </td>
              <td className="px-3 py-3 text-right text-slate-300">
                {formatNumber(anova.ss_between / Math.max(gg.df_between, 1e-6), 2)}
              </td>
              <td className="px-3 py-3 text-right font-bold text-blue-300 print:text-slate-950">
                {formatNumber(anova.f_statistic, 3)}
              </td>
              <td className="px-3 py-3 text-right font-semibold text-amber-300">
                {formatNumber(gg.epsilon, 4)}
              </td>
              <td className="px-3 py-3 text-right font-bold text-slate-50 print:text-slate-950">
                {formatPValue(gg.p_value)}
              </td>
              <td className="px-3 py-3 text-right font-semibold text-sky-300">
                {formatNumber(partial_eta_squared.value, 4)}
              </td>
              <td className="py-3 pl-3 text-right">
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                    gg.significant
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-slate-700/60 text-slate-300"
                  }`}
                >
                  {gg.significant ? "Significant" : "Not Sig."}
                </span>
              </td>
            </tr>

            {/* Huynh-Feldt */}
            <tr className="hover:bg-slate-800/30">
              <td className="py-3 pr-3 font-sans font-medium text-slate-300">
                Time (Huynh-Feldt)
              </td>
              <td className="px-3 py-3 text-right text-slate-300">
                {formatNumber(anova.ss_between, 2)}
              </td>
              <td className="px-3 py-3 text-right text-slate-300">
                {formatNumber(hf.df_between, 2)}, {formatNumber(hf.df_error, 2)}
              </td>
              <td className="px-3 py-3 text-right text-slate-300">
                {formatNumber(anova.ss_between / Math.max(hf.df_between, 1e-6), 2)}
              </td>
              <td className="px-3 py-3 text-right text-blue-300/80">
                {formatNumber(anova.f_statistic, 3)}
              </td>
              <td className="px-3 py-3 text-right text-slate-300">
                {formatNumber(hf.epsilon, 4)}
              </td>
              <td className="px-3 py-3 text-right text-slate-200">
                {formatPValue(hf.p_value)}
              </td>
              <td className="px-3 py-3 text-right text-sky-300/80">
                {formatNumber(partial_eta_squared.value, 4)}
              </td>
              <td className="py-3 pl-3 text-right">
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                    hf.significant
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-slate-700/60 text-slate-300"
                  }`}
                >
                  {hf.significant ? "Significant" : "Not Sig."}
                </span>
              </td>
            </tr>

            {/* Error (Within-Subjects) */}
            <tr className="bg-[#070C17]/55 text-slate-400">
              <td className="py-2.5 pr-3 font-sans font-medium">
                Error (Within-Subjects Residual)
              </td>
              <td className="px-3 py-2.5 text-right">
                {formatNumber(anova.ss_error, 2)}
              </td>
              <td className="px-3 py-2.5 text-right">
                {formatDf(anova.df_error)}
              </td>
              <td className="px-3 py-2.5 text-right">
                {formatNumber(anova.ms_error, 3)}
              </td>
              <td className="px-3 py-2.5 text-right">—</td>
              <td className="px-3 py-2.5 text-right">—</td>
              <td className="px-3 py-2.5 text-right">—</td>
              <td className="px-3 py-2.5 text-right">—</td>
              <td className="py-2.5 pl-3 text-right text-[10px]">Residual</td>
            </tr>

            {/* Subjects (Between-Subjects) */}
            <tr className="bg-[#070C17]/55 text-slate-400">
              <td className="py-2.5 pr-3 font-sans font-medium">
                Subjects (Individual Baseline Variance)
              </td>
              <td className="px-3 py-2.5 text-right">
                {formatNumber(anova.ss_subjects, 2)}
              </td>
              <td className="px-3 py-2.5 text-right">
                {Math.max(0, data.student_count - 1)}
              </td>
              <td className="px-3 py-2.5 text-right">
                {formatNumber(
                  anova.ss_subjects / Math.max(1, data.student_count - 1),
                  2
                )}
              </td>
              <td className="px-3 py-2.5 text-right">—</td>
              <td className="px-3 py-2.5 text-right">—</td>
              <td className="px-3 py-2.5 text-right">—</td>
              <td className="px-3 py-2.5 text-right text-[11px] text-slate-500">
                —
              </td>
              <td className="py-2.5 pl-3 text-right text-[10px]">Subjects</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-400">
        Total SS = {formatNumber(anova.ss_total, 2)}. The seven steps use the original mean squares.
        Correcting both degrees of freedom scales both mean squares equally, so F stays the same.
      </p>
    </SurfaceCard>
  );
}

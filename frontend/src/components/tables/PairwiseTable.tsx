"use client";

import { ArrowDownRight, ArrowUpRight, GitCompare, Minus } from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatTermPopover } from "@/components/ui/StatTermPopover";
import {
  formatDf,
  formatNumber,
  formatPValue,
  formatSigned,
} from "@/lib/formatters";
import type { PairwiseComparison } from "@/lib/types";

interface PairwiseTableProps {
  comparisons: PairwiseComparison[];
  alpha: number;
}

export function PairwiseTable({ comparisons, alpha }: PairwiseTableProps) {
  return (
    <SurfaceCard accent="sky" className="p-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GitCompare className="h-4 w-4 text-sky-400" />
          <h3 className="font-display text-sm font-bold text-slate-100 print:text-slate-950">
            Post-Hoc Pairwise Comparisons (Bonferroni-Adjusted)
          </h3>
          <StatTermPopover term="bonferroni" />
        </div>
        <span className="flex items-center font-mono text-[11px] text-slate-400">
          3 paired t-tests · Family-wise α = {alpha}
          <StatTermPopover term="cohens_d" align="right" />
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[740px] text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-[10.5px] uppercase tracking-wider text-slate-400">
              <th className="py-2.5 pr-3">Comparison</th>
              <th className="px-3 py-2.5 text-right">Mean (From → To)</th>
              <th className="px-3 py-2.5 text-right">Mean Diff (Δ)</th>
              <th className="px-3 py-2.5 text-right">95% CI of Δ</th>
              <th className="px-3 py-2.5 text-right">
                <span className="normal-case">t (df)</span>
              </th>
              <th className="px-3 py-2.5 text-right">
                Raw <span className="normal-case">p</span>
              </th>
              <th className="px-3 py-2.5 text-right">
                Bonferroni <span className="normal-case">p</span>
              </th>
              <th className="px-3 py-2.5 text-right">
                Cohen&apos;s <span className="normal-case">d<sub>z</sub></span>
              </th>
              <th className="py-2.5 pl-3 text-right">Verdict</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono text-xs">
            {comparisons.map((row) => {
              const isGain = row.significant && row.mean_diff > 0;
              const isLoss = row.significant && row.mean_diff < 0;

              return (
                <tr
                  key={row.pair}
                  className="transition-colors hover:bg-slate-800/30"
                >
                  <td className="py-3 pr-3 font-sans font-semibold text-slate-100 print:text-slate-950">
                    {row.pair}
                  </td>
                  <td className="px-3 py-3 text-right text-slate-300">
                    {formatNumber(row.mean_from, 2)} →{" "}
                    {formatNumber(row.mean_to, 2)}
                  </td>
                  <td
                    className={`px-3 py-3 text-right font-bold ${
                      isGain
                        ? "text-sky-300"
                        : isLoss
                          ? "text-sky-300"
                          : "text-slate-300"
                    }`}
                  >
                    {formatSigned(row.mean_diff, 3)}
                  </td>
                  <td className="px-3 py-3 text-right text-slate-300">
                    [{formatSigned(row.ci_lower, 2)},{" "}
                    {formatSigned(row.ci_upper, 2)}]
                  </td>
                  <td className="px-3 py-3 text-right text-slate-200">
                    {formatNumber(row.t_stat, 2)}{" "}
                    <span className="text-slate-500">({formatDf(row.df)})</span>
                  </td>
                  <td className="px-3 py-3 text-right text-slate-400">
                    {formatPValue(row.p_raw)}
                  </td>
                  <td
                    className={`px-3 py-3 text-right font-bold ${
                      row.significant
                        ? "text-blue-300 print:text-slate-950"
                        : "text-slate-400"
                    }`}
                  >
                    {formatPValue(row.p_bonferroni)}
                  </td>
                  <td className="px-3 py-3 text-right text-sky-300">
                    {formatSigned(row.cohens_d, 3)}
                  </td>
                  <td className="py-3 pl-3 text-right font-sans">
                    {isGain ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-sky-200">
                        <ArrowUpRight className="h-3 w-3" />
                        Significant Increase
                      </span>
                    ) : isLoss ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-sky-200">
                        <ArrowDownRight className="h-3 w-3" />
                        Significant Decrease
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/70 px-2.5 py-0.5 text-[10.5px] font-medium text-slate-400">
                        <Minus className="h-3 w-3" />
                        No Sig. Change
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </SurfaceCard>
  );
}

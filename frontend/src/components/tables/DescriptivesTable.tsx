"use client";

import { Table2 } from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { formatNumber } from "@/lib/formatters";
import type { PeriodDescriptive } from "@/lib/types";

interface DescriptivesTableProps {
  descriptives: PeriodDescriptive[];
}

const PERIOD_BADGE: Record<string, string> = {
  G1: "border-blue-400/35 bg-blue-500/15 text-blue-300",
  G2: "border-sky-400/35 bg-sky-500/15 text-sky-300",
  G3: "border-emerald-400/35 bg-emerald-500/15 text-emerald-300",
};

export function DescriptivesTable({ descriptives }: DescriptivesTableProps) {
  return (
    <SurfaceCard accent="blue" className="p-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Table2 className="h-4 w-4 text-blue-400" />
          <h3 className="font-display text-sm font-bold text-slate-100 print:text-slate-950">
            Period Descriptive Statistics (G1, G2, G3)
          </h3>
        </div>
        <span className="font-mono text-[11px] text-slate-400">
          95% Confidence Intervals via Student&apos;s t
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-[10.5px] uppercase tracking-wider text-slate-400">
              <th className="py-2.5 pr-3">Period</th>
              <th className="px-3 py-2.5 text-right">N</th>
              <th className="px-3 py-2.5 text-right">
                Mean (<span className="normal-case">μ</span>)
              </th>
              <th className="px-3 py-2.5 text-right">
                SD (<span className="normal-case">σ</span>)
              </th>
              <th className="px-3 py-2.5 text-right">SE</th>
              <th className="px-3 py-2.5 text-right">95% CI</th>
              <th className="px-3 py-2.5 text-right">Median</th>
              <th className="px-3 py-2.5 text-right">IQR (Q1–Q3)</th>
              <th className="px-3 py-2.5 text-right">Min – Max</th>
              <th className="py-2.5 pl-3 text-right">Zeros</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono text-xs">
            {descriptives.map((row) => (
              <tr
                key={row.period}
                className="transition-colors hover:bg-slate-800/30"
              >
                <td className="py-3 pr-3 font-sans">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-xs font-bold print:border-slate-400 print:bg-transparent print:text-slate-900 ${
                        PERIOD_BADGE[row.period] ??
                        "border-blue-400/35 bg-blue-500/15 text-blue-300"
                      }`}
                    >
                      {row.period}
                    </span>
                    <span className="text-xs text-slate-300 print:text-slate-700">
                      {row.label}
                    </span>
                  </div>
                </td>
                <td className="px-3 py-3 text-right text-slate-300">{row.n}</td>
                <td className="px-3 py-3 text-right font-bold text-slate-50 print:text-slate-950">
                  {formatNumber(row.mean, 3)}
                </td>
                <td className="px-3 py-3 text-right text-slate-300">
                  {formatNumber(row.sd, 3)}
                </td>
                <td className="px-3 py-3 text-right text-slate-400">
                  {formatNumber(row.se, 3)}
                </td>
                <td className="px-3 py-3 text-right text-sky-200 print:text-slate-800">
                  [{formatNumber(row.ci_lower, 2)}, {formatNumber(row.ci_upper, 2)}]
                </td>
                <td className="px-3 py-3 text-right text-slate-200">
                  {formatNumber(row.median, 2)}
                </td>
                <td className="px-3 py-3 text-right text-slate-300">
                  {formatNumber(row.iqr, 2)}{" "}
                  <span className="text-slate-500">
                    ({formatNumber(row.q1, 1)}–{formatNumber(row.q3, 1)})
                  </span>
                </td>
                <td className="px-3 py-3 text-right text-slate-400">
                  {formatNumber(row.min, 1)} – {formatNumber(row.max, 1)}
                </td>
                <td className="py-3 pl-3 text-right">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                      row.zeros_count > 0
                        ? "bg-amber-500/15 text-amber-300"
                        : "bg-emerald-500/10 text-emerald-300"
                    }`}
                  >
                    {row.zeros_count}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SurfaceCard>
  );
}

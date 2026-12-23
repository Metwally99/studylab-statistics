"use client";

import { useMemo, useRef, useState } from "react";
import type { EChartsOption } from "echarts";
import { Activity, Download } from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { EChartWrapper, type EChartHandle } from "./EChartWrapper";
import { formatNumber, formatPValue } from "@/lib/formatters";
import type { NormalityDiagnostics, PeriodKey } from "@/lib/types";

interface QQPlotChartProps {
  normality: NormalityDiagnostics;
  subjectId: string;
  onExportSuccess?: (label: string) => void;
}

const PERIODS: PeriodKey[] = ["G1", "G2", "G3"];

const PERIOD_HEX: Record<PeriodKey, string> = {
  G1: "#60A5FA",
  G2: "#38BDF8",
  G3: "#34D399",
};

export function QQPlotChart({
  normality,
  subjectId,
  onExportSuccess,
}: QQPlotChartProps) {
  const chartRef = useRef<EChartHandle | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodKey>("G3");

  const periodStat = normality.results.find((r) => r.period === selectedPeriod);

  const option = useMemo<EChartsOption>(() => {
    const points = normality.qq_plots?.[selectedPeriod] ?? [];
    const scatterData = points.map((pt) => [pt.theoretical, pt.sample]);
    const dotColor = PERIOD_HEX[selectedPeriod];

    let refLine: Array<[number, number]> = [];
    if (points.length >= 2) {
      const sorted = [...points].sort((a, b) => a.theoretical - b.theoretical);
      const q1Idx = Math.floor(sorted.length * 0.25);
      const q3Idx = Math.min(
        sorted.length - 1,
        Math.floor(sorted.length * 0.75)
      );
      const p1 = sorted[q1Idx];
      const p2 = sorted[q3Idx];
      const dx = p2.theoretical - p1.theoretical;
      const slope = Math.abs(dx) > 1e-6 ? (p2.sample - p1.sample) / dx : 1;
      const intercept = p1.sample - slope * p1.theoretical;

      const xMin = sorted[0].theoretical;
      const xMax = sorted[sorted.length - 1].theoretical;
      refLine = [
        [xMin, slope * xMin + intercept],
        [xMax, slope * xMax + intercept],
      ];
    }

    return {
      backgroundColor: "transparent",
      animationDuration: 380,
      grid: {
        top: 26,
        right: 22,
        bottom: 42,
        left: 48,
      },
      tooltip: {
        trigger: "item",
        backgroundColor: "#0B1222",
        borderColor: "#334155",
        borderWidth: 1,
        textStyle: { color: "#E2E8F0", fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as { value?: number[]; seriesName?: string };
          if (!Array.isArray(p.value) || p.seriesName === "Normal Reference") {
            return "";
          }
          return `
            <div style="font-family: 'IBM Plex Mono', monospace; font-size: 11px;">
              <div style="color:${dotColor}; font-weight:700; margin-bottom:4px;">${selectedPeriod} Q-Q Quantile</div>
              <div>Theoretical z: <strong>${Number(p.value[0]).toFixed(3)}</strong></div>
              <div>Sample score: <strong>${Number(p.value[1]).toFixed(2)}</strong></div>
            </div>
          `;
        },
      },
      xAxis: {
        type: "value",
        name: "Theoretical Quantiles (z)",
        nameLocation: "middle",
        nameGap: 24,
        nameTextStyle: {
          color: "#94A3B8",
          fontFamily: "IBM Plex Mono, ui-monospace, monospace",
          fontSize: 11,
        },
        splitLine: {
          lineStyle: { color: "rgba(148, 163, 184, 0.12)", type: "dashed" },
        },
        axisLine: { lineStyle: { color: "rgba(148, 163, 184, 0.25)" } },
        axisLabel: {
          color: "#94A3B8",
          fontFamily: "IBM Plex Mono, ui-monospace, monospace",
          fontSize: 11,
        },
      },
      yAxis: {
        type: "value",
        name: "Sample Score",
        nameTextStyle: {
          color: "#94A3B8",
          fontFamily: "IBM Plex Mono, ui-monospace, monospace",
          fontSize: 11,
        },
        splitLine: {
          lineStyle: { color: "rgba(148, 163, 184, 0.12)", type: "dashed" },
        },
        axisLabel: {
          color: "#94A3B8",
          fontFamily: "IBM Plex Mono, ui-monospace, monospace",
          fontSize: 11,
        },
      },
      series: [
        {
          name: "Normal Reference",
          type: "line",
          data: refLine,
          symbol: "none",
          silent: true,
          lineStyle: {
            color: "#FBBF24",
            width: 1.6,
            type: "dashed",
            opacity: 0.85,
          },
        },
        {
          name: "Sample Quantiles",
          type: "scatter",
          data: scatterData,
          symbolSize: 6,
          itemStyle: {
            color: dotColor,
            borderColor: "#0B1222",
            borderWidth: 0.8,
          },
        },
      ],
    };
  }, [normality.qq_plots, selectedPeriod]);

  const handleExport = () => {
    const ok = chartRef.current?.exportPng(
      `${subjectId || "anova"}-qqplot-${selectedPeriod}.png`
    );
    if (ok) onExportSuccess?.(`${selectedPeriod} Q-Q plot PNG exported`);
  };

  return (
    <SurfaceCard accent="emerald" className="p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-400" />
            <h3 className="font-display text-sm font-bold text-slate-100 print:text-slate-950">
              Normality Q-Q Diagnostic
            </h3>
          </div>
          <p className="mt-0.5 font-mono text-[11px] text-slate-400">
            {periodStat
              ? `${selectedPeriod}: W = ${formatNumber(periodStat.w_stat, 4)} · p ${periodStat.p_value >= 0.001 ? "= " : ""}${formatPValue(periodStat.p_value)} · Skew = ${formatNumber(periodStat.skewness, 2)}`
              : "Sample vs theoretical Gaussian quantiles"}
          </p>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <div className="inline-flex rounded-lg border border-slate-700/80 bg-[#070C17] p-0.5">
            {PERIODS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedPeriod(p)}
                className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold transition-colors ${
                  selectedPeriod === p
                    ? "bg-blue-600/30 text-blue-200"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExport}
            title="Export PNG"
            aria-label="Export Q-Q plot as PNG"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-[#070C17]/80 px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span>PNG</span>
          </button>
        </div>
      </div>

      <EChartWrapper ref={chartRef} option={option} height={310} />
    </SurfaceCard>
  );
}

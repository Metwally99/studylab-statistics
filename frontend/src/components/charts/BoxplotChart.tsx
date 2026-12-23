"use client";

import { useMemo, useRef } from "react";
import type { EChartsOption } from "echarts";
import { BarChart3, Download } from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { EChartWrapper, type EChartHandle } from "./EChartWrapper";
import type { BoxplotItem } from "@/lib/types";

interface BoxplotChartProps {
  boxplots: BoxplotItem[];
  subjectId: string;
  onExportSuccess?: (label: string) => void;
}

export function BoxplotChart({
  boxplots,
  subjectId,
  onExportSuccess,
}: BoxplotChartProps) {
  const chartRef = useRef<EChartHandle | null>(null);

  const option = useMemo<EChartsOption>(() => {
    const categories = boxplots.map((b) => b.period);
    const boxColors = [
      { fill: "rgba(59, 130, 246, 0.18)", border: "#60A5FA" },
      { fill: "rgba(14, 165, 233, 0.18)", border: "#38BDF8" },
      { fill: "rgba(16, 185, 129, 0.18)", border: "#34D399" },
    ];
    const boxData = boxplots.map((b, idx) => ({
      value: b.stats,
      itemStyle: {
        color: boxColors[idx]?.fill ?? "rgba(59, 130, 246, 0.18)",
        borderColor: boxColors[idx]?.border ?? "#60A5FA",
        borderWidth: 2,
      },
    }));

    const outlierPoints: Array<[number, number]> = [];
    boxplots.forEach((b, idx) => {
      (b.outliers || []).forEach((val) => {
        outlierPoints.push([idx, val]);
      });
    });

    const allVals = [
      ...boxplots.flatMap((b) => b.stats),
      ...outlierPoints.map((pt) => pt[1]),
    ].filter((v) => Number.isFinite(v));
    const yMin = allVals.length ? Math.min(0, Math.floor(Math.min(...allVals))) : 0;
    const yMax = allVals.length ? Math.max(20, Math.ceil(Math.max(...allVals))) : 20;

    return {
      backgroundColor: "transparent",
      animationDuration: 420,
      grid: {
        top: 30,
        right: 22,
        bottom: 36,
        left: 46,
      },
      tooltip: {
        trigger: "item",
        backgroundColor: "#0B1222",
        borderColor: "#334155",
        borderWidth: 1,
        textStyle: {
          color: "#E2E8F0",
          fontSize: 12,
        },
        formatter: (params: unknown) => {
          const p = params as {
            seriesType?: string;
            value?: number[];
            dataIndex?: number;
          };
          if (p.seriesType === "scatter" && Array.isArray(p.value)) {
            const periodName = categories[p.value[0]] ?? "";
            return `
              <div style="font-family: 'IBM Plex Sans', system-ui, sans-serif;">
                <div style="font-weight: 700; color: #FB7185; margin-bottom: 4px;">${periodName} Outlier</div>
                <div style="font-family: 'IBM Plex Mono', monospace; font-size: 11px;">Score: <strong>${Number(p.value[1]).toFixed(2)}</strong></div>
              </div>
            `;
          }
          const idx = p.dataIndex ?? 0;
          const item = boxplots[idx];
          if (!item) return "";
          const [low, q1, med, q3, high] = item.stats;
          return `
            <div style="font-family: 'IBM Plex Sans', system-ui, sans-serif; min-width: 175px;">
              <div style="font-weight: 700; color: ${boxColors[idx]?.border ?? "#60A5FA"}; margin-bottom: 6px;">${item.period} Distribution</div>
              <div style="display:flex; justify-content:space-between; font-family: 'IBM Plex Mono', monospace; font-size: 11px;">
                <span style="color:#94A3B8;">Upper Whisker:</span><span>${high.toFixed(2)}</span>
              </div>
              <div style="display:flex; justify-content:space-between; font-family: 'IBM Plex Mono', monospace; font-size: 11px;">
                <span style="color:#94A3B8;">Q3 (75%):</span><span>${q3.toFixed(2)}</span>
              </div>
              <div style="display:flex; justify-content:space-between; font-family: 'IBM Plex Mono', monospace; font-size: 11px;">
                <span style="color:#E2E8F0;">Median:</span><strong style="color:#F8FAFC;">${med.toFixed(2)}</strong>
              </div>
              <div style="display:flex; justify-content:space-between; font-family: 'IBM Plex Mono', monospace; font-size: 11px;">
                <span style="color:#94A3B8;">Q1 (25%):</span><span>${q1.toFixed(2)}</span>
              </div>
              <div style="display:flex; justify-content:space-between; font-family: 'IBM Plex Mono', monospace; font-size: 11px;">
                <span style="color:#94A3B8;">Lower Whisker:</span><span>${low.toFixed(2)}</span>
              </div>
              <div style="display:flex; justify-content:space-between; font-family: 'IBM Plex Mono', monospace; font-size: 11px; margin-top:3px; border-top:1px solid #334155; padding-top:3px;">
                <span style="color:#FB7185;">Outliers:</span><span style="color:#FB7185;">${item.outliers.length}</span>
              </div>
            </div>
          `;
        },
      },
      xAxis: {
        type: "category",
        data: categories,
        axisLine: { lineStyle: { color: "rgba(148, 163, 184, 0.25)" } },
        axisTick: { show: false },
        axisLabel: {
          color: "#CBD5E1",
          fontFamily: "IBM Plex Mono, ui-monospace, monospace",
          fontSize: 12,
          fontWeight: 600,
        },
      },
      yAxis: {
        type: "value",
        min: yMin,
        max: yMax,
        name: "Score",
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
          name: "Score Distribution",
          type: "boxplot",
          data: boxData,
          boxWidth: [26, 50],
          emphasis: {
            itemStyle: {
              borderWidth: 2.5,
            },
          },
        },
        {
          name: "Outliers",
          type: "scatter",
          data: outlierPoints,
          symbolSize: 6.5,
          itemStyle: {
            color: "#FB7185",
            borderColor: "#0B1222",
            borderWidth: 1,
          },
        },
      ],
    };
  }, [boxplots]);

  const handleExport = () => {
    const ok = chartRef.current?.exportPng(
      `${subjectId || "anova"}-boxplot-chart.png`
    );
    if (ok) onExportSuccess?.("Distribution boxplot PNG exported");
  };

  return (
    <SurfaceCard accent="sky" className="p-5">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-sky-400" />
            <h3 className="font-display text-sm font-bold text-slate-100 print:text-slate-950">
              Grade Distribution Boxplot
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Median, quartiles and outliers by period
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          title="Export PNG"
          aria-label="Export boxplot chart as PNG"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-[#070C17]/80 px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-slate-100 print:hidden"
        >
          <Download className="h-3.5 w-3.5" />
          <span>PNG</span>
        </button>
      </div>

      <EChartWrapper ref={chartRef} option={option} height={310} />
    </SurfaceCard>
  );
}

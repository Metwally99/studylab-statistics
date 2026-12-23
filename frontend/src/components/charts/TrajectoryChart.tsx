"use client";

import { useMemo, useRef, useState } from "react";
import type { EChartsOption, SeriesOption } from "echarts";
import { Download, Eye, EyeOff, TrendingUp } from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { EChartWrapper, type EChartHandle } from "./EChartWrapper";
import type { IndividualTrajectory, TrendPoint } from "@/lib/types";

interface TrajectoryChartProps {
  trendSeries: TrendPoint[];
  individualTrajectories: IndividualTrajectory[];
  overallDirection: string;
  subjectId: string;
  onExportSuccess?: (label: string) => void;
}

export function TrajectoryChart({
  trendSeries,
  individualTrajectories,
  overallDirection,
  subjectId,
  onExportSuccess,
}: TrajectoryChartProps) {
  const chartRef = useRef<EChartHandle | null>(null);
  const [showIndividual, setShowIndividual] = useState(false);

  const isDecline = overallDirection === "decline";
  const primaryHex = isDecline ? "#FB7185" : "#60A5FA";
  const capHex = isDecline ? "#FDA4AF" : "#38BDF8";
  const areaTop = isDecline
    ? "rgba(251, 113, 133, 0.16)"
    : "rgba(59, 130, 246, 0.16)";
  const areaBottom = isDecline
    ? "rgba(251, 113, 133, 0.01)"
    : "rgba(59, 130, 246, 0.01)";

  const option = useMemo<EChartsOption>(() => {
    const categories = trendSeries.map((pt) => pt.period);
    const meanValues = trendSeries.map((pt) => pt.mean);

    const ciLows = trendSeries.map((pt) => pt.ci_lower);
    const ciHighs = trendSeries.map((pt) => pt.ci_upper);
    const minVal = ciLows.length ? Math.min(...ciLows) : 0;
    const maxVal = ciHighs.length ? Math.max(...ciHighs) : 20;

    let yMin = Math.max(0, Math.floor((minVal - 0.8) * 2) / 2);
    let yMax = Math.ceil((maxVal + 0.8) * 2) / 2;

    if (showIndividual && individualTrajectories.length > 0) {
      const allScores = individualTrajectories.flatMap((t) => t.scores);
      yMin = Math.min(0, Math.floor(Math.min(...allScores)));
      yMax = Math.max(20, Math.ceil(Math.max(...allScores)));
    } else if (yMax - yMin < 2) {
      yMin = Math.max(0, yMin - 1);
      yMax = yMax + 1;
    }

    const errorBarData = trendSeries.map((pt, idx) => [
      idx,
      pt.ci_lower,
      pt.ci_upper,
    ]);

    const series: SeriesOption[] = [];

    if (showIndividual && individualTrajectories.length > 0) {
      individualTrajectories.forEach((student) => {
        series.push({
          type: "line",
          name: `Student #${student.student_id}`,
          data: student.scores,
          symbol: "none",
          silent: true,
          z: 1,
          lineStyle: {
            width: 1,
            color: isDecline
              ? "rgba(251, 113, 133, 0.14)"
              : "rgba(148, 163, 184, 0.16)",
          },
          animation: false,
        });
      });
    }

    // 95% CI Error Bars via Custom Series (crisp precision scientific style, no glow)
    series.push({
      type: "custom",
      name: "95% Confidence Interval",
      z: 5,
      silent: true,
      renderItem: (_params, api) => {
        const xIdx = api.value(0) as number;
        const lowPoint = api.coord([xIdx, api.value(1) as number]);
        const highPoint = api.coord([xIdx, api.value(2) as number]);
        const capHalfWidth = 7;

        return {
          type: "group",
          children: [
            {
              type: "line",
              shape: {
                x1: lowPoint[0],
                y1: lowPoint[1],
                x2: highPoint[0],
                y2: highPoint[1],
              },
              style: {
                stroke: capHex,
                lineWidth: 1.8,
                opacity: 0.9,
              },
            },
            {
              type: "line",
              shape: {
                x1: highPoint[0] - capHalfWidth,
                y1: highPoint[1],
                x2: highPoint[0] + capHalfWidth,
                y2: highPoint[1],
              },
              style: {
                stroke: capHex,
                lineWidth: 1.8,
              },
            },
            {
              type: "line",
              shape: {
                x1: lowPoint[0] - capHalfWidth,
                y1: lowPoint[1],
                x2: lowPoint[0] + capHalfWidth,
                y2: lowPoint[1],
              },
              style: {
                stroke: capHex,
                lineWidth: 1.8,
              },
            },
          ],
        };
      },
      data: errorBarData,
    });

    // Period-colored precision markers (G1 blue, G2 sky, G3 emerald — or rose on decline)
    const nodeColors = isDecline
      ? ["#FB7185", "#FB7185", "#FB7185"]
      : ["#60A5FA", "#38BDF8", "#34D399"];

    series.push({
      type: "line",
      name: "Group Mean",
      z: 10,
      data: meanValues.map((val, idx) => ({
        value: val,
        itemStyle: {
          color: "#0B1222",
          borderColor: nodeColors[idx] ?? primaryHex,
          borderWidth: 2.5,
        },
      })),
      smooth: 0.14,
      symbol: "circle",
      symbolSize: 9,
      lineStyle: {
        width: 2.4,
        color: primaryHex,
      },
      areaStyle: showIndividual
        ? undefined
        : {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: areaTop },
                { offset: 1, color: areaBottom },
              ],
            },
          },
      label: {
        show: true,
        position: "top",
        distance: 11,
        color: "#E2E8F0",
        fontFamily: "IBM Plex Mono, ui-monospace, monospace",
        fontSize: 11,
        fontWeight: 600,
        formatter: (params) => {
          const val = Number(params.value);
          return Number.isFinite(val) ? val.toFixed(2) : "";
        },
      },
    });

    return {
      backgroundColor: "transparent",
      animationDuration: 420,
      grid: {
        top: 38,
        right: 26,
        bottom: 36,
        left: 48,
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: "#0B1222",
        borderColor: "#334155",
        borderWidth: 1,
        textStyle: {
          color: "#E2E8F0",
          fontSize: 12,
        },
        formatter: (params: unknown) => {
          const arr = Array.isArray(params) ? params : [params];
          const first = arr[0] as { dataIndex?: number } | undefined;
          const idx = first?.dataIndex ?? 0;
          const pt = trendSeries[idx];
          if (!pt) return "";
          return `
            <div style="font-family: 'IBM Plex Sans', system-ui, sans-serif; min-width: 175px;">
              <div style="font-weight: 700; color: ${nodeColors[idx] ?? primaryHex}; margin-bottom: 6px;">${pt.period} · ${pt.label}</div>
              <div style="display:flex; justify-content:space-between; gap:14px; font-family: 'IBM Plex Mono', monospace; font-size: 11px;">
                <span style="color:#94A3B8;">Mean (μ):</span>
                <strong style="color:#F8FAFC;">${pt.mean.toFixed(3)}</strong>
              </div>
              <div style="display:flex; justify-content:space-between; gap:14px; font-family: 'IBM Plex Mono', monospace; font-size: 11px; margin-top:2px;">
                <span style="color:#94A3B8;">95% CI:</span>
                <span style="color:${capHex};">[${pt.ci_lower.toFixed(2)}, ${pt.ci_upper.toFixed(2)}]</span>
              </div>
              <div style="display:flex; justify-content:space-between; gap:14px; font-family: 'IBM Plex Mono', monospace; font-size: 11px; margin-top:2px;">
                <span style="color:#94A3B8;">Std Dev (SD):</span>
                <span style="color:#CBD5E1;">${pt.sd.toFixed(2)}</span>
              </div>
            </div>
          `;
        },
      },
      xAxis: {
        type: "category",
        data: categories,
        boundaryGap: true,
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
          padding: [0, 0, 0, -10],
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
      series,
    };
  }, [
    trendSeries,
    individualTrajectories,
    showIndividual,
    primaryHex,
    capHex,
    areaTop,
    areaBottom,
    isDecline,
  ]);

  const handleExport = () => {
    const ok = chartRef.current?.exportPng(
      `${subjectId || "anova"}-trajectory-chart.png`
    );
    if (ok) onExportSuccess?.("Trajectory chart PNG exported");
  };

  return (
    <SurfaceCard accent={isDecline ? "rose" : "blue"} className="p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp
              className={`h-4 w-4 ${isDecline ? "text-rose-400" : "text-blue-400"}`}
            />
            <h3 className="font-display text-sm font-bold text-slate-100 print:text-slate-950">
              Learning Trajectory (Mean ± 95% CI)
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Within-student mean score progression across G1, G2, and G3
          </p>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          {individualTrajectories.length > 0 && (
            <button
              type="button"
              onClick={() => setShowIndividual((prev) => !prev)}
              aria-pressed={showIndividual}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                showIndividual
                  ? "border-blue-400/50 bg-blue-500/15 text-blue-200"
                  : "border-slate-700/80 bg-[#070C17]/80 text-slate-300 hover:border-slate-500 hover:text-slate-100"
              }`}
            >
              {showIndividual ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              <span>Student lines ({individualTrajectories.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExport}
            title="Export PNG"
            aria-label="Export trajectory chart as PNG"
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

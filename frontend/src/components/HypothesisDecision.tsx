"use client";

import { useId, useState } from "react";
import { ArrowDown, ArrowUp, Scale } from "lucide-react";
import type { AnalysisResponse } from "@/lib/types";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { formatDf } from "@/lib/formatters";

export function HypothesisDecision({ data }: { data: AnalysisResponse }) {
  const { anova, corrected_results: c, alpha } = data;
  const id = useId();
  const [wide, setWide] = useState(false);
  const [probe, setProbe] = useState<number | null>(null);
  const f = anova.f_statistic,
    cutoff = c.critical_f;
  const d1 = c.active_df_between,
    d2 = c.active_df_error;
  const reject = c.active_significant;
  const p = c.active_p_value;
  const pText =
    p < Math.min(alpha, 0.001)
      ? "< " + Math.min(alpha, 0.001)
      : "= " + Number(p.toPrecision(3));
  const zoomLimit = Math.ceil(2 * cutoff);
  const canZoom = f > zoomLimit;
  const limit = wide && canZoom ? Math.ceil(f * 1.08) : zoomLimit;
  const x = (v: number) => 24 + (488 * v) / limit;
  // Relative F density. The beta normalizer cancels in the ratio.
  // Clip only the drawing at the singular left boundary for df1 < 2.
  const logDensity = (v: number) =>
    (d1 / 2 - 1) * Math.log(v) - ((d1 + d2) / 2) * Math.log1p((d1 * v) / d2);
  const peak = logDensity(0.025);
  const y = (v: number) =>
    150 - 112 * Math.exp(logDensity(Math.max(0.025, v)) - peak);
  const curve = (start: number, end: number) =>
    Array.from({ length: 241 }, (_, i) => {
      const v = start + (end - start) * (i / 240) ** 2;
      return x(v).toFixed(2) + "," + y(v).toFixed(2);
    }).join(" ");
  const marker = Math.min(f, limit);
  const decisionText = reject ? "Reject H₀" : "Fail to reject H₀";
  const num = (v: number) => v.toFixed(2);
  const decimals = num(f) === num(cutoff) ? 5 : 2;
  return (
    <section aria-label="Repeated measures hypothesis test" id="period-test">
      <SurfaceCard
        accent={reject ? "sky" : "blue"}
        className="grid items-center gap-5 p-5 lg:grid-cols-[1fr_1.08fr]"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
            <span className="glass-icon"><Scale size={17} /></span>
            Repeated measures ANOVA · Decision
          </div>
          <h2 className="mt-2 font-display text-2xl font-bold text-slate-50">
            {decisionText}
          </h2>
          <p className="mt-1 mb-3 text-sm text-slate-200">
            {reject
              ? "At least two period means differ. The paired comparisons below identify which ones."
              : "There is insufficient evidence that the three period means differ."}
          </p>
          <p className="font-mono text-sm text-slate-100">
            F({formatDf(d1)}, {formatDf(d2)}) = {f.toFixed(decimals)}{" "}
            {reject ? ">" : "≤"} {cutoff.toFixed(decimals)} · p {pText}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {c.active_method} · α = {alpha} · {data.student_count} complete
            cases
          </p>
          {!data.friedman_robustness.agrees_with_anova && (
            <p className="mt-2 text-xs text-amber-200">
              Friedman and ANOVA disagree. Check the sensitivity analysis before
              interpreting the direction.
            </p>
          )}
          <nav className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-sky-300 print:hidden">
            <a
              className="inline-flex items-center gap-1 hover:underline"
              href="#lecture-steps" onClick={() => { document.querySelector<HTMLButtonElement>('#show-steps[aria-expanded="false"]')?.click(); }}
            >
              Review the 7 steps <ArrowUp size={14} />
            </a>
            <a
              className="inline-flex items-center gap-1 hover:underline"
              href="#sensitivity"
            >
              Check zero scores <ArrowDown size={14} />
            </a>
          </nav>
        </div>
        <figure className="min-w-0 rounded-xl border border-slate-700/70 bg-[#071120]/90 px-3 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h3 className="text-sm font-semibold text-slate-100">
              F distribution under H₀
            </h3>
            {canZoom && (
              <button
                className="rounded-md border border-slate-600 px-2 py-1 text-xs text-sky-200 hover:bg-sky-900/40 print:hidden"
                aria-pressed={wide}
                onClick={() => {
                  setWide(!wide);
                  setProbe(null);
                }}
              >
                {wide ? "Zoom to cutoff" : "Show full F range"}
              </button>
            )}
          </div>
          <svg
            className="block w-full"
            viewBox="0 0 540 183"
            role="img"
            aria-label={
              "Critical F " +
              num(cutoff) +
              ", observed F " +
              num(f) +
              ". " +
              decisionText
            }
            onPointerLeave={() => setProbe(null)}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setProbe(
                Math.min(
                  1,
                  Math.max(
                    0,
                    (((e.clientX - rect.left) * 540) / rect.width - 24) / 488,
                  ),
                ),
              );
            }}
          >
            <defs>
              <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="#38bdf8" stopOpacity=".5" />
                <stop offset="1" stopColor="#38bdf8" stopOpacity=".09" />
              </linearGradient>
            </defs>
            <rect
              x={x(cutoff)}
              y="34"
              width={512 - x(cutoff)}
              height="116"
              fill="#fbbf24"
              opacity=".085"
            />
            {[0, 1, 2, 3, 4].map((i) => (
              <g key={i}>
                <path
                  d={"M" + x((limit * i) / 4) + " 34v116"}
                  stroke="#24364c"
                  strokeDasharray="3 5"
                />
                <text
                  x={x((limit * i) / 4)}
                  y="171"
                  fill="#9fb3cc"
                  fontSize="13"
                  textAnchor="middle"
                >
                  {Number(((limit * i) / 4).toFixed(2))}
                </text>
              </g>
            ))}
            <polygon
              points={"24,150 " + curve(0, cutoff) + " " + x(cutoff) + ",150"}
              fill={"url(#" + id + ")"}
            />
            <polygon
              points={x(cutoff) + ",150 " + curve(cutoff, limit) + " 512,150"}
              fill="#fbbf24"
              opacity=".75"
            />
            <polyline
              points={curve(0, limit)}
              fill="none"
              stroke="#61c8ff"
              strokeWidth="2.3"
            />
            <path d="M24 150H512" stroke="#6b819c" />
            <path
              d={"M" + x(cutoff) + " 29V150"}
              stroke="#fbbf24"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
            <text
              x={Math.max(75, x(cutoff))}
              y="20"
              fill="#fcd280"
              fontSize="14"
              textAnchor="middle"
            >
              Critical {num(cutoff)}
            </text>
            {f <= limit ? (
              <g>
                {" "}
                <path
                  d={"M" + x(marker) + " 61V150"}
                  stroke="#77f2d0"
                  strokeWidth="2"
                />
                <circle cx={x(marker)} cy={y(marker)} r="4" fill="#77f2d0" />
              </g>
            ) : (
              <path
                d="M486 49H520M513 42L520 49L513 56"
                stroke="#77f2d0"
                strokeWidth="2"
                fill="none"
              />
            )}
            <text
              x={Math.max(95, Math.min(414, x(marker)))}
              y="53"
              fill="#77f2d0"
              fontWeight="600"
              fontSize="14"
              textAnchor="middle"
            >
              F = {num(f)}
            </text>
            {probe !== null && (
              <g>
                <path
                  d={"M" + x(probe * limit) + " 66V150"}
                  stroke="#e2e8f0"
                  strokeDasharray="2 3"
                />
                <circle
                  cx={x(probe * limit)}
                  cy={y(probe * limit)}
                  r="3.5"
                  fill="white"
                />
              </g>
            )}
          </svg>
          <figcaption className="flex flex-wrap justify-between gap-1 px-1 text-xs text-slate-400">
            <span className="text-amber-200">
              Rejection region · F &gt; {cutoff.toFixed(decimals)}
            </span>
            <span>
              {probe !== null
                ? "Cursor F = " +
                  num(probe * limit) +
                  (probe * limit > cutoff
                    ? " · Reject H₀"
                    : " · Fail to reject H₀")
                : f > limit
                  ? "Observed F is beyond this axis →"
                  : "Observed F = " + f.toFixed(decimals)}
            </span>
          </figcaption>
        </figure>
      </SurfaceCard>
    </section>
  );
}


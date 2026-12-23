"use client";
import { useRef, useState } from "react";
import {
  Expand,
  GitCompareArrows,
} from "lucide-react";
import type { AnalysisResponse as Result } from "@/lib/types";
import "./study.css";

type Props = {
  data: Result;
  alternate?: Result | null;
  onActivate?: () => void;
  onPreset?: (id: "portuguese" | "mathematics") => void;
};

const fmt = (n: number) => n.toFixed(2);
const signed = (n: number) => (n > 0 ? "+" : "") + fmt(n);
const pval = (p: number) => (p < 0.001 ? "< .001" : "= " + p.toFixed(3));
const gain = (r: Result) => r.plain_english_interpretation.overall_gain;
const endpoint = (r: Result) =>
  r.pairwise_comparisons.find(
    (p) => p.from_period === "G1" && p.to_period === "G3",
  )!;
const colors = ["#65d5ff", "#ffc47d", "#ac9fff"];

export function StudyLab({
  data: d,
  alternate,
  onActivate,
  onPreset,
}: Props) {
  const root = useRef<HTMLElement>(null);

  const [period, setPeriod] = useState(2);
  const excluded = d.filters_applied.exclude_zeros;
  const groups = excluded ? [alternate, d] : [d, alternate];
  const reversed = alternate && gain(d) * gain(alternate) < 0;
  const same =
    alternate &&
    d.student_count === alternate.student_count &&
    !d.filters_applied.exclude_outliers;
  const values = groups.flatMap(
    (r) => r?.descriptives.map((v) => v.mean) ?? [],
  );
  const lo = Math.min(...values),
    hi = Math.max(...values),
    span = hi - lo || 1;
  const y = (v: number) => 165 - (125 * (v - lo)) / span;
  const x = (i: number) => 75 + 208 * i;
  const subject =
    d.subject_id === "custom_upload"
      ? d.subject_analyzed
      : d.subject_id === "mathematics"
        ? "Mathematics"
        : "Portuguese";
  return (
    <section ref={root} className="study surface-card print:hidden">
      <header>
        <nav>
            <strong className="flex items-center gap-2 px-2 text-sky-200">
              <span className="glass-icon"><GitCompareArrows size={17} /></span> Zero-score sensitivity analysis
            </strong>
        </nav>
        <nav>
          <button
            className="glass-icon" title={"Full screen"}
            aria-label={"Full screen"}
            onClick={() =>
              document.fullscreenElement
                ? document.exitFullscreen()
                : root.current?.requestFullscreen?.()
            }
          >
            <Expand size={16} />
          </button>
        </nav>
      </header>
      <div className="body">
        <div className="context">
          <strong>
            {subject} ·{" "}
            <bdi>
              N = {d.student_count} · α = {d.alpha}
            </bdi>
          </strong>
          {onPreset && (
            <nav>
              {(["portuguese", "mathematics"] as const).map((id, i) => (
                <button
                  key={id}
                  aria-pressed={id === d.subject_id}
                  onClick={() => onPreset(id)}
                >
                  {i ? "Mathematics" : "Portuguese"}
                </button>
              ))}
            </nav>
          )}
        </div>
        {d.filters_applied.incomplete_rows > 0 && (
          <p>
            {"Incomplete rows excluded"} · {d.filters_applied.incomplete_rows} /{" "}
            {d.total_rows_before_filters}
          </p>
        )}
            <h2>
              {reversed
                ? "Removing zeros reverses the trend"
                : same
                  ? "No zero scores to exclude"
                  : "How much do zero scores matter?"}
            </h2>
            <div className="comparison">
              <div>
                <svg
                  viewBox="0 0 555 211"
                  direction="ltr"
                  role="img"
                  aria-label={"Mean score by period"}
                >
                  {[0, 0.5, 1].map((v) => (
                    <g key={v}>
                      <path
                        d={"M65 " + (165 - v * 125) + "H525"}
                        stroke="#293d56"
                        strokeDasharray="4 5"
                      />
                      <text x="55" y={169 - v * 125} textAnchor="end">
                        {fmt(lo + span * v)}
                      </text>
                    </g>
                  ))}
                  {groups.map(
                    (r, j) =>
                      r && (
                        <g key={j} stroke={colors[j]} fill="none">
                          <polyline
                            points={r.descriptives
                              .map((v, i) => [x(i), y(v.mean)].join(","))
                              .join(" ")}
                            strokeWidth={j ? 3 : 4}
                            strokeDasharray={j ? "9 6" : undefined}
                          />
                          {r.descriptives.map((v, i) => (
                            <circle
                              key={i}
                              cx={x(i)}
                              cy={y(v.mean)}
                              r={j ? 4 : 7}
                              fill={j ? colors[j] : "#0b192a"}
                              strokeWidth="3"
                            />
                          ))}
                        </g>
                      ),
                  )}
                  {[0, 1, 2].map((i) => (
                    <g
                      key={i}
                      onMouseEnter={() => setPeriod(i)}
                      onClick={() => setPeriod(i)}
                      style={{ cursor: "pointer" }}
                    >
                      <rect
                        x={x(i) - 35}
                        y="12"
                        width="70"
                        height="176"
                        rx="10"
                        fill={period === i ? "#9cdeff12" : "transparent"}
                      />
                      <text
                        x={x(i)}
                        y="203"
                        textAnchor="middle"
                        style={{ fill: period === i ? "white" : "#a2b5ce" }}
                      >
                        G{i + 1}
                      </text>
                    </g>
                  ))}
                </svg>
                <nav className="periods">
                  {[0, 1, 2].map((i) => (
                    <button
                      key={i}
                      aria-pressed={period === i}
                      onClick={() => setPeriod(i)}
                    >
                      G{i + 1}
                    </button>
                  ))}
                  {groups.map(
                    (r, j) =>
                      r && (
                        <b key={j} style={{ color: colors[j] }}>
                          {fmt(r.descriptives[period].mean)}
                        </b>
                      ),
                  )}
                </nav>
              </div>
              <div className="samples">
                {groups.map((r, j) => (
                  <button
                    key={j}
                    style={{ borderInlineStartColor: colors[j] }}
                    disabled={!r || r === d}
                    onClick={onActivate}
                    aria-pressed={!!j === excluded}
                  >
                    <span>
                      {j ? "Without zeros" : "Zeros retained"}{" "}
                      {j === Number(excluded) ? "✓" : ""}
                    </span>
                    {r ? (
                      <>
                        <bdi style={{ color: colors[j] }}>
                          Δ {signed(gain(r))}
                        </bdi>
                        <small dir="ltr">
                          N = {r.student_count} · G1 → G3 · p{" "}
                          {pval(endpoint(r).p_bonferroni)}
                        </small>
                        <small dir="ltr">
                          ANOVA F = {fmt(r.anova.f_statistic)} · p{" "}
                          {pval(r.corrected_results.active_p_value)}
                        </small>
                        <small>
                          {r.descriptives.map((v) => fmt(v.mean)).join(" → ")}
                        </small>
                      </>
                    ) : (
                      <small>
                        {alternate === null
                          ? "Comparison unavailable"
                          : "Calculating…"}
                      </small>
                    )}
                  </button>
                ))}
              </div>
            </div>
            <p>
              {
                "Select a sample to apply it. Δ is the G3 minus G1 mean difference. Pairwise p values use Bonferroni adjustment. A zero alone cannot establish withdrawal."
              }{" "}
              {d.filters_applied.exclude_outliers &&
                "Outlier limits are recalculated for each sample."}
            </p>
      </div>
    </section>
  );
}

export function AnalysisDetail({data: d, view}: {data: Result; view: "variance" | "check"}) {
  const [part, setPart] = useState(1);
  const a = d.anova,
    c = d.corrected_results,
    f = d.friedman_robustness;
  const names = ["Between people", "Period", "Residual"];
  const sums = [a.ss_subjects, a.ss_between, a.ss_error];
  const explanations = [
    "People start at different levels. Repeated measures separate these stable differences from the error term.",
    "Variation associated with the three period means. Divide by two degrees of freedom for the numerator of F.",
    "Variation left after accounting for people and periods. Its mean square is the denominator of F.",
  ];
  return (
    <div className="study analysis-detail">
      <div className="body">
        <div className="context"><strong>{d.subject_analyzed} · n = {d.student_count} · α = {d.alpha}</strong></div>
        {view === "variance" && (
          <>
            <h2>{"Where does the variation come from?"}</h2>
            <div className="mt-3 font-mono text-sm text-slate-300">
              SS total = SS subjects + SS period + SS error
              <div className="mt-1 text-sky-200">{fmt(a.ss_total)} ≈ {sums.map(fmt).join(" + ")}</div>
            </div>
            <div className="bar">
              {sums.map((s, i) => (
                <button
                  key={i}
                  title={names[i]}
                  aria-label={names[i]}
                  style={{
                    width: (100 * s) / (a.ss_total || 1) + "%",
                    background: colors[i],
                  }}
                  onClick={() => setPart(i)}
                />
              ))}
            </div>
            <nav className="parts">
              {sums.map((s, i) => (
                <button
                  key={i}
                  aria-pressed={part === i}
                  onClick={() => setPart(i)}
                >
                  <span>{names[i]}</span>
                  <b style={{ color: colors[i] }}>
                    {a.ss_total ? fmt((100 * s) / a.ss_total) + "%" : "—"}
                  </b>
                  <small>SS = {fmt(s)}</small>
                </button>
              ))}
            </nav>
            <p>{explanations[part]}</p>
            <strong dir="ltr">
              ηp² = SS period / (SS period + SS error) ={" "}
              {d.partial_eta_squared.value.toFixed(4)}
            </strong>
          </>
        )}
        {view === "check" && (
          <>
            <h2>{c.active_significant ? "Reject H₀" : "Fail to reject H₀"}</h2>
            <p>
              {c.active_significant
                ? "The period effect is significant."
                : "The period effect is not significant."}{" "}
              {f.agrees_with_anova
                ? "Friedman agrees."
                : "Friedman disagrees. Interpret cautiously."}
            </p>
            <div dir="ltr" className="stats">
              <b>
                {c.active_method} · F = {fmt(a.f_statistic)} · p{" "}
                {pval(c.active_p_value)}
              </b>
              <b>
                Friedman χ² = {fmt(f.chi_square)} · p {pval(f.p_value)}
              </b>
            </div>
            <p>{"Paired comparisons · Bonferroni adjustment"}</p>
            {d.pairwise_comparisons.map((row) => (
              <div key={row.pair} className="stats" dir="ltr">
                <span>{row.pair}</span>
                <span>Δ {signed(row.mean_diff)}</span>
                <span>p {pval(row.p_bonferroni)}</span>
                <b>{row.significant ? "Significant" : "Not significant"}</b>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

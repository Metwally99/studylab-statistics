import { useEffect, useRef, useState } from "react";
import { ChevronDown, Calculator, ChevronsUpDown, ChartPie, ScanLine, Expand, Shrink } from "lucide-react";
import { AnalysisDetail } from "./StudyLab";
import { KatexFormula } from "@/components/ui/KatexFormula";
import type { AnalysisResponse } from "@/lib/types";

function fmt(x: number, digits = 4) {
  return x !== 0 && Math.abs(x) < 10 ** -digits
    ? x.toExponential(3)
    : x.toFixed(digits);
}

export function LectureSteps({ data }: { data: AnalysisResponse }) {
  const { anova: a, corrected_results: c, student_count: n, alpha } = data;
  const means = data.descriptives.map(d => d.mean);
  const k = means.length;
  const grand = means.reduce((s, x) => s + x, 0) / k;
  const within = a.ss_subjects + a.ss_error;
  const percent = 100 * a.ss_subjects / within;
  const f = a.f_statistic;
  const digits = fmt(f, 2) === fmt(c.critical_f, 2) ? 6 : 2;
  const reject = c.active_significant;
  const math = String.raw;
  const guide = useRef<HTMLElement>(null);
  const views = [
    ["steps", "7 ANOVA steps", Calculator],
    ["variance", "Variance decomposition", ChartPie],
    ["check", "Check the result", ScanLine],
  ] as const;
  type View = typeof views[number][0];
  const [view, setView] = useState<View | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [fallback, setFallback] = useState(false);
  const full = fullscreen || fallback;
  async function toggleScreen() {
    if (fallback) return setFallback(false);
    if (document.fullscreenElement) return document.exitFullscreen();
    if (!view) setView("steps");
    try { await guide.current?.requestFullscreen(); }
    catch { setFallback(true); }
  }
  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === guide.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  useEffect(() => {
    if (!fallback) return;
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") setFallback(false); };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", close);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", close);
    };
  }, [fallback]);
  const steps = [
    {
      title: "Period means & grand mean",
      formula: math`\bar X_i=\frac{\sum_j X_{ij}}{n_i},\quad \bar X=\frac{\sum_i n_i\bar X_i}{N}`,
      result: <> {means.map((m,i) => <span key={i} className={["text-blue-300","text-sky-300","text-teal-300"][i]}>G{i+1} = {fmt(m)}　</span>)} </>,
      detail: <>Grand mean = ({means.map(x => fmt(x)).join(" + ")}) / {k} ≈ <strong>{fmt(grand)}</strong>. All periods have equal sample sizes.</>
    },
    {
      title: "Between periods",
      formula: math`SS_B=\sum_i n_i(\bar X_i-\bar X)^2`,
      result: <>SSB = {fmt(a.ss_between)}</>,
      detail: <>{n} × [{means.map(x => "("+fmt(x)+" − "+fmt(grand)+")²").join(" + ")}]</>
    },
    {
      title: "Within periods",
      formula: math`SS_W=\sum_i\sum_j(X_{ij}-\bar X_i)^2`,
      result: <>SSW = {fmt(a.ss_total)} − {fmt(a.ss_between)} ≈ {fmt(within)}</>,
      detail: <>
        SSW = SS total − SSB. Each student contributes {k} scores, so we separate student differences from residual error.
        <div className="my-2 flex h-2 overflow-hidden rounded-full bg-teal-300 print:hidden">
          <div className="bg-blue-400" style={{width:percent+"%"}} />
        </div>
        <div className="flex flex-wrap justify-between gap-1 font-mono text-sm">
          <span className="text-blue-300">SS subjects = {fmt(a.ss_subjects)} ({percent.toFixed(1)}%)</span>
          <span className="text-teal-300">SS error = {fmt(a.ss_error)} ({(100-percent).toFixed(1)}%)</span>
        </div>
        <div className="mt-2"><KatexFormula tex={math`SS_{\text{subjects}}=k\sum_j(\bar X_{\cdot j}-\bar X)^2`} /> · Each student’s mean is compared with the grand mean.</div>
        <strong>SS error = SSW − SS subjects</strong> ≈ {fmt(within)} − {fmt(a.ss_subjects)} ≈ {fmt(a.ss_error)}
      </>
    },
    {
      title: "Mean squares",
      formula: math`S_1^2=\frac{SS_B}{k-1},\quad S_2^2=\frac{SS_W}{N-k}`,
      result: <>MS period = {fmt(a.ss_between)} / {a.df_between} ≈ {fmt(a.ms_between)}<br/>MS error = {fmt(a.ss_error)} / {a.df_error} ≈ {fmt(a.ms_error)}</>,
      detail: <>Period df = {k} − 1 = {a.df_between}. Removing student differences uses {n-1} of the {n*k-k} within-period degrees of freedom. Error df = (n − 1)(k − 1) = {a.df_error}.</>
    },
    {
      title: "Calculated F",
      formula: math`F_{\mathrm{cal}}=\frac{S_1^2}{S_2^2}`,
      result: <>F<sub>cal</sub> = {fmt(a.ms_between)} / {fmt(a.ms_error)} ≈ {fmt(f,digits)}</>,
      detail: <>Divide the period mean square by the residual mean square.</>
    },
    {
      title: "Critical F from the F table",
      formula: math`F_{\mathrm{tab}}=F^{-1}_{df_1,df_2}(1-\alpha)`,
      result: <>F<sub>tab</sub> = {fmt(c.critical_f,digits)}　·　df = ({fmt(c.active_df_between,2)}, {fmt(c.active_df_error,2)})</>,
      detail: <>At α = {alpha}, use the upper tail of the F distribution. {c.correction_required
        ? <>Mauchly’s test indicates a violation of sphericity. {c.active_method} multiplies both df ({a.df_between}, {a.df_error}) by ε ≈ {fmt(c.active_df_between/a.df_between)}. F<sub>cal</sub> stays the same.</>
        : <>Sphericity is assumed, so the original degrees of freedom apply.</>} {!full && <a className="text-sky-300 underline print:hidden" href="#period-test">View F curve ↓</a>}</>
    },
    {
      title: "Decision",
      formula: math`\text{Reject }H_0\text{ if } F_{\mathrm{cal}}\ge F_{\mathrm{tab}}`,
      result: <>{fmt(f,digits)} {reject ? "≥" : "<"} {fmt(c.critical_f,digits)}　→　{reject ? "Reject H₀" : "Fail to reject H₀"}</>,
      detail: <>p {c.active_p_value < 0.001 && alpha >= 0.001 ? "< 0.001" : "= "+Number(c.active_p_value.toPrecision(4))}. {reject ? "At least two period means differ. The paired tests below show which differences are significant." : "There is insufficient evidence that the period means differ."}</>
    }
  ];
  const [open, setOpen] = useState<number[]>([]);
  useEffect(() => {
    function followLink() {
      if (location.hash === "#lecture-steps" && guide.current) {
        setView("steps");
        guide.current.scrollIntoView();
      }
    }
    followLink();
    window.addEventListener("hashchange", followLink);
    return () => window.removeEventListener("hashchange", followLink);
  }, []);
  const all = open.length === steps.length;
  const summaries = [
    "Grand mean = " + fmt(grand),
    "SSB = " + fmt(a.ss_between),
    "SSW = " + fmt(within),
    "MS error = " + fmt(a.ms_error),
    "Fcal = " + fmt(f,digits),
    "Ftab = " + fmt(c.critical_f,digits),
    reject ? "Reject H₀" : "Fail to reject H₀"
  ];
  return (
    <section ref={guide} data-overlay={fallback} id="lecture-steps" aria-label="Repeated measures ANOVA in seven steps"
      className="surface-card scroll-mt-3 rounded-xl border border-sky-300/25 bg-navySurface/75">
      <div className="flex flex-wrap items-center gap-x-7 gap-y-2 border-b border-slate-400/20 px-4 py-3 text-sm text-slate-200">
        <h2 className="font-display text-base font-bold text-sky-200">Hypotheses</h2>
        <span><b className="mr-2 text-sky-300">H₀</b> μG1 = μG2 = μG3</span>
        <span><b className="mr-2 text-teal-300">H₁</b> At least one period mean differs.</span>
        <span className="font-mono text-xs text-slate-300 sm:ml-auto">α = {alpha}</span>
      </div>
      <div className="analysis-tools print:hidden">
        <nav aria-label="Repeated measures analysis">
          {views.map(([id, label, Icon]) => (
            <button key={id} id={"show-"+id} aria-expanded={view === id}
              aria-controls="analysis-content"
              onClick={() => setView(view === id && !full ? null : id)}>
              <span className="glass-icon"><Icon size={17}/></span>
              {label}
              {!full && <ChevronDown size={15} className="chevron"/>}
            </button>
          ))}
        </nav>
        <button className="glass-icon" aria-label={full ? "Exit fullscreen" : "Fullscreen analysis"}
          title={full ? "Exit fullscreen" : "Fullscreen analysis"} onClick={toggleScreen}>
          {full ? <Shrink size={17}/> : <Expand size={17}/>}
        </button>
      </div>
      <div id="analysis-content">
        <div className={view === "steps" ? "" : "hidden print:block"}>
        <h3 className="hidden print:block">Repeated measures ANOVA in 7 steps</h3>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-3 pt-1 text-xs text-slate-300">
          <span className="min-w-0 break-words"><strong className="text-sky-200">{data.subject_analyzed}</strong> · n = {n} students × k = {k} periods · <span className="whitespace-nowrap">N = {n*k} scores</span></span>
          <button className="flex items-center gap-1 rounded-lg border border-sky-300/25 bg-sky-400/10 px-3 py-1.5 font-semibold text-sky-200 hover:bg-sky-400/20 print:hidden"
            onClick={() => setOpen(all ? [] : steps.map((_,i) => i))}>
            <ChevronsUpDown size={14}/>{all ? "Collapse all" : "Expand all"}
          </button>
        </div>
        <ol className="mx-2 sm:mx-4">
          {steps.map(({title,formula,result,detail},i) => {
            const adjusted = i===2 || i===3;
            const expanded = open.includes(i);
            return <li key={title} className="break-inside-avoid border-t border-slate-400/15">
              <h4>
                <button aria-expanded={expanded} aria-controls={"work-"+i}
                  className="step-toggle flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-sky-300/5"
                  onClick={() => setOpen(prev => prev.includes(i) ? prev.filter(x=>x!==i) : [...prev,i])}>
                  <span className="glass-number"><span className="sr-only">Step </span>{i+1}</span>
                  <span className="flex flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                    <span className="text-sm font-semibold text-slate-100 sm:text-base">{title}</span>
                    <span className="font-mono text-xs font-semibold text-teal-300 sm:text-sm print:hidden">{summaries[i]}</span>
                  </span>
                  <ChevronDown size={17} className="chevron text-sky-300 print:hidden"/>
                </button>
              </h4>
              <div id={"work-"+i} className="step-work" aria-hidden={!expanded}>
                <div className="min-h-0 overflow-hidden">
                  <div className="mb-3 grid gap-4 rounded-xl border border-sky-200/15 bg-slate-950/40 p-4 md:grid-cols-[34%_1fr] print:grid-cols-[38%_1fr] print:bg-white">
                    <div className="min-w-0">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-300">Lecture formula</p>
                      <div className="overflow-x-auto pb-1 text-lg print:text-sm"><KatexFormula tex={formula}/></div>
                      {adjusted && <p className="mt-2 text-xs font-semibold text-amber-300">Adjusted for repeated scores</p>}
                    </div>
                    <div className="min-w-0">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-300">Repeated measures calculation</p>
                      <div className="break-words font-mono text-sm sm:text-base font-bold text-teal-300">{result}</div>
                      <div className="mt-1 text-sm leading-relaxed text-slate-300">{detail}</div>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          })}
        </ol>
        <p className="px-5 py-3 text-xs text-slate-400">Calculations use full precision. Displayed values are rounded. {!full && <a className="ml-2 text-sky-300 underline print:hidden" href="#anova-calculation">See ANOVA table ↓</a>}</p>
        </div>
        {(view === "variance" || view === "check") && (
          <div className="print:hidden"><AnalysisDetail data={data} view={view}/></div>
        )}
      </div>
    </section>
  );
}


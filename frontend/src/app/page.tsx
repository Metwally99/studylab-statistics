"use client";

import { LectureSteps } from "@/components/LectureSteps";
import { HypothesisDecision } from "@/components/HypothesisDecision";
import { ProjectTitle } from "@/components/workbench/ProjectTitle";
import { StudyLab } from "@/components/StudyLab";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Move3d,
  RefreshCw,
  ServerCrash,
  X,
} from "lucide-react";
import {
  StatisticalBell3DBackground,
  type Bell3DMode,
} from "@/components/ui/StatisticalBell3DBackground";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import {
  WorkbenchHeader,
  type ActiveDatasetMode,
} from "@/components/workbench/WorkbenchHeader";
import { FilterBar } from "@/components/workbench/FilterBar";
import { KpiHeroGrid } from "@/components/workbench/KpiHeroGrid";
import { VerdictAndFormulaPanel } from "@/components/workbench/VerdictAndFormulaPanel";
import { DashboardSkeleton } from "@/components/workbench/DashboardSkeleton";
import { TrajectoryChart } from "@/components/charts/TrajectoryChart";
import { BoxplotChart } from "@/components/charts/BoxplotChart";
import { QQPlotChart } from "@/components/charts/QQPlotChart";
import { AssumptionsDeck } from "@/components/tables/AssumptionsDeck";
import { DescriptivesTable } from "@/components/tables/DescriptivesTable";
import { AnovaTable } from "@/components/tables/AnovaTable";
import { PairwiseTable } from "@/components/tables/PairwiseTable";
import { CsvUploadModal } from "@/components/modals/CsvUploadModal";
import { API_BASE_URL, fetchPresetAnalysis, fetchSubjects } from "@/lib/api";
import { downloadJsonFile, formatNumber } from "@/lib/formatters";
import {
  DEFAULT_FILTERS,
  type AnalysisResponse,
  type FilterOptions,
  type FilterQueryState,
  type SubjectInfo,
} from "@/lib/types";

type IntroPhase = "intro" | "settling" | "done";

const DEFAULT_FILTER_OPTIONS: FilterOptions = {
  school: ["GP", "MS"],
  sex: ["F", "M"],
  studytime: ["1", "2", "3", "4"],
  schoolsup: ["yes", "no"],
  internet: ["yes", "no"],
};

export default function HomePage() {
  const [subjects, setSubjects] = useState<SubjectInfo[]>([]);
  const [filterOptions, setFilterOptions] = useState<FilterOptions>(
    DEFAULT_FILTER_OPTIONS,
  );
  const [activeMode, setActiveMode] = useState<ActiveDatasetMode>("portuguese");
  const [filters, setFilters] = useState<FilterQueryState>(DEFAULT_FILTERS);
  const [alternate, setAlternate] = useState<
    AnalysisResponse | null | undefined
  >();
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [customSubjectName, setCustomSubjectName] = useState<string | null>(
    null,
  );

  // Continuous 3D Spatial Intro + On-Demand 3D Showcase states
  const [introPhase, setIntroPhase] = useState<IntroPhase>("intro");
  const [introMinElapsed, setIntroMinElapsed] = useState(false);
  const [initialFetchSettled, setInitialFetchSettled] = useState(false);
  const [showcase3D, setShowcase3D] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showMathBreakdown, setShowMathBreakdown] = useState(false);
  useEffect(() => {
    if (showMathBreakdown)
      document
        .getElementById("live-equations")
        ?.scrollIntoView({ block: "center" });
  }, [showMathBreakdown]);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [apaCopied, setApaCopied] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);

  const toastTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);

  const triggerSettle = useCallback(() => {
    setIntroPhase((prev) => {
      if (prev !== "intro") return prev;
      if (settleTimerRef.current) {
        window.clearTimeout(settleTimerRef.current);
      }
      settleTimerRef.current = window.setTimeout(() => {
        setIntroPhase("done");
      }, 650);
      return "settling";
    });
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    };
  }, []);

  // Respect prefers-reduced-motion & schedule intro timing (1350ms min, 2200ms hard cap)
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setIntroPhase("done");
      return;
    }

    const minTimer = window.setTimeout(() => {
      setIntroMinElapsed(true);
    }, 1350);

    const maxCapTimer = window.setTimeout(() => {
      triggerSettle();
    }, 2200);

    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxCapTimer);
    };
  }, [triggerSettle]);

  // Auto-transition once both min duration (1350ms) and initial fetch settle
  useEffect(() => {
    if (introPhase === "intro" && introMinElapsed && initialFetchSettled) {
      triggerSettle();
    }
  }, [introPhase, introMinElapsed, initialFetchSettled, triggerSettle]);

  // Instant skip listeners while in intro phase (wheel scroll or Space/Enter/Escape)
  useEffect(() => {
    if (introPhase !== "intro") return;

    const handleWheel = () => triggerSettle();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter" || e.key === "Escape") {
        e.preventDefault();
        triggerSettle();
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKey);
    };
  }, [introPhase, triggerSettle]);

  const pushToast = useCallback(
    (text: string, tone: ToastMessage["tone"] = "success") => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), text, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2800);
    },
    [],
  );

  // Load subjects metadata once
  useEffect(() => {
    const controller = new AbortController();
    fetchSubjects(controller.signal)
      .then((res) => {
        setSubjects(res.subjects || []);
        if (res.filter_options) {
          setFilterOptions(res.filter_options);
        }
      })
      .catch(() => {
        // Fallback options already populated; preset call surfaces error banner if backend is down
      });
    return () => controller.abort();
  }, [retryCounter]);

  // Load preset analysis whenever active preset or filters change
  useEffect(() => {
    if (activeMode === "custom") return;

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    fetchPresetAnalysis(activeMode, filters, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setAnalysis(result);
        setAlternate(undefined);
        fetchPresetAnalysis(
          activeMode,
          { ...filters, exclude_zeros: !filters.exclude_zeros },
          controller.signal,
        )
          .then((other) => {
            if (!controller.signal.aborted) setAlternate(other);
          })
          .catch(() => {
            if (!controller.signal.aborted) setAlternate(null);
          });
        setError(null);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to connect to the Repeated Measures ANOVA backend.",
        );
      })
      .finally(() => {
        if (controller.signal.aborted) return;
        setIsLoading(false);
        setInitialFetchSettled(true);
      });

    return () => controller.abort();
  }, [activeMode, filters, retryCounter]);

  const handleCopyApa = useCallback(async () => {
    if (!analysis?.apa_report) return;
    try {
      await navigator.clipboard.writeText(analysis.apa_report);
      setApaCopied(true);
      pushToast("APA 7th edition report copied to clipboard", "success");
      window.setTimeout(() => setApaCopied(false), 2000);
    } catch {
      pushToast(
        "Clipboard access unavailable — select and copy text manually",
        "warning",
      );
    }
  }, [analysis, pushToast]);

  const handleDownloadJson = useCallback(() => {
    if (!analysis) return;
    const slug = (analysis.subject_id || "anova-report")
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-");
    downloadJsonFile(analysis, `${slug}-rm-anova-results.json`);
    pushToast("Analysis JSON exported", "info");
  }, [analysis, pushToast]);

  const handlePrintReport = useCallback(() => {
    window.print();
  }, []);

  const handleSelectPreset = useCallback(
    (preset: "portuguese" | "mathematics") => {
      setActiveMode(preset);
      setCustomSubjectName(null);
    },
    [],
  );

  const handleToggleShowcase3D = useCallback(() => {
    setIntroPhase("done");
    setShowcase3D((prev) => !prev);
  }, []);

  const handleUploadSuccess = useCallback(
    (result: AnalysisResponse, other: AnalysisResponse | null) => {
      setAlternate(other);
      setActiveMode("custom");
      setCustomSubjectName(result.subject_analyzed);
      setAnalysis(result);
      setError(null);
      setIsLoading(false);
      setInitialFetchSettled(true);
      pushToast(
        `Analyzed custom dataset "${result.subject_analyzed}" (N=${result.student_count})`,
        "success",
      );
    },
    [pushToast],
  );

  // Global keyboard shortcuts: 1, 2, Z, F, V, C, Escape
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (uploadModalOpen) return;
      if (introPhase === "intro") return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === "escape" && showcase3D) {
        event.preventDefault();
        setShowcase3D(false);
      } else if (key === "v") {
        event.preventDefault();
        handleToggleShowcase3D();
      } else if (key === "1") {
        event.preventDefault();
        handleSelectPreset("portuguese");
      } else if (key === "2") {
        event.preventDefault();
        handleSelectPreset("mathematics");
      } else if (key === "z" && activeMode !== "custom") {
        event.preventDefault();
        setFilters((prev) => ({
          ...prev,
          exclude_zeros: !prev.exclude_zeros,
        }));
      } else if (key === "f" && !showcase3D) {
        event.preventDefault();
        setShowMathBreakdown((prev) => !prev);
      } else if (key === "c" && !showcase3D) {
        event.preventDefault();
        void handleCopyApa();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    uploadModalOpen,
    introPhase,
    showcase3D,
    activeMode,
    handleSelectPreset,
    handleToggleShowcase3D,
    handleCopyApa,
  ]);

  const bellMode: Bell3DMode = showcase3D
    ? "showcase"
    : introPhase === "intro"
      ? "intro"
      : "backdrop";

  const g1Mean = analysis?.descriptives.find((d) => d.period === "G1")?.mean;
  const g2Mean = analysis?.descriptives.find((d) => d.period === "G2")?.mean;
  const g3Mean = analysis?.descriptives.find((d) => d.period === "G3")?.mean;

  return (
    <>
      {/* Single persistent 3D canvas — smoothly interpolates across intro, backdrop, and showcase */}
      <StatisticalBell3DBackground
        descriptives={analysis?.descriptives}
        mode={bellMode}
      />

      {/* Continuous Spatial Intro Overlay (Top & Bottom margins only — center 3D scene unobstructed) */}
      {introPhase !== "done" && (
        <div
          data-testid="intro-3d-overlay"
          onClick={triggerSettle}
          className={`fixed inset-0 z-20 flex cursor-pointer flex-col justify-between px-6 py-7 sm:px-10 sm:py-8 transition-opacity duration-500 print:hidden ${
            introPhase === "settling"
              ? "pointer-events-none opacity-0"
              : "opacity-100"
          }`}
        >
          <ProjectTitle intro />

          {/* Bottom Status Pill & Skip Control */}
          <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-slate-400/25 bg-[#0B1222]/80 px-4 py-2 font-mono text-xs text-slate-200 backdrop-blur-md">
              <span
                className={`h-2 w-2 rounded-full ${
                  analysis ? "bg-emerald-400" : "animate-pulse bg-sky-400"
                }`}
              />
              <span>
                {analysis
                  ? `${analysis.subject_analyzed} Cohort Ready (N = ${analysis.student_count})`
                  : "Preparing G1 → G2 → G3 model…"}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden font-mono text-[11px] text-slate-400 sm:inline">
                Click, scroll, or press Space
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerSettle();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/45 bg-blue-600/25 px-3.5 py-2 text-xs font-semibold text-blue-100 backdrop-blur-md transition-colors hover:bg-blue-600/40"
              >
                <span>Enter Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Dashboard Container (smoothly reveals after intro, smoothly fades aside in 3D Showcase) */}
      <div
        className={`relative z-10 mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 transition-all ease-[cubic-bezier(0.22,1,0.36,1)] print:opacity-100 print:translate-y-0 print:scale-100 print:pointer-events-auto ${
          introPhase === "intro"
            ? "pointer-events-none translate-y-5 opacity-0 duration-700"
            : showcase3D
              ? "pointer-events-none scale-[0.985] opacity-0 duration-500"
              : "translate-y-0 scale-100 opacity-100 duration-700"
        }`}
      >
        <div className="space-y-5">
          {/* 1. Workbench Header */}
          <WorkbenchHeader
            activeMode={activeMode}
            customSubjectName={customSubjectName}
            subjects={subjects}
            showMathBreakdown={showMathBreakdown}
            showcase3D={showcase3D}
            hasData={Boolean(analysis)}
            onSelectPreset={handleSelectPreset}
            onOpenUploadModal={() => setUploadModalOpen(true)}
            onToggleMathBreakdown={() => setShowMathBreakdown((prev) => !prev)}
            onToggleShowcase3D={handleToggleShowcase3D}
            onDownloadJson={handleDownloadJson}
            onPrintReport={handlePrintReport}
          />

          {/* 2. Sensitivity & Cohort Filter Bar */}
          <FilterBar
            filters={
              activeMode === "custom" && analysis
                ? {
                    ...DEFAULT_FILTERS,
                    alpha: analysis.alpha,
                    exclude_zeros: analysis.filters_applied.exclude_zeros,
                    exclude_outliers: analysis.filters_applied.exclude_outliers,
                  }
                : filters
            }
            filterOptions={filterOptions}
            activeMode={activeMode}
            zeroScoreCount={analysis?.assumptions.outliers.zero_score_students}
            studentCount={analysis?.student_count}
            totalBeforeFilters={analysis?.total_rows_before_filters}
            isLoading={isLoading}
            onChangeFilters={setFilters}
            onResetFilters={() => setFilters(DEFAULT_FILTERS)}
          />
          {/* Error Recovery Banner */}
          {error && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-xl border border-rose-400/45 bg-rose-950/40 p-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between print:hidden"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-rose-400/40 bg-rose-500/15 text-rose-300">
                  {analysis ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : (
                    <ServerCrash className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-rose-100">
                    {analysis
                      ? "Filter / Analysis Request Error"
                      : "Statistical Engine Unreachable"}
                  </h2>
                  <p className="mt-0.5 text-xs text-rose-200/85">{error}</p>
                  {!analysis && (
                    <p className="mt-1 font-mono text-[11px] text-slate-400">
                      Expected FastAPI backend at{" "}
                      <span className="text-blue-300">
                        {API_BASE_URL || "same origin (/api)"}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                  className="rounded-lg border border-slate-700 bg-[#0B1222] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={() => setRetryCounter((c) => c + 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/50 bg-rose-500/20 px-3.5 py-1.5 text-xs font-semibold text-rose-100 hover:bg-rose-500/30"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry</span>
                </button>
              </div>
            </div>
          )}

          {/* Main Dashboard Content */}
          {!analysis && isLoading ? (
            <DashboardSkeleton />
          ) : analysis ? (
            <main
              className={`space-y-5 transition-opacity duration-200 ${
                isLoading ? "opacity-65" : "opacity-100"
              }`}
            >
              {/* Print-only cohort summary header */}
              <div className="hidden border-b border-slate-300 pb-2 text-xs text-slate-700 print:block">
                Dataset: <strong>{analysis.subject_analyzed}</strong> · N ={" "}
                {analysis.student_count} (of{" "}
                {analysis.total_rows_before_filters}) · Active Method:{" "}
                {analysis.corrected_results.active_method} · α ={" "}
                {analysis.alpha}
              </div>

              {/* 3. 4 Architectural Dark Navy KPI Cards */}
              {analysis.filters_applied.incomplete_rows > 0 && (
                <div className="text-sm text-amber-200">
                  {analysis.filters_applied.incomplete_rows} incomplete rows
                  excluded before analysis.
                </div>
              )}
              <KpiHeroGrid data={analysis} />

              <LectureSteps data={analysis} />
              <HypothesisDecision
                key={analysis.subject_id + "-" + analysis.anova.f_statistic}
                data={analysis}
              />

              {/* 5. 3 Crisp Scientific Apache ECharts Visualizations */}
              <section
                aria-label="Interactive Statistical Visualizations"
                className="grid grid-cols-1 gap-4 lg:grid-cols-3"
              >
                <TrajectoryChart
                  trendSeries={analysis.charts.trend_series}
                  individualTrajectories={
                    analysis.charts.individual_trajectories
                  }
                  overallDirection={
                    analysis.plain_english_interpretation.overall_direction
                  }
                  subjectId={analysis.subject_id}
                  onExportSuccess={(msg) => pushToast(msg, "info")}
                />

                <BoxplotChart
                  boxplots={analysis.charts.boxplots}
                  subjectId={analysis.subject_id}
                  onExportSuccess={(msg) => pushToast(msg, "info")}
                />

                <QQPlotChart
                  normality={analysis.assumptions.normality}
                  subjectId={analysis.subject_id}
                  onExportSuccess={(msg) => pushToast(msg, "info")}
                />
              </section>

              <DescriptivesTable descriptives={analysis.descriptives} />
              <AssumptionsDeck data={analysis} />
              <section id="anova-calculation" className="space-y-4 scroll-mt-4">
                <AnovaTable data={analysis} />
              </section>
              <PairwiseTable
                comparisons={analysis.pairwise_comparisons}
                alpha={analysis.alpha}
              />
              <section id="sensitivity" className="scroll-mt-4">
                <StudyLab
                  data={analysis}
                  alternate={alternate}
                  onPreset={handleSelectPreset}
                  onActivate={() => {
                    if (
                      activeMode === "custom" &&
                      alternate &&
                      alternate !== analysis
                    ) {
                      setAnalysis(alternate);
                      setAlternate(analysis);
                    } else if (activeMode !== "custom") {
                      setFilters((prev) => ({
                        ...prev,
                        exclude_zeros: !prev.exclude_zeros,
                      }));
                    }
                  }}
                />
              </section>
              <VerdictAndFormulaPanel
                data={analysis}
                showMathBreakdown={showMathBreakdown}
                apaCopied={apaCopied}
                onCopyApa={() => void handleCopyApa()}
                onToggleMathBreakdown={() =>
                  setShowMathBreakdown((prev) => !prev)
                }
              />
            </main>
          ) : null}

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-4 text-[11px] text-slate-400 print:border-slate-300">
            <span>
              MAT231 · Student Learning Progress Over Time
            </span>
            <span className="font-mono">
              {activeMode === "custom"
                ? customSubjectName
                : "UCI Student Performance · G1 / G2 / G3 (0–20 Scale)"}
            </span>
          </footer>
        </div>
      </div>

      {/* On-Demand Interactive 3D Showcase HUD */}
      {showcase3D && (
        <div
          data-testid="showcase-3d-hud"
          className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-4 print:hidden"
        >
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-slate-400/30 bg-[#0B1222]/88 px-4 py-2.5 shadow-2xl shadow-black/60 backdrop-blur-md">
            <div className="flex items-center gap-1.5 pr-1 text-xs text-slate-300">
              <Move3d className="h-4 w-4 text-sky-400" />
              <span className="font-medium">Drag to orbit</span>
            </div>

            <div className="hidden h-4 w-px bg-slate-700/80 sm:block" />

            {/* Live G1 / G2 / G3 Mean Readout */}
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="text-blue-300">
                G1 μ={formatNumber(g1Mean, 2)}
              </span>
              <span className="text-slate-600">→</span>
              <span className="text-sky-300">
                G2 μ={formatNumber(g2Mean, 2)}
              </span>
              <span className="text-slate-600">→</span>
              <span className="text-emerald-300">
                G3 μ={formatNumber(g3Mean, 2)}
              </span>
              {analysis && (
                <span className="rounded bg-[#070C17] px-1.5 py-0.5 text-[10.5px] text-slate-300">
                  N={analysis.student_count}
                </span>
              )}
            </div>

            <div className="hidden h-4 w-px bg-slate-700/80 md:block" />

            {/* Live Cohort Morph Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectPreset("portuguese")}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  activeMode === "portuguese"
                    ? "border-blue-400/60 bg-blue-600/30 text-blue-100"
                    : "border-slate-700 bg-[#070C17]/80 text-slate-300 hover:border-slate-500"
                }`}
              >
                Portuguese
              </button>

              <button
                type="button"
                onClick={() => handleSelectPreset("mathematics")}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  activeMode === "mathematics"
                    ? "border-rose-400/60 bg-rose-500/20 text-rose-100"
                    : "border-slate-700 bg-[#070C17]/80 text-slate-300 hover:border-slate-500"
                }`}
              >
                Mathematics
              </button>

              {activeMode !== "custom" && (
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      exclude_zeros: !prev.exclude_zeros,
                    }))
                  }
                  aria-pressed={filters.exclude_zeros}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    filters.exclude_zeros
                      ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                      : "border-slate-700 bg-[#070C17]/80 text-slate-300 hover:border-amber-400/40"
                  }`}
                >
                  Exclude Zero Scores
                </button>
              )}
            </div>

            <div className="hidden h-4 w-px bg-slate-700/80 md:block" />

            <button
              type="button"
              onClick={() => setShowcase3D(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/45 bg-blue-600/25 px-3 py-1 text-xs font-semibold text-blue-100 transition-colors hover:bg-blue-600/40"
            >
              <X className="h-3.5 w-3.5" />
              <span>Return to Dashboard</span>
              <kbd className="rounded border border-blue-400/35 bg-[#070C17]/80 px-1 py-0.5 font-mono text-[9.5px] text-blue-200">
                Esc
              </kbd>
            </button>
          </div>
        </div>
      )}

      {/* Custom CSV Upload Modal */}
      <CsvUploadModal
        open={uploadModalOpen}
        defaultAlpha={filters.alpha}
        onClose={() => setUploadModalOpen(false)}
        onSuccess={handleUploadSuccess}
      />

      <Toast toast={toast} />
    </>
  );
}


"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Box,
  Calculator,
  Download,
  FileSpreadsheet,
  Keyboard,
  Printer,
  Upload,
  X,
} from "lucide-react";
import { ProjectTitle } from "./ProjectTitle";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import type { SubjectInfo } from "@/lib/types";

export type ActiveDatasetMode = "portuguese" | "mathematics" | "custom";

interface WorkbenchHeaderProps {
  activeMode: ActiveDatasetMode;
  customSubjectName: string | null;
  subjects: SubjectInfo[];
  showMathBreakdown: boolean;
  showcase3D: boolean;
  hasData: boolean;
  onSelectPreset: (preset: "portuguese" | "mathematics") => void;
  onOpenUploadModal: () => void;
  onToggleMathBreakdown: () => void;
  onToggleShowcase3D: () => void;
  onDownloadJson: () => void;
  onPrintReport: () => void;
}

const SHORTCUTS = [
  { key: "1", label: "Switch to Portuguese (N=649)" },
  { key: "2", label: "Switch to Mathematics (N=395)" },
  { key: "Z", label: "Toggle Exclude Zero Scores" },
  { key: "F", label: "Toggle formula reference" },
  { key: "V", label: "Toggle Interactive 3D Scene View" },
  { key: "C", label: "Copy APA 7th Edition Report" },
];

export function WorkbenchHeader({
  activeMode,
  customSubjectName,
  subjects,
  showMathBreakdown,
  showcase3D,
  hasData,
  onSelectPreset,
  onOpenUploadModal,
  onToggleMathBreakdown,
  onToggleShowcase3D,
  onDownloadJson,
  onPrintReport,
}: WorkbenchHeaderProps) {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const shortcutsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!shortcutsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        shortcutsRef.current &&
        !shortcutsRef.current.contains(e.target as Node)
      ) {
        setShortcutsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShortcutsOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [shortcutsOpen]);

  const porInfo = subjects.find((s) => s.id === "portuguese");
  const matInfo = subjects.find((s) => s.id === "mathematics");

  return (
    <header className="space-y-4">
      <div className="flex flex-col gap-3 min-[1200px]:flex-row min-[1200px]:items-center min-[1200px]:justify-between">
        <ProjectTitle custom={activeMode === "custom"} />

        {/* Utility Actions */}
        <div className="flex flex-wrap items-center gap-1.5 min-[1200px]:flex-nowrap min-[1200px]:shrink-0 print:hidden">
          <button
            type="button"
            data-testid="toggle-3d-view"
            onClick={onToggleShowcase3D}
            aria-pressed={showcase3D}
            title="Inspect interactive 3D G1/G2/G3 bell curves (V)"
            className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
              showcase3D
                ? "border-sky-400/60 bg-sky-500/20 text-sky-100"
                : "border-slate-400/25 bg-[#0B1222]/85 text-slate-200 hover:border-sky-400/45 hover:text-white"
            }`}
          >
            <Box className="h-3.5 w-3.5 text-sky-400" />
            <span>3D</span>
            <kbd className="hidden rounded border border-slate-600/80 bg-[#070C17] px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
              V
            </kbd>
          </button>

          <button
            type="button"
            onClick={onToggleMathBreakdown}
            aria-pressed={showMathBreakdown}
            className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
              showMathBreakdown
                ? "border-blue-400/60 bg-blue-600/25 text-blue-100"
                : "border-slate-400/25 bg-[#0B1222]/85 text-slate-200 hover:border-slate-300/45 hover:text-white"
            }`}
          >
            <Calculator className="h-3.5 w-3.5 text-blue-400" />
            <span>{showMathBreakdown ? "Hide formulas" : "Show formulas"}</span>
            <kbd className="hidden rounded border border-slate-600/80 bg-[#070C17] px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
              F
            </kbd>
          </button>

          <button
            type="button"
            disabled={!hasData}
            onClick={onDownloadJson}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border border-slate-400/25 bg-[#0B1222]/85 px-2.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-300/45 hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5 text-slate-300" />
            <span>Download JSON</span>
          </button>

          <button
            type="button"
            disabled={!hasData}
            onClick={onPrintReport}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border border-slate-400/25 bg-[#0B1222]/85 px-2.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-300/45 hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Printer className="h-3.5 w-3.5 text-slate-300" />
            <span>Print / PDF</span>
          </button>

          {/* Keyboard Shortcuts Popover */}
          <div ref={shortcutsRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setShortcutsOpen((prev) => !prev)}
              aria-label="Keyboard shortcuts"
              aria-expanded={shortcutsOpen}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border text-xs transition-colors ${
                shortcutsOpen
                  ? "border-blue-400/60 bg-blue-600/20 text-blue-200"
                  : "border-slate-400/25 bg-[#0B1222]/85 text-slate-300 hover:border-slate-300/45 hover:text-white"
              }`}
              title="Keyboard shortcuts"
            >
              <Keyboard className="h-4 w-4" />
            </button>

            {shortcutsOpen && (
              <div
                role="dialog"
                aria-label="Keyboard Shortcuts"
                className="absolute right-0 top-full z-40 mt-2 w-72 rounded-xl border border-slate-500/35 bg-[#0A1120]/96 p-3.5 shadow-xl shadow-black/60 backdrop-blur-md"
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-100">
                    Keyboard Shortcuts
                  </span>
                  <button
                    type="button"
                    onClick={() => setShortcutsOpen(false)}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                    aria-label="Close shortcuts"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <ul className="space-y-2">
                  {SHORTCUTS.map((item) => (
                    <li
                      key={item.key}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-slate-300">{item.label}</span>
                      <kbd className="rounded border border-slate-600/80 bg-[#070C17] px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-300">
                        {item.key}
                      </kbd>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dataset Preset Switcher (Flat Architectural Tiles, Keyboard Accessible) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 print:hidden">
        <SurfaceCard
          role="button"
          tabIndex={0}
          ariaPressed={activeMode === "portuguese"}
          ariaLabel={`Select Portuguese dataset, N=${porInfo?.total_rows ?? 649}`}
          accent={activeMode === "portuguese" ? "blue" : "default"}
          onClick={() => onSelectPreset("portuguese")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelectPreset("portuguese");
            }
          }}
          className={`cursor-pointer p-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
            activeMode === "portuguese"
              ? "bg-[#0F1B33]/90 ring-1 ring-blue-400/50"
              : "opacity-85 hover:opacity-100"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                  activeMode === "portuguese"
                    ? "border-blue-400/50 bg-blue-500/20 text-blue-300"
                    : "border-slate-700/80 bg-[#070C17]/80 text-slate-400"
                }`}
              >
                <BookOpen className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-semibold text-slate-100">
                    Portuguese
                  </span>
                  <span className="rounded bg-blue-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue-300">
                    N={porInfo?.total_rows ?? 649}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  UCI student-por.csv · Primary Cohort
                </p>
              </div>
            </div>
            <kbd className="rounded border border-slate-700/80 bg-[#070C17] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
              1
            </kbd>
          </div>
        </SurfaceCard>

        <SurfaceCard
          role="button"
          tabIndex={0}
          ariaPressed={activeMode === "mathematics"}
          ariaLabel={`Select Mathematics dataset, N=${matInfo?.total_rows ?? 395}`}
          accent={activeMode === "mathematics" ? "rose" : "default"}
          onClick={() => onSelectPreset("mathematics")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelectPreset("mathematics");
            }
          }}
          className={`cursor-pointer p-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
            activeMode === "mathematics"
              ? "bg-[#1A1220]/90 ring-1 ring-rose-400/45"
              : "opacity-85 hover:opacity-100"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                  activeMode === "mathematics"
                    ? "border-rose-400/50 bg-rose-500/15 text-rose-300"
                    : "border-slate-700/80 bg-[#070C17]/80 text-slate-400"
                }`}
              >
                <FileSpreadsheet className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-semibold text-slate-100">
                    Mathematics
                  </span>
                  <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                    N={matInfo?.total_rows ?? 395}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  UCI student-mat.csv · Zero-score sensitivity
                </p>
              </div>
            </div>
            <kbd className="rounded border border-slate-700/80 bg-[#070C17] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
              2
            </kbd>
          </div>
        </SurfaceCard>

        <SurfaceCard
          role="button"
          tabIndex={0}
          ariaLabel="Upload custom CSV dataset"
          accent={activeMode === "custom" ? "sky" : "default"}
          onClick={onOpenUploadModal}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onOpenUploadModal();
            }
          }}
          className={`cursor-pointer p-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
            activeMode === "custom"
              ? "bg-[#0D1A2D]/90 ring-1 ring-sky-400/50"
              : "opacity-90 hover:opacity-100"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                  activeMode === "custom"
                    ? "border-sky-400/50 bg-sky-500/20 text-sky-300"
                    : "border-slate-700/80 bg-[#070C17]/80 text-sky-400"
                }`}
              >
                <Upload className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate font-display text-sm font-semibold text-slate-100">
                    {activeMode === "custom" && customSubjectName
                      ? customSubjectName
                      : "Upload Custom CSV"}
                  </span>
                  {activeMode === "custom" && (
                    <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                      Custom
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400">
                  Auto-detects comma/semicolon G1, G2, G3
                </p>
              </div>
            </div>
          </div>
        </SurfaceCard>
      </div>
    </header>
  );
}

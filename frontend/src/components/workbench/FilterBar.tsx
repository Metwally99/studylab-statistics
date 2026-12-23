"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Filter,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import type { FilterOptions, FilterQueryState } from "@/lib/types";
import type { ActiveDatasetMode } from "./WorkbenchHeader";

interface FilterBarProps {
  filters: FilterQueryState;
  filterOptions: FilterOptions;
  activeMode: ActiveDatasetMode;
  zeroScoreCount?: number;
  studentCount?: number;
  totalBeforeFilters?: number;
  isLoading: boolean;
  onChangeFilters: (next: FilterQueryState) => void;
  onResetFilters: () => void;
}

const STUDYTIME_LABELS: Record<string, string> = {
  "1": "1 (< 2 hrs/wk)",
  "2": "2 (2–5 hrs/wk)",
  "3": "3 (5–10 hrs/wk)",
  "4": "4 (> 10 hrs/wk)",
};

const SCHOOL_LABELS: Record<string, string> = {
  GP: "GP (Gabriel Pereira)",
  MS: "MS (Mousinho da Silveira)",
};

const SEX_LABELS: Record<string, string> = {
  F: "Female (F)",
  M: "Male (M)",
};

export function FilterBar({
  filters,
  filterOptions,
  activeMode,
  zeroScoreCount,
  studentCount,
  totalBeforeFilters,
  isLoading,
  onChangeFilters,
  onResetFilters,
}: FilterBarProps) {
  const [cohortExpanded, setCohortExpanded] = useState(false);

  const cohortActiveCount = [
    filters.school,
    filters.sex,
    filters.studytime,
    filters.schoolsup,
    filters.internet,
  ].filter(Boolean).length;

  const totalActiveFilters =
    cohortActiveCount +
    (filters.exclude_zeros ? 1 : 0) +
    (filters.exclude_outliers ? 1 : 0) +
    (filters.alpha !== 0.05 ? 1 : 0);

  const isCustom = activeMode === "custom";

  return (
    <SurfaceCard className="p-3.5 print:hidden">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Sensitivity Toggles */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <SlidersHorizontal className="h-3.5 w-3.5 text-blue-400" />
            Sensitivity
          </span>

          {/* Exclude Zero Scores Toggle */}
          <button
            type="button"
            disabled={isCustom || isLoading}
            onClick={() =>
              onChangeFilters({
                ...filters,
                exclude_zeros: !filters.exclude_zeros,
              })
            }
            aria-pressed={filters.exclude_zeros}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              filters.exclude_zeros
                ? "border-amber-400/55 bg-amber-500/15 text-amber-200"
                : "border-slate-700/80 bg-[#070C17]/75 text-slate-300 hover:border-amber-400/40 hover:text-amber-100"
            }`}
          >
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                filters.exclude_zeros ? "bg-amber-400" : "bg-slate-600"
              }`}
            />
            <span>Exclude Zero Scores</span>
            {!filters.exclude_zeros && typeof zeroScoreCount === "number" && (
              <span className="rounded bg-[#070C17] px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                {zeroScoreCount}
              </span>
            )}
            <kbd className="hidden rounded border border-slate-700 bg-[#070C17] px-1 py-0.5 font-mono text-[9px] text-slate-400 sm:inline">
              Z
            </kbd>
          </button>

          {/* Exclude Outliers Toggle */}
          <button
            type="button"
            disabled={isCustom || isLoading}
            onClick={() =>
              onChangeFilters({
                ...filters,
                exclude_outliers: !filters.exclude_outliers,
              })
            }
            aria-pressed={filters.exclude_outliers}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              filters.exclude_outliers
                ? "border-rose-400/55 bg-rose-500/15 text-rose-200"
                : "border-slate-700/80 bg-[#070C17]/75 text-slate-300 hover:border-rose-400/40 hover:text-rose-100"
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
            <span title="Exclude rows with any score beyond the 1.5 × IQR fences or |z| > 3">Exclude Outliers</span>
          </button>
        </div>

        {/* Right Controls: Cohort Collapsible + Active Count + Reset */}
        <div className="flex flex-wrap items-center gap-2">
          {typeof studentCount === "number" &&
            typeof totalBeforeFilters === "number" && (
              <span className="rounded-lg border border-slate-700/80 bg-[#070C17]/80 px-2.5 py-1 font-mono text-[11px] text-slate-300">
                Cohort:{" "}
                <strong className="text-blue-300">{studentCount}</strong> /{" "}
                {totalBeforeFilters}
              </span>
            )}

          {!isCustom && (
            <button
              type="button"
              onClick={() => setCohortExpanded((prev) => !prev)}
              aria-expanded={cohortExpanded}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                cohortExpanded || cohortActiveCount > 0
                  ? "border-blue-400/45 bg-blue-500/15 text-blue-200"
                  : "border-slate-700/80 bg-[#070C17]/75 text-slate-300 hover:border-slate-500"
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Cohort Filters</span>
              {cohortActiveCount > 0 && (
                <span className="rounded-full bg-blue-500/25 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue-200">
                  {cohortActiveCount}
                </span>
              )}
              {cohortExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}

          {totalActiveFilters > 0 && !isCustom && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#070C17]/75 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-rose-400/45 hover:text-rose-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset ({totalActiveFilters})</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Cohort Selectors */}
      {cohortExpanded && !isCustom && (
        <div className="mt-3.5 grid grid-cols-2 gap-3 border-t border-slate-800/90 pt-3.5 sm:grid-cols-3 lg:grid-cols-6">
          <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-400">
            School
            <select
              value={filters.school}
              disabled={isLoading}
              onChange={(e) =>
                onChangeFilters({ ...filters, school: e.target.value })
              }
              className="rounded-lg border border-slate-700/80 bg-[#070C17] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-400 focus:outline-none"
            >
              <option value="">All Schools</option>
              {filterOptions.school.map((opt) => (
                <option key={opt} value={opt}>
                  {SCHOOL_LABELS[opt] ?? opt}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-400">
            Sex
            <select
              value={filters.sex}
              disabled={isLoading}
              onChange={(e) =>
                onChangeFilters({ ...filters, sex: e.target.value })
              }
              className="rounded-lg border border-slate-700/80 bg-[#070C17] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-400 focus:outline-none"
            >
              <option value="">All</option>
              {filterOptions.sex.map((opt) => (
                <option key={opt} value={opt}>
                  {SEX_LABELS[opt] ?? opt}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-400">
            Study Time
            <select
              value={filters.studytime}
              disabled={isLoading}
              onChange={(e) =>
                onChangeFilters({ ...filters, studytime: e.target.value })
              }
              className="rounded-lg border border-slate-700/80 bg-[#070C17] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-400 focus:outline-none"
            >
              <option value="">All Levels</option>
              {filterOptions.studytime.map((opt) => (
                <option key={opt} value={opt}>
                  {STUDYTIME_LABELS[opt] ?? opt}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-400">
            Extra Support
            <select
              value={filters.schoolsup}
              disabled={isLoading}
              onChange={(e) =>
                onChangeFilters({ ...filters, schoolsup: e.target.value })
              }
              className="rounded-lg border border-slate-700/80 bg-[#070C17] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-400 focus:outline-none"
            >
              <option value="">All</option>
              {filterOptions.schoolsup.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === "yes" ? "Yes (Supported)" : "No"}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-400">
            Internet Access
            <select
              value={filters.internet}
              disabled={isLoading}
              onChange={(e) =>
                onChangeFilters({ ...filters, internet: e.target.value })
              }
              className="rounded-lg border border-slate-700/80 bg-[#070C17] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-400 focus:outline-none"
            >
              <option value="">All</option>
              {filterOptions.internet.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === "yes" ? "Yes" : "No"}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-400">
            Significance (<span className="normal-case">α</span>)
            <select
              value={String(filters.alpha)}
              disabled={isLoading}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  alpha: parseFloat(e.target.value),
                })
              }
              className="rounded-lg border border-slate-700/80 bg-[#070C17] px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-blue-400 focus:outline-none"
            >
              <option value="0.05">α = 0.05</option>
              <option value="0.01">α = 0.01</option>
              <option value="0.1">α = 0.10</option>
            </select>
          </label>
        </div>
      )}

      {isCustom && (
        <p className="mt-2 text-[11px] text-sky-300/85">
          Viewing custom uploaded CSV dataset. To change sensitivity flags on custom
          data, re-upload via the Upload Custom CSV tile above.
        </p>
      )}
    </SurfaceCard>
  );
}

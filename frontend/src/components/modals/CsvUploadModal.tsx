"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, FileSpreadsheet, Loader2, Upload, X } from "lucide-react";
import { uploadCsvAnalysis } from "@/lib/api";
import type { AnalysisResponse } from "@/lib/types";

interface CsvUploadModalProps {
  open: boolean;
  defaultAlpha: number;
  onClose: () => void;
  onSuccess: (
    result: AnalysisResponse,
    alternate: AnalysisResponse | null,
  ) => void;
}

export function CsvUploadModal({
  open,
  defaultAlpha,
  onClose,
  onSuccess,
}: CsvUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [columns, setColumns] = useState<string[]>([]);
  useEffect(() => {
    if (!file) return;
    let active = true;
    setColumns([]);
    setColG1("G1");
    setColG2("G2");
    setColG3("G3");
    file
      .slice(0, 16384)
      .text()
      .then((text) => {
        if (!active) return;
        const header = text.split(/\r?\n/, 1)[0].trim();
        const names = header
          .split(/[,;\t](?=(?:[^"]*"[^"]*")*[^"]*$)/)
          .map((v) => v.trim().replace(/^"|"$/g, "").replace(/""/g, '"'));
        setColumns(names);
        const measures = names.filter(
          (v) =>
            !/^(id|student_id|athlete_id|patient|subject|participant_id)$/i.test(
              v,
            ),
        );
        if (
          measures.length === 3 &&
          !["G1", "G2", "G3"].every((v) => names.includes(v))
        ) {
          setColG1(measures[0]);
          setColG2(measures[1]);
          setColG3(measures[2]);
        }
      })
      .catch(() => {
        if (active)
          setError("Could not preview column names. Enter them manually.");
      });
    return () => {
      active = false;
    };
  }, [file]);
  const [dragging, setDragging] = useState(false);
  const [subjectName, setSubjectName] = useState("");
  const [colG1, setColG1] = useState("G1");
  const [colG2, setColG2] = useState("G2");
  const [colG3, setColG3] = useState("G3");
  const [excludeZeros, setExcludeZeros] = useState(false);
  const [excludeOutliers, setExcludeOutliers] = useState(false);
  const [preference, setPreference] = useState("neutral");
  const [alpha, setAlpha] = useState(defaultAlpha);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAlpha(defaultAlpha);
  }, [defaultAlpha]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleFilePicked = (picked: File | null) => {
    if (!picked) return;
    setPreference("neutral");
    setFile(picked);
    setError(null);
    if (
      !subjectName.trim() ||
      subjectName === file?.name.replace(/\.csv$/i, "").replace(/[_-]+/g, " ")
    ) {
      const cleanName = picked.name
        .replace(/\.csv$/i, "")
        .replace(/[_-]+/g, " ");
      setSubjectName(cleanName);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) handleFilePicked(dropped);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Please select or drop a CSV file first.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        preference,
        file,
        subject_name: subjectName.trim() || file.name.replace(/\.csv$/i, ""),
        col_g1: colG1.trim() || "G1",
        col_g2: colG2.trim() || "G2",
        col_g3: colG3.trim() || "G3",
        exclude_zeros: excludeZeros,
        exclude_outliers: excludeOutliers,
        alpha,
      };
      const res = await uploadCsvAnalysis(payload);
      const alternate =
        excludeZeros ||
        res.assumptions.outliers.zero_score_students ||
        excludeOutliers
          ? await uploadCsvAnalysis({
              ...payload,
              exclude_zeros: !excludeZeros,
            }).catch(() => null)
          : res;
      onSuccess(res, alternate);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to analyze the uploaded CSV file.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Upload Custom CSV for Repeated Measures ANOVA"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm print:hidden"
      onClick={() => !submitting && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] overflow-y-auto w-full max-w-lg rounded-xl border border-slate-500/35 bg-[#0B1222]/96 p-6 shadow-2xl shadow-black/70 backdrop-blur-md"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-400/35 bg-blue-500/15 text-blue-300">
              <Upload className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-50">
                Upload repeated measurements
              </h2>
              <p className="text-xs text-slate-400">
                Supports comma (<code>,</code>) or semicolon (<code>;</code>)
                delimiters
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Drag and drop zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
              dragging
                ? "border-blue-400 bg-blue-500/10"
                : file
                  ? "border-emerald-400/50 bg-emerald-500/5"
                  : "border-slate-700 bg-[#070C17]/80 hover:border-blue-400/50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => handleFilePicked(e.target.files?.[0] || null)}
            />
            <FileSpreadsheet
              className={`h-8 w-8 ${
                file ? "text-emerald-400" : "text-blue-400"
              }`}
            />
            {file ? (
              <div>
                <p className="font-mono text-xs font-semibold text-emerald-200">
                  {file.name}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {(file.size / 1024).toFixed(1)} KB · Click or drop to replace
                </p>
              </div>
            ) : (
              <div>
                <p className="text-xs font-semibold text-slate-200">
                  Drag &amp; drop your CSV file here, or click to browse
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Must contain 3 numeric repeated-measures columns (≥ 3 rows)
                </p>
              </div>
            )}
          </div>

          {/* Subject Name */}
          <label className="block text-xs font-medium text-slate-300">
            Subject / Dataset Label
            <input
              type="text"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="e.g., Physics Fall 2026"
              className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-[#070C17] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-400 focus:outline-none"
            />
          </label>

          {columns.length > 0 && (
            <p className="text-xs text-sky-200">
              Check the order of the three measurements before analyzing.
            </p>
          )}
          <datalist id="csv-headers">
            {columns.map((v, i) => (
              <option key={i} value={v} />
            ))}
          </datalist>
          <div className="grid grid-cols-3 gap-3">
            <label className="block text-xs font-medium text-slate-300">
              Period 1 Column
              <input
                type="text"
                list="csv-headers"
                value={colG1}
                onChange={(e) => setColG1(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-[#070C17] px-3 py-2 font-mono text-xs text-blue-200 focus:border-blue-400 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-slate-300">
              Period 2 Column
              <input
                type="text"
                list="csv-headers"
                value={colG2}
                onChange={(e) => setColG2(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-[#070C17] px-3 py-2 font-mono text-xs text-sky-200 focus:border-sky-400 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-slate-300">
              Period 3 Column
              <input
                type="text"
                list="csv-headers"
                value={colG3}
                onChange={(e) => setColG3(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-[#070C17] px-3 py-2 font-mono text-xs text-emerald-200 focus:border-emerald-400 focus:outline-none"
              />
            </label>
          </div>

          <label className="block text-sm text-slate-200">
            How should scores be interpreted?
            <select
              className="ml-2 rounded border border-slate-600 bg-slate-900 p-2"
              value={preference}
              onChange={(e) => setPreference(e.target.value)}
            >
              <option value="neutral">
                Report increases and decreases only
              </option>
              <option value="higher">
                Higher is better (grades, strength)
              </option>
              <option value="lower">
                Lower is better (anxiety, reaction time)
              </option>
            </select>
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#070C17]/80 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={excludeZeros}
                  onChange={(e) => setExcludeZeros(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 accent-amber-400"
                />
                Exclude Zero Scores
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={excludeOutliers}
                  onChange={(e) => setExcludeOutliers(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 accent-rose-400"
                />
                Exclude Outliers
              </label>
            </div>

            <select
              value={String(alpha)}
              onChange={(e) => setAlpha(parseFloat(e.target.value))}
              aria-label="Significance alpha"
              className="rounded-lg border border-slate-700 bg-[#0B1222] px-2 py-1 font-mono text-[11px] text-slate-200"
            >
              <option value="0.05">α = 0.05</option>
              <option value="0.01">α = 0.01</option>
              <option value="0.1">α = 0.10</option>
            </select>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-400/40 bg-rose-950/40 p-3 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !file}
              className="inline-flex items-center gap-2 rounded-lg border border-blue-400/50 bg-blue-600 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Running RM-ANOVA...</span>
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  <span>Analyze CSV</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { HelpCircle, X } from "lucide-react";
import { KatexFormula } from "./KatexFormula";

export type StatTermKey =
  | "sphericity"
  | "greenhouse_geisser"
  | "partial_eta_squared"
  | "bonferroni"
  | "friedman"
  | "shapiro_wilk"
  | "cohens_d";

interface TermDefinition {
  title: string;
  formula: string;
  explanation: string;
  accent: string;
}

const STAT_TERMS: Record<StatTermKey, TermDefinition> = {
  sphericity: {
    title: "Mauchly's Test of Sphericity",
    formula: "W = \\frac{\\det(S_c)}{(\\mathrm{tr}(S_c)/p)^p}",
    explanation:
      "Checks whether the variances of differences between every pair of grading periods (G1–G2, G2–G3, G1–G3) are equal; if p ≤ α, degrees of freedom must be adjusted.",
    accent: "text-amber-300",
  },
  greenhouse_geisser: {
    title: "Greenhouse-Geisser Correction (ε)",
    formula:
      "\\hat{\\varepsilon}_{GG} = \\frac{(\\mathrm{tr}(S_{dc}))^2}{(k-1)\\,\\mathrm{tr}(S_{dc}^2)}",
    explanation:
      "Scales down the ANOVA degrees of freedom by ε (≤ 1) when sphericity is violated, yielding a conservative, accurate p-value that guards against false positives.",
    accent: "text-amber-300",
  },
  partial_eta_squared: {
    title: "Partial Eta Squared (ηp²)",
    formula: "\\eta_p^2 = \\frac{SS_{\\text{time}}}{SS_{\\text{time}} + SS_{\\text{error}}}",
    explanation:
      "Measures the proportion of within-subject score variance explained by grading period progression (Small ≈ 0.01, Medium ≈ 0.06, Large ≥ 0.14).",
    accent: "text-sky-300",
  },
  bonferroni: {
    title: "Bonferroni Post-Hoc Adjustment",
    formula: "p_{\\text{adj}} = \\min(1,\\; m \\cdot p_{\\text{raw}}), \\quad m = 3",
    explanation:
      "Multiplies each pairwise paired t-test p-value by the number of comparisons (3) to control the family-wise Type I error rate across G1, G2, and G3.",
    accent: "text-blue-300",
  },
  friedman: {
    title: "Friedman Non-Parametric Test",
    formula:
      "\\chi^2_F = \\frac{12}{Nk(k+1)}\\sum_{j=1}^k R_j^2 - 3N(k+1)",
    explanation:
      "Rank-based repeated-measures check that requires no normality assumption, confirming whether the parametric RM-ANOVA conclusion is robust to skewed grades.",
    accent: "text-emerald-300",
  },
  shapiro_wilk: {
    title: "Shapiro-Wilk Normality Test",
    formula: "W = \\frac{\\left(\\sum a_i x_{(i)}\\right)^2}{\\sum (x_i - \\bar{x})^2}",
    explanation:
      "Checks the distribution of scores in one period. Repeated measures ANOVA concerns within-student contrasts, which this test does not assess directly.",
    accent: "text-blue-300",
  },
  cohens_d: {
    title: "Paired Cohen's d (d_z)",
    formula: "d_z = \\frac{\\bar{D}}{s_D}",
    explanation:
      "Standardized magnitude of within-student score change between two periods, expressed in standard deviations of the paired difference scores.",
    accent: "text-sky-300",
  },
};

interface StatTermPopoverProps {
  term: StatTermKey;
  align?: "left" | "right" | "center";
}

export function StatTermPopover({
  term,
  align = "center",
}: StatTermPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const info = STAT_TERMS[term];

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const alignClass =
    align === "left"
      ? "left-0"
      : align === "right"
        ? "right-0"
        : "left-1/2 -translate-x-1/2";

  return (
    <span
      ref={containerRef}
      className="relative inline-flex items-center align-middle print:hidden"
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        aria-label={`Explain ${info.title}`}
        aria-expanded={open}
        className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-700/70 hover:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-400/70"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={info.title}
          onClick={(e) => e.stopPropagation()}
          className={`absolute top-full z-40 mt-2 w-72 rounded-xl border border-slate-500/35 bg-[#0A1120]/96 p-3.5 text-left shadow-xl shadow-black/60 backdrop-blur-md ${alignClass}`}
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <span className={`text-xs font-semibold normal-case ${info.accent}`}>
              {info.title}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close explanation"
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mb-2.5 rounded-lg border border-slate-700/80 bg-[#070C17] px-2.5 py-2 text-center text-xs normal-case text-slate-100">
            <KatexFormula tex={info.formula} displayMode />
          </div>

          <p className="text-[11.5px] font-normal normal-case leading-relaxed text-slate-300">
            {info.explanation}
          </p>
        </div>
      )}
    </span>
  );
}

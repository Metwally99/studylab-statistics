"use client";

import { useMemo } from "react";
import katex from "katex";

interface KatexFormulaProps {
  tex: string;
  displayMode?: boolean;
  className?: string;
}

export function KatexFormula({
  tex,
  displayMode = false,
  className = "",
}: KatexFormulaProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode,
        throwOnError: false,
        strict: "ignore",
        trust: false,
      });
    } catch {
      return tex;
    }
  }, [tex, displayMode]);

  return (
    <span
      className={`katex-rendered ${displayMode ? "block overflow-x-auto py-1" : "inline-block align-middle"} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

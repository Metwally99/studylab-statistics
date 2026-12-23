"use client";

import React from "react";

export type SurfaceAccent = "default" | "blue" | "sky" | "emerald" | "amber" | "rose";

interface SurfaceCardProps {
  children: React.ReactNode;
  className?: string;
  accent?: SurfaceAccent;
  onClick?: () => void;
  role?: React.AriaRole;
  tabIndex?: number;
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
  ariaPressed?: boolean;
  ariaLabel?: string;
}

const ACCENT_BORDERS: Record<SurfaceAccent, string> = {
  default: "border-slate-400/20 hover:border-slate-300/35",
  blue: "border-blue-400/30 hover:border-blue-400/45",
  sky: "border-sky-400/30 hover:border-sky-400/45",
  emerald: "border-emerald-400/30 hover:border-emerald-400/45",
  amber: "border-amber-400/35 hover:border-amber-400/50",
  rose: "border-rose-400/35 hover:border-rose-400/50",
};

/**
 * Calm, architectural dark-navy engineering surface card.
 * Intentionally flat (no 3D hover tilt, no cursor spotlight, no neon halo).
 */
export function SurfaceCard({
  children,
  className = "",
  accent = "default",
  onClick,
  role,
  tabIndex,
  onKeyDown,
  ariaPressed,
  ariaLabel,
}: SurfaceCardProps) {
  return (
    <div
      role={role}
      tabIndex={tabIndex}
      aria-pressed={ariaPressed}
      aria-label={ariaLabel}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={`surface-card relative rounded-xl border bg-[#0B1222]/74 backdrop-blur-md transition-colors duration-150 ${ACCENT_BORDERS[accent]} ${className}`}
    >
      {children}
    </div>
  );
}

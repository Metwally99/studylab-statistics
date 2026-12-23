"use client";

import { CheckCircle2, AlertTriangle, Info } from "lucide-react";

export interface ToastMessage {
  id: number;
  text: string;
  tone?: "success" | "warning" | "info";
}

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  const tone = toast.tone || "success";
  const styles =
    tone === "success"
      ? "border-emerald-400/40 bg-[#0A1A1A]/95 text-emerald-200"
      : tone === "warning"
        ? "border-amber-400/40 bg-[#1B160A]/95 text-amber-200"
        : "border-blue-400/40 bg-[#0A1526]/95 text-blue-200";

  const Icon =
    tone === "success"
      ? CheckCircle2
      : tone === "warning"
        ? AlertTriangle
        : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 print:hidden"
    >
      <div
        className={`flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-medium shadow-lg shadow-black/50 backdrop-blur-md transition-all ${styles}`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span>{toast.text}</span>
      </div>
    </div>
  );
}

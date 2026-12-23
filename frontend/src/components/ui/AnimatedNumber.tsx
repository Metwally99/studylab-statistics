"use client";

import { useEffect, useRef, useState } from "react";

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  signed?: boolean;
  durationMs?: number;
  className?: string;
}

export function AnimatedNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  signed = false,
  durationMs = 520,
  className = "",
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const prevValueRef = useRef<number>(value);

  useEffect(() => {
    if (!Number.isFinite(value)) {
      setDisplayValue(value);
      prevValueRef.current = value;
      return;
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      setDisplayValue(value);
      prevValueRef.current = value;
      return;
    }

    const startValue = Number.isFinite(prevValueRef.current)
      ? prevValueRef.current
      : 0;
    const delta = value - startValue;
    if (Math.abs(delta) < 1e-9) {
      setDisplayValue(value);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease-out for crisp deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(startValue + delta * eased);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(value);
        prevValueRef.current = value;
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      prevValueRef.current = value;
    };
  }, [value, durationMs]);

  if (!Number.isFinite(displayValue)) {
    return <span className={className}>—</span>;
  }

  const formatted = displayValue.toFixed(decimals);
  const signPrefix = signed && displayValue > 0 ? "+" : "";

  return (
    <span className={className}>
      {prefix}
      {signPrefix}
      {formatted}
      {suffix}
    </span>
  );
}

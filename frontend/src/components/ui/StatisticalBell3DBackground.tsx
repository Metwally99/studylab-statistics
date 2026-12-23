"use client";

import { useEffect, useRef } from "react";
import type { PeriodDescriptive } from "@/lib/types";

export type Bell3DMode = "intro" | "backdrop" | "showcase";

interface StatisticalBell3DBackgroundProps {
  descriptives?: PeriodDescriptive[];
  mode?: Bell3DMode;
}

interface CurveSpec {
  period: "G1" | "G2" | "G3";
  z: number;
  mean: number;
  sd: number;
  mu: number;
  sigma: number;
  amp: number;
  strokeRgb: [number, number, number];
  fillRgb: [number, number, number];
  baseStrokeAlpha: number;
  baseFillAlpha: number;
}

interface ModeTarget {
  scaleFactor: number;
  centerYRatio: number;
  curveOpacity: number;
  fillAlphaScale: number;
  axisLabelAlpha: number;
  peakLabelAlpha: number;
  orbitSpeed: number;
}

const MODE_TARGETS: Record<Bell3DMode, ModeTarget> = {
  intro: {
    scaleFactor: 0.39,
    centerYRatio: 0.55,
    curveOpacity: 1.0,
    fillAlphaScale: 1.65,
    axisLabelAlpha: 0.76,
    peakLabelAlpha: 0.96,
    orbitSpeed: 0.0042,
  },
  backdrop: {
    scaleFactor: 0.35,
    centerYRatio: 0.56,
    curveOpacity: 0.62,
    fillAlphaScale: 0.95,
    axisLabelAlpha: 0,
    peakLabelAlpha: 0.62,
    orbitSpeed: 0.0014,
  },
  showcase: {
    scaleFactor: 0.45,
    centerYRatio: 0.49,
    curveOpacity: 1.0,
    fillAlphaScale: 1.65,
    axisLabelAlpha: 0.82,
    peakLabelAlpha: 0.98,
    orbitSpeed: 0.0022,
  },
};

const DEFAULT_PERIODS: Array<{
  period: "G1" | "G2" | "G3";
  mean: number;
  sd: number;
}> = [
  { period: "G1", mean: 11.4, sd: 2.75 },
  { period: "G2", mean: 11.57, sd: 2.91 },
  { period: "G3", mean: 11.91, sd: 3.23 },
];

const CURVE_PALETTE: Record<
  "G1" | "G2" | "G3",
  {
    z: number;
    strokeRgb: [number, number, number];
    fillRgb: [number, number, number];
    baseStrokeAlpha: number;
    baseFillAlpha: number;
  }
> = {
  G1: {
    z: -1.12,
    strokeRgb: [96, 165, 250], // Steel Blue #60A5FA
    fillRgb: [59, 130, 246],
    baseStrokeAlpha: 0.84,
    baseFillAlpha: 0.14,
  },
  G2: {
    z: 0.0,
    strokeRgb: [56, 189, 248], // Crisp Sky #38BDF8
    fillRgb: [14, 165, 233],
    baseStrokeAlpha: 0.88,
    baseFillAlpha: 0.15,
  },
  G3: {
    z: 1.12,
    strokeRgb: [52, 211, 153], // Calm Emerald #34D399
    fillRgb: [16, 185, 129],
    baseStrokeAlpha: 0.92,
    baseFillAlpha: 0.16,
  },
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function rgba(rgb: [number, number, number], alpha: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

function buildTargetCurves(descriptives?: PeriodDescriptive[]): CurveSpec[] {
  const source = DEFAULT_PERIODS.map((fallback) => {
    const live = descriptives?.find((d) => d.period === fallback.period);
    return {
      period: fallback.period,
      mean: live && Number.isFinite(live.mean) ? live.mean : fallback.mean,
      sd:
        live && Number.isFinite(live.sd) && live.sd > 0.1
          ? live.sd
          : fallback.sd,
    };
  });

  const centerMean = (source[0].mean + source[1].mean + source[2].mean) / 3;

  return source.map((item) => {
    const pal = CURVE_PALETTE[item.period];
    const relShift = (item.mean - centerMean) * 1.85;
    const mu = clamp(relShift, -1.05, 1.05);
    const sigma = clamp(0.36 + (item.sd / 6.2) * 0.28, 0.38, 0.72);
    const amp = clamp(1.92 - (item.sd / 6.0) * 0.45, 1.18, 1.82);

    return {
      period: item.period,
      z: pal.z,
      mean: item.mean,
      sd: item.sd,
      mu,
      sigma,
      amp,
      strokeRgb: pal.strokeRgb,
      fillRgb: pal.fillRgb,
      baseStrokeAlpha: pal.baseStrokeAlpha,
      baseFillAlpha: pal.baseFillAlpha,
    };
  });
}

export function StatisticalBell3DBackground({
  descriptives,
  mode = "backdrop",
}: StatisticalBell3DBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<Bell3DMode>(mode);
  const targetCurvesRef = useRef<CurveSpec[]>(buildTargetCurves(descriptives));
  const currentCurvesRef = useRef<CurveSpec[]>(
    buildTargetCurves(descriptives).map((c) => ({ ...c }))
  );
  const redrawStaticRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    modeRef.current = mode;
    redrawStaticRef.current?.();
  }, [mode]);

  useEffect(() => {
    targetCurvesRef.current = buildTargetCurves(descriptives);
    redrawStaticRef.current?.();
  }, [descriptives]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionQuery.matches;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const initialTarget = MODE_TARGETS[modeRef.current];
    const visual = { ...initialTarget };

    // Continuous camera state — never unmounts or snaps across mode transitions
    const cam = {
      rotY: -0.58,
      rotX: 0.42,
      targetRotY: -0.58,
      targetRotX: 0.42,
      parallaxY: 0,
      parallaxX: 0,
      dragging: false,
      lastX: 0,
      lastY: 0,
      t: 0,
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const project = (
      x: number,
      y: number,
      z: number,
      scale: number,
      centerY: number
    ): { sx: number; sy: number; z: number; p: number } => {
      const cy = Math.cos(cam.rotY);
      const sy = Math.sin(cam.rotY);
      const cx = Math.cos(cam.rotX);
      const sx = Math.sin(cam.rotX);

      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const y2 = y * cx - z1 * sx;
      const z2 = y * sx + z1 * cx;

      const fov = 5.4;
      const p = fov / (fov + z2 + 2.3);
      return {
        sx: width * 0.51 + x1 * scale * p,
        sy: centerY - y2 * scale * p,
        z: z2,
        p,
      };
    };

    const drawFrame = () => {
      const targetVisual = MODE_TARGETS[modeRef.current];
      const lerp = reducedMotion ? 1 : 0.065;

      visual.scaleFactor += (targetVisual.scaleFactor - visual.scaleFactor) * lerp;
      visual.centerYRatio +=
        (targetVisual.centerYRatio - visual.centerYRatio) * lerp;
      visual.curveOpacity +=
        (targetVisual.curveOpacity - visual.curveOpacity) * lerp;
      visual.fillAlphaScale +=
        (targetVisual.fillAlphaScale - visual.fillAlphaScale) * lerp;
      visual.axisLabelAlpha +=
        (targetVisual.axisLabelAlpha - visual.axisLabelAlpha) * lerp;
      visual.peakLabelAlpha +=
        (targetVisual.peakLabelAlpha - visual.peakLabelAlpha) * lerp;
      visual.orbitSpeed += (targetVisual.orbitSpeed - visual.orbitSpeed) * lerp;

      const scale = Math.min(width, height) * visual.scaleFactor;
      const centerY = height * visual.centerYRatio;
      const y0 = -0.85;

      // Deep midnight navy gradient background (#070C17 -> #0D1526)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, "#070C17");
      bgGrad.addColorStop(1, "#0D1526");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Isometric 3D XYZ statistical coordinate grid
      const gridAlpha = 0.08 + 0.06 * visual.curveOpacity;
      ctx.strokeStyle = `rgba(148, 163, 184, ${gridAlpha.toFixed(3)})`;
      ctx.lineWidth = 1;
      for (let i = -3; i <= 3; i++) {
        const g = i * 0.65;
        let a = project(g, y0, -1.95, scale, centerY);
        let b = project(g, y0, 1.95, scale, centerY);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();

        a = project(-1.95, y0, g, scale, centerY);
        b = project(1.95, y0, g, scale, centerY);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }

      // 3D Axes
      const axisAlpha = 0.24 + 0.22 * visual.curveOpacity;
      ctx.strokeStyle = `rgba(148, 163, 184, ${axisAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.25;
      const origin = project(-1.95, y0, -1.95, scale, centerY);
      const ax = project(2.15, y0, -1.95, scale, centerY);
      const ay = project(-1.95, 1.15, -1.95, scale, centerY);
      const az = project(-1.95, y0, 2.15, scale, centerY);

      ctx.beginPath();
      ctx.moveTo(origin.sx, origin.sy);
      ctx.lineTo(ax.sx, ax.sy);
      ctx.moveTo(origin.sx, origin.sy);
      ctx.lineTo(ay.sx, ay.sy);
      ctx.moveTo(origin.sx, origin.sy);
      ctx.lineTo(az.sx, az.sy);
      ctx.stroke();

      ctx.fillStyle = `rgba(203, 213, 225, ${visual.axisLabelAlpha.toFixed(3)})`;
      ctx.font = '500 11px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText("Relative score", ax.sx + 6, ax.sy + 3);
      if (modeRef.current === "showcase" || ay.sy > 152) {
        ctx.fillText("Density f(x)", ay.sx - 24, ay.sy - 8);
      }
      ctx.fillText("Period", az.sx + 6, az.sy + 4);

      // Smoothly interpolate curves toward current cohort descriptives
      const targets = targetCurvesRef.current;
      const current = currentCurvesRef.current;

      for (let idx = 0; idx < 3; idx++) {
        current[idx].mean += (targets[idx].mean - current[idx].mean) * lerp;
        current[idx].sd += (targets[idx].sd - current[idx].sd) * lerp;
        current[idx].mu += (targets[idx].mu - current[idx].mu) * lerp;
        current[idx].sigma += (targets[idx].sigma - current[idx].sigma) * lerp;
        current[idx].amp += (targets[idx].amp - current[idx].amp) * lerp;
      }

      // Depth-sort G1, G2, G3 curves back-to-front
      const ordered = [...current].sort((a, b) => {
        const pa = project(a.mu, y0, a.z, scale, centerY);
        const pb = project(b.mu, y0, b.z, scale, centerY);
        return pb.z - pa.z;
      });

      const steps = 48;
      for (const s of ordered) {
        const breathe = reducedMotion
          ? 1
          : 1 + 0.025 * Math.sin(cam.t * 1.2 + s.z);
        const ptsTop: Array<{ sx: number; sy: number }> = [];
        const ptsBase: Array<{ sx: number; sy: number }> = [];

        for (let i = 0; i <= steps; i++) {
          const x = -1.9 + (3.8 * i) / steps;
          const pdf =
            Math.exp(-0.5 * Math.pow((x - s.mu) / s.sigma, 2)) *
            s.amp *
            breathe;
          ptsTop.push(project(x, y0 + pdf, s.z, scale, centerY));
          ptsBase.push(project(x, y0, s.z, scale, centerY));
        }

        const fillAlpha = s.baseFillAlpha * visual.fillAlphaScale;
        const strokeAlpha = s.baseStrokeAlpha * visual.curveOpacity;

        // Translucent filled density surface
        ctx.beginPath();
        ctx.moveTo(ptsBase[0].sx, ptsBase[0].sy);
        for (let i = 0; i <= steps; i++) {
          ctx.lineTo(ptsTop[i].sx, ptsTop[i].sy);
        }
        ctx.lineTo(ptsBase[steps].sx, ptsBase[steps].sy);
        ctx.closePath();
        ctx.fillStyle = rgba(s.fillRgb, fillAlpha);
        ctx.fill();

        // Vertical statistical density slice ticks
        ctx.strokeStyle = rgba(s.strokeRgb, strokeAlpha * 0.34);
        ctx.lineWidth = 1;
        for (let i = 4; i < steps; i += 4) {
          ctx.beginPath();
          ctx.moveTo(ptsBase[i].sx, ptsBase[i].sy);
          ctx.lineTo(ptsTop[i].sx, ptsTop[i].sy);
          ctx.stroke();
        }

        // Crisp density ridge curve
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          if (i === 0) ctx.moveTo(ptsTop[i].sx, ptsTop[i].sy);
          else ctx.lineTo(ptsTop[i].sx, ptsTop[i].sy);
        }
        ctx.strokeStyle = rgba(s.strokeRgb, strokeAlpha);
        ctx.lineWidth = 2.0 + 0.5 * visual.curveOpacity;
        ctx.stroke();

        // Peak marker dot + live μ label
        const peak = project(s.mu, y0 + s.amp * breathe, s.z, scale, centerY);
        ctx.fillStyle = rgba(s.strokeRgb, strokeAlpha);
        ctx.beginPath();
        ctx.arc(peak.sx, peak.sy, 3.6 + 0.8 * visual.curveOpacity, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = rgba(s.strokeRgb, visual.peakLabelAlpha);
        ctx.font = '600 11px "IBM Plex Mono", ui-monospace, monospace';
        ctx.fillText(
          `${s.period} (μ=${s.mean.toFixed(2)})`,
          peak.sx + 8,
          peak.sy - 6
        );
      }

      // Dashed peak-to-peak ANOVA trend line connecting G1 -> G2 -> G3
      const peaks = current.map((s) => {
        const breathe = reducedMotion
          ? 1
          : 1 + 0.025 * Math.sin(cam.t * 1.2 + s.z);
        return project(s.mu, y0 + s.amp * breathe, s.z, scale, centerY);
      });
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = `rgba(226, 232, 240, ${(0.42 + 0.38 * visual.curveOpacity).toFixed(3)})`;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(peaks[0].sx, peaks[0].sy);
      ctx.lineTo(peaks[1].sx, peaks[1].sy);
      ctx.lineTo(peaks[2].sx, peaks[2].sy);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    const tick = () => {
      if (!reducedMotion) {
        cam.t += 0.016;
        if (!cam.dragging) {
          cam.targetRotY += visual.orbitSpeed;
        }
        const desiredY =
          modeRef.current === "showcase"
            ? cam.targetRotY
            : cam.targetRotY + cam.parallaxY;
        const desiredX =
          modeRef.current === "showcase"
            ? cam.targetRotX
            : clamp(cam.targetRotX + cam.parallaxX, 0.24, 0.65);

        cam.rotY += (desiredY - cam.rotY) * 0.075;
        cam.rotX += (desiredX - cam.rotX) * 0.075;
      }

      drawFrame();
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    redrawStaticRef.current = () => {
      if (reducedMotion) {
        drawFrame();
      }
    };

    // Interactive drag-to-orbit in "showcase" mode
    const handlePointerDown = (e: PointerEvent) => {
      if (modeRef.current !== "showcase") return;
      cam.dragging = true;
      cam.lastX = e.clientX;
      cam.lastY = e.clientY;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore if pointer capture unavailable
      }
    };

    const handlePointerUp = () => {
      cam.dragging = false;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (cam.dragging && modeRef.current === "showcase") {
        const dx = e.clientX - cam.lastX;
        const dy = e.clientY - cam.lastY;
        cam.targetRotY += dx * 0.0075;
        cam.targetRotX = clamp(cam.targetRotX + dy * 0.0055, 0.16, 1.12);
        cam.lastX = e.clientX;
        cam.lastY = e.clientY;
        if (reducedMotion) {
          cam.rotY = cam.targetRotY;
          cam.rotX = cam.targetRotX;
          drawFrame();
        }
        return;
      }

      if (reducedMotion || width === 0 || height === 0) return;
      const nx = (e.clientX / width - 0.5) * 2;
      const ny = (e.clientY / height - 0.5) * 2;
      cam.parallaxY = nx * 0.10;
      cam.parallaxX = ny * 0.06;
    };

    const handleResize = () => {
      resize();
      if (reducedMotion) drawFrame();
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      window.cancelAnimationFrame(rafId);
      if (reducedMotion) {
        drawFrame();
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    resize();
    if (reducedMotion) {
      drawFrame();
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    canvas.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("resize", handleResize);
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      redrawStaticRef.current = null;
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, []);

  const isShowcase = mode === "showcase";
  const isBackdrop = mode === "backdrop";

  return (
    <div
      aria-hidden={!isShowcase}
      className={`fixed inset-0 z-0 overflow-hidden bg-[#070C17] print:hidden ${
        isShowcase
          ? "pointer-events-auto cursor-grab active:cursor-grabbing select-none"
          : "pointer-events-none"
      }`}
    >
      <canvas
        ref={canvasRef}
        data-scene="shifting-bells-3d"
        data-mode={mode}
        className="block h-full w-full"
      />
      {/* Smoothly transitioning vignette — minimal in intro & showcase, calm in backdrop */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          isBackdrop ? "opacity-100" : "opacity-20"
        }`}
        style={{
          background:
            "radial-gradient(ellipse 84% 74% at 50% 48%, rgba(7, 12, 23, 0.06) 0%, rgba(7, 12, 23, 0.42) 68%, rgba(7, 12, 23, 0.76) 100%)",
        }}
      />
    </div>
  );
}

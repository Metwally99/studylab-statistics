"use client";

import { useEffect, useImperativeHandle, useRef, forwardRef } from "react";
import * as echarts from "echarts";
import type { EChartsOption } from "echarts";

export interface EChartHandle {
  exportPng: (filename: string) => boolean;
}

interface EChartWrapperProps {
  option: EChartsOption;
  height?: number;
  className?: string;
}

export const EChartWrapper = forwardRef<EChartHandle, EChartWrapperProps>(
  function EChartWrapper({ option, height = 310, className = "" }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const chartRef = useRef<echarts.ECharts | null>(null);

    useImperativeHandle(ref, () => ({
      exportPng(filename: string) {
        const instance = chartRef.current;
        if (!instance) return false;
        const dataUrl = instance.getDataURL({
          type: "png",
          pixelRatio: 2,
          backgroundColor: "#070C17",
        });
        const anchor = document.createElement("a");
        anchor.href = dataUrl;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        return true;
      },
    }));

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;

      const instance = echarts.init(el, undefined, { renderer: "canvas" });
      chartRef.current = instance;

      const observer = new ResizeObserver(() => {
        if (!instance.isDisposed()) {
          instance.resize();
        }
      });
      observer.observe(el);

      return () => {
        observer.disconnect();
        if (!instance.isDisposed()) {
          instance.dispose();
        }
        chartRef.current = null;
      };
    }, []);

    useEffect(() => {
      const instance = chartRef.current;
      if (!instance || instance.isDisposed()) return;
      instance.setOption(option, { notMerge: true, lazyUpdate: false });
    }, [option]);

    return (
      <div
        ref={containerRef}
        style={{ height: `${height}px` }}
        className={`w-full ${className}`}
      />
    );
  }
);

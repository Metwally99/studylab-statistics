export function formatNumber(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return value.toFixed(digits);
}

export function formatSigned(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(digits)}`;
}

export function formatPValue(p: number | null | undefined): string {
  if (p === null || p === undefined || !Number.isFinite(p)) {
    return "—";
  }
  if (p < 0.001) {
    return "< 0.001";
  }
  if (p < 0.01) {
    return p.toFixed(4);
  }
  return p.toFixed(3);
}

export function formatPValueLatex(p: number | null | undefined): string {
  if (p === null || p === undefined || !Number.isFinite(p)) {
    return "\\text{N/A}";
  }
  if (p < 0.0001) {
    return "< 0.0001";
  }
  if (p < 0.001) {
    return "< 0.001";
  }
  return `= ${p.toFixed(4)}`;
}

export function formatDf(df: number | null | undefined): string {
  if (df === null || df === undefined || !Number.isFinite(df)) {
    return "—";
  }
  return Math.abs(df - Math.round(df)) < 1e-4 ? String(Math.round(df)) : df.toFixed(2);
}

export function downloadJsonFile(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

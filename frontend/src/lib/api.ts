import type {
  AnalysisResponse,
  FilterQueryState,
  SubjectsResponse,
} from "./types";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL !== undefined
    ? process.env.NEXT_PUBLIC_API_URL
    : "http://localhost:8000"
).replace(/\/$/, "");

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as {
      detail?: string | Array<{ msg?: string }>;
      message?: string;
    };
    if (typeof data.detail === "string" && data.detail.trim()) {
      return data.detail;
    }
    if (Array.isArray(data.detail) && data.detail.length > 0) {
      return data.detail
        .map((item) => item.msg || JSON.stringify(item))
        .join("; ");
    }
    if (typeof data.message === "string" && data.message.trim()) {
      return data.message;
    }
  } catch {
    // ignore JSON parse failure on error body
  }
  return `Request failed with status ${response.status} (${response.statusText || "Unknown Error"})`;
}

export async function fetchSubjects(
  signal?: AbortSignal
): Promise<SubjectsResponse> {
  const res = await fetch(`${API_BASE_URL}/api/subjects`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return (await res.json()) as SubjectsResponse;
}

export async function fetchPresetAnalysis(
  subject: "portuguese" | "mathematics",
  filters: FilterQueryState,
  signal?: AbortSignal
): Promise<AnalysisResponse> {
  const params = new URLSearchParams();
  params.set("exclude_zeros", String(filters.exclude_zeros));
  params.set("exclude_outliers", String(filters.exclude_outliers));
  params.set("alpha", String(filters.alpha));

  if (filters.school) params.set("school", filters.school);
  if (filters.sex) params.set("sex", filters.sex);
  if (filters.studytime) params.set("studytime", filters.studytime);
  if (filters.schoolsup) params.set("schoolsup", filters.schoolsup);
  if (filters.internet) params.set("internet", filters.internet);

  const res = await fetch(
    `${API_BASE_URL}/api/analyze/preset/${encodeURIComponent(subject)}?${params.toString()}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      signal,
    }
  );
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return (await res.json()) as AnalysisResponse;
}

export interface UploadCsvPayload {
  file: File;
  preference: string;
  subject_name: string;
  col_g1: string;
  col_g2: string;
  col_g3: string;
  exclude_zeros: boolean;
  exclude_outliers: boolean;
  alpha: number;
}

export async function uploadCsvAnalysis(
  payload: UploadCsvPayload
): Promise<AnalysisResponse> {
  const formData = new FormData();
  formData.append("preference", payload.preference);
  formData.append("file", payload.file);
  formData.append("subject_name", payload.subject_name.trim());
  formData.append("col_g1", payload.col_g1.trim() || "G1");
  formData.append("col_g2", payload.col_g2.trim() || "G2");
  formData.append("col_g3", payload.col_g3.trim() || "G3");
  formData.append("exclude_zeros", String(payload.exclude_zeros));
  formData.append("exclude_outliers", String(payload.exclude_outliers));
  formData.append("alpha", String(payload.alpha));

  const res = await fetch(`${API_BASE_URL}/api/analyze/upload`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return (await res.json()) as AnalysisResponse;
}

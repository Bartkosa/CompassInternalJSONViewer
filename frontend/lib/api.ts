import { ExamSource, ExerciseDetail, ExerciseListItem, ExerciseSkillInfo } from "../types/exercise";

const API_BASE = process.env.NEXT_PUBLIC_API_URL;

if (!API_BASE) {
  // This will surface during build / runtime if env is missing
  // to make misconfiguration obvious early.
  // eslint-disable-next-line no-console
  console.warn(
    "NEXT_PUBLIC_API_URL is not set. API calls from the frontend will fail until it is configured.",
  );
}

async function requestJson<T>(path: string): Promise<T> {
  if (!API_BASE) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }

  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Request to ${url} failed with ${res.status}: ${body}`);
  }

  return (await res.json()) as T;
}

export async function getExercises(
  limit?: number,
  offset?: number,
  sourceId?: number | null,
): Promise<ExerciseListItem[]> {
  const params = new URLSearchParams();
  if (typeof limit === "number") {
    params.set("limit", String(limit));
  }
  if (typeof offset === "number") {
    params.set("offset", String(offset));
  }
  if (sourceId != null) {
    params.set("source_id", String(sourceId));
  }

  const query = params.toString();
  const path = query ? `/api/exercises?${query}` : "/api/exercises";
  return requestJson<ExerciseListItem[]>(path);
}

export async function getExamSources(): Promise<ExamSource[]> {
  return requestJson<ExamSource[]>("/api/exam-sources");
}

export async function getExerciseById(id: number): Promise<ExerciseDetail> {
  return requestJson<ExerciseDetail>(`/api/exercises/${id}`);
}

export interface ExerciseNeighbors {
  prev_id: number | null;
  next_id: number | null;
}

export async function getExerciseNeighbors(id: number): Promise<ExerciseNeighbors> {
  return requestJson<ExerciseNeighbors>(`/api/exercises/${id}/neighbors`);
}

export async function getExerciseSkills(id: number): Promise<ExerciseSkillInfo[]> {
  return requestJson<ExerciseSkillInfo[]>(`/api/exercises/${id}/skills`);
}

export interface ExerciseUpdatePayload {
  content_json?: Record<string, unknown>;
  correct_answer?: string | null;
}

export async function updateExercise(
  id: number,
  payload: ExerciseUpdatePayload
): Promise<ExerciseDetail> {
  if (!API_BASE) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }
  const url = `${API_BASE}/api/exercises/${id}`;
  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Request to ${url} failed with ${res.status}: ${body}`);
  }
  return (await res.json()) as ExerciseDetail;
}


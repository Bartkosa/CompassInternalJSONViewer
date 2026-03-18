import Link from "next/link";
import { getExamSources, getExercises } from "../../lib/api";
import type { ExamSource, ExerciseListItem } from "../../types/exercise";
import { ExercisesFilter } from "./ExercisesFilter";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function ExercisesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const sourceIdParam = params.source_id;
  const sourceId =
    sourceIdParam === undefined || sourceIdParam === ""
      ? undefined
      : Number(Array.isArray(sourceIdParam) ? sourceIdParam[0] : sourceIdParam);

  let exercises: ExerciseListItem[] = [];
  let examSources: ExamSource[] = [];
  let error: string | null = null;

  try {
    [exercises, examSources] = await Promise.all([
      getExercises(100, 0, Number.isNaN(sourceId) ? undefined : sourceId),
      getExamSources(),
    ]);
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load exercises.";
  }

  const sourceLabelById = new Map<number, string>(
    examSources.map((s) => [s.source_id, s.year_session]),
  );

  return (
    <div className="stack">
      <div className="card">
        <h1 className="card-title">Exercises</h1>
        <p className="muted">
          List of exercises fetched from the FastAPI backend. Click an item to see its JSON
          and rendered preview.
        </p>
        <ExercisesFilter
          sources={examSources}
          currentSourceId={sourceId}
        />
      </div>

      <div className="card">
        {error ? (
          <div className="muted">Error while loading exercises: {error}</div>
        ) : exercises.length === 0 ? (
          <div className="muted">No exercises found.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Source (exam)</th>
                  <th>CKE Task #</th>
                  <th>Task type</th>
                  <th>Answer type</th>
                  <th>Max points</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {exercises.map((ex) => (
                  <tr key={ex.id}>
                    <td>{ex.id}</td>
                    <td>{ex.source_id != null ? sourceLabelById.get(ex.source_id) ?? ex.source_id : "—"}</td>
                    <td>{ex.cke_task_number ?? "—"}</td>
                    <td>{ex.task_type ?? "—"}</td>
                    <td>{ex.answer_type ?? "—"}</td>
                    <td>{ex.max_points ?? "—"}</td>
                    <td>
                      <Link href={`/exercises/${ex.id}`} className="button-link">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}


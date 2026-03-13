import Link from "next/link";
import { getExercises } from "../../lib/api";
import type { ExerciseListItem } from "../../types/exercise";

export const dynamic = "force-dynamic";

export default async function ExercisesPage() {
  let exercises: ExerciseListItem[] = [];
  let error: string | null = null;

  try {
    exercises = await getExercises(100, 0);
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load exercises.";
  }

  return (
    <div className="stack">
      <div className="card">
        <h1 className="card-title">Exercises</h1>
        <p className="muted">
          List of exercises fetched from the FastAPI backend. Click an item to see its JSON
          and rendered preview.
        </p>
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


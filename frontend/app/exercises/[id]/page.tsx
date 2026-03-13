import Link from "next/link";
import { notFound } from "next/navigation";
import { getExerciseById } from "../../../lib/api";
import type { ExerciseDetail } from "../../../types/exercise";
import { ExerciseRenderer } from "../../../components/ExerciseRenderer";

interface ExerciseDetailPageProps {
  params: { id: string };
}

export const dynamic = "force-dynamic";

export default async function ExerciseDetailPage({ params }: ExerciseDetailPageProps) {
  const numericId = Number(params.id);
  if (!Number.isFinite(numericId)) {
    notFound();
  }

  let exercise: ExerciseDetail | null = null;

  try {
    exercise = await getExerciseById(numericId);
  } catch {
    notFound();
  }

  if (!exercise) {
    notFound();
  }

  return (
    <div className="stack">
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", gap: "0.75rem" }}>
          <div>
            <h1 className="card-title">Exercise {exercise.id}</h1>
            <p className="muted">
              Preview of a single exercise with the rendered view above and the raw JSON
              below for inspection.
            </p>
          </div>
          <div>
            <Link href="/exercises" className="button-link">
              Back to list
            </Link>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="section-title">Metadata</div>
        <div className="meta-grid">
          <div>
            <div className="meta-label">ID</div>
            <div className="meta-value">{exercise.id}</div>
          </div>
          <div>
            <div className="meta-label">Source ID</div>
            <div className="meta-value">{exercise.source_id ?? "—"}</div>
          </div>
          <div>
            <div className="meta-label">CKE task #</div>
            <div className="meta-value">{exercise.cke_task_number ?? "—"}</div>
          </div>
          <div>
            <div className="meta-label">Task type</div>
            <div className="meta-value">{exercise.task_type ?? "—"}</div>
          </div>
          <div>
            <div className="meta-label">Answer type</div>
            <div className="meta-value">{exercise.answer_type ?? "—"}</div>
          </div>
          <div>
            <div className="meta-label">Max points</div>
            <div className="meta-value">{exercise.max_points ?? "—"}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="section-title">Rendered preview</div>
        <ExerciseRenderer
          content={exercise.content_json}
          correctAnswer={exercise.correct_answer}
          answerType={exercise.answer_type}
        />
      </div>

      <div className="card">
        <div className="section-title">Raw content_json</div>
        <pre className="preformatted">
          {JSON.stringify(exercise.content_json, null, 2)}
        </pre>
      </div>
    </div>
  );
}


import Link from "next/link";
import { notFound } from "next/navigation";
import { getExerciseById, getExerciseNeighbors, getExerciseSkills } from "../../../lib/api";
import type { ExerciseDetail, ExerciseSkillInfo } from "../../../types/exercise";
import { ExerciseDetailEditor } from "../../../components/ExerciseDetailEditor";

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
  let neighbors: { prev_id: number | null; next_id: number | null } = {
    prev_id: null,
    next_id: null,
  };
  let skills: ExerciseSkillInfo[] = [];

  try {
    const [exerciseRes, neighborsRes, skillsRes] = await Promise.all([
      getExerciseById(numericId),
      getExerciseNeighbors(numericId),
      getExerciseSkills(numericId),
    ]);
    exercise = exerciseRes;
    neighbors = neighborsRes;
    skills = skillsRes;
  } catch {
    notFound();
  }

  if (!exercise) {
    notFound();
  }

  return (
    <div className="stack">
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap" }}>
          <div>
            <h1 className="card-title">Exercise {exercise.id}</h1>

          </div>
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
            {neighbors.prev_id != null ? (
              <Link href={`/exercises/${neighbors.prev_id}`} className="button-link">
                ← Previous
              </Link>
            ) : (
              <span className="button-link" style={{ opacity: 0.5, pointerEvents: "none", cursor: "default" }}>
                ← Previous
              </span>
            )}
            {neighbors.next_id != null ? (
              <Link href={`/exercises/${neighbors.next_id}`} className="button-link">
                Next →
              </Link>
            ) : (
              <span className="button-link" style={{ opacity: 0.5, pointerEvents: "none", cursor: "default" }}>
                Next →
              </span>
            )}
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

      <ExerciseDetailEditor
        exerciseId={exercise.id}
        initialContent={exercise.content_json}
        correctAnswer={exercise.correct_answer}
        answerType={exercise.answer_type}
        skills={skills}
      />
    </div>
  );
}


"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ExerciseRenderer } from "./ExerciseRenderer";
import { updateExercise } from "../lib/api";
import type { ContentJson, ExerciseSkillInfo } from "../types/exercise";

interface ExerciseDetailEditorProps {
  exerciseId: number;
  initialContent: ContentJson;
  correctAnswer?: string | null;
  answerType?: string | null;
  skills?: ExerciseSkillInfo[];
}

export function ExerciseDetailEditor({
  exerciseId,
  initialContent,
  correctAnswer: initialCorrectAnswer,
  answerType,
  skills,
}: ExerciseDetailEditorProps) {
  const router = useRouter();
  const [rawJson, setRawJson] = useState(() =>
    JSON.stringify(initialContent, null, 2)
  );
  const [previewContent, setPreviewContent] = useState<ContentJson>(initialContent);
  const [correctAnswer, setCorrectAnswer] = useState(initialCorrectAnswer ?? "");
  const [parseError, setParseError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [correctAnswerSaveStatus, setCorrectAnswerSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");

  const handleUpdatePreview = useCallback(() => {
    setParseError(null);
    try {
      const parsed = JSON.parse(rawJson) as ContentJson;
      setPreviewContent(parsed);
    } catch (e) {
      setParseError(e instanceof Error ? e.message : "Invalid JSON");
    }
  }, [rawJson]);

  const handleSave = useCallback(async () => {
    setSaveError(null);
    let parsed: ContentJson;
    try {
      parsed = JSON.parse(rawJson) as ContentJson;
    } catch (e) {
      setParseError(e instanceof Error ? e.message : "Invalid JSON");
      return;
    }
    setParseError(null);
    setSaveStatus("saving");
    try {
      await updateExercise(exerciseId, {
        content_json: parsed as Record<string, unknown>,
        correct_answer: correctAnswer.trim() || null,
      });
      setSaveStatus("saved");
      router.refresh();
      setTimeout(() => setSaveStatus("idle"), 2000);
    } catch (e) {
      setSaveStatus("error");
      setSaveError(e instanceof Error ? e.message : "Save failed");
    }
  }, [exerciseId, rawJson, correctAnswer, router]);

  const handleSaveCorrectAnswer = useCallback(async () => {
    setCorrectAnswerSaveStatus("saving");
    try {
      await updateExercise(exerciseId, {
        correct_answer: correctAnswer.trim() || null,
      });
      setCorrectAnswerSaveStatus("saved");
      router.refresh();
      setTimeout(() => setCorrectAnswerSaveStatus("idle"), 2000);
    } catch {
      setCorrectAnswerSaveStatus("error");
      setTimeout(() => setCorrectAnswerSaveStatus("idle"), 2000);
    }
  }, [exerciseId, correctAnswer, router]);

  return (
    <>
      <div className="card">
        <div className="section-title">Rendered preview</div>
        <ExerciseRenderer
          content={previewContent}
          correctAnswer={correctAnswer || null}
          answerType={answerType}
          onCorrectAnswerChange={setCorrectAnswer}
          onSaveCorrectAnswer={handleSaveCorrectAnswer}
          correctAnswerSaveStatus={correctAnswerSaveStatus}
        />
      </div>

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.5rem" }}>
          <div className="section-title" style={{ marginBottom: 0 }}>Raw content_json</div>
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={handleUpdatePreview}
              className="button-link"
              style={{ cursor: "pointer" }}
            >
              Update preview
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saveStatus === "saving"}
              className="button-link"
              style={{
                cursor: saveStatus === "saving" ? "wait" : "pointer",
                backgroundColor: saveStatus === "saved" ? "#d1fae8" : undefined,
              }}
            >
              {saveStatus === "saving" ? "Saving…" : saveStatus === "saved" ? "Saved" : "Save"}
            </button>
          </div>
        </div>
        {parseError && (
          <div style={{ marginBottom: "0.5rem", color: "#b91c1c", fontSize: "0.9rem" }}>
            {parseError}
          </div>
        )}
        {saveError && (
          <div style={{ marginBottom: "0.5rem", color: "#b91c1c", fontSize: "0.9rem" }}>
            {saveError}
          </div>
        )}
        <textarea
          value={rawJson}
          onChange={(e) => setRawJson(e.target.value)}
          className="preformatted"
          spellCheck={false}
          style={{
            width: "100%",
            minHeight: "16rem",
            resize: "vertical",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, \"Liberation Mono\", \"Courier New\", monospace",
            fontSize: "0.85rem",
            padding: "0.75rem 1rem",
            border: "1px solid #e5e7eb",
            borderRadius: "0.5rem",
            backgroundColor: "#0b1020",
            color: "#e5e7eb",
          }}
        />
      </div>

      {skills && (
        <div className="card">
          <div className="section-title">Skills</div>
          {skills.length === 0 ? (
            <div style={{ fontSize: "0.9rem", color: "#6b7280" }}>
              No skills linked to this exercise yet.
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left", padding: "0.25rem 0.5rem", borderBottom: "1px solid #e5e7eb" }}>Topic code</th>
                    <th style={{ textAlign: "left", padding: "0.25rem 0.5rem", borderBottom: "1px solid #e5e7eb" }}>Topic</th>
                    <th style={{ textAlign: "left", padding: "0.25rem 0.5rem", borderBottom: "1px solid #e5e7eb" }}>Skill code</th>
                    <th style={{ textAlign: "left", padding: "0.25rem 0.5rem", borderBottom: "1px solid #e5e7eb" }}>Skill</th>
                    <th style={{ textAlign: "left", padding: "0.25rem 0.5rem", borderBottom: "1px solid #e5e7eb" }}>Graded</th>
                  </tr>
                </thead>
                <tbody>
                  {skills.map((s, idx) => (
                    <tr key={`${s.topic_code}-${s.skill_code}-${idx}`}>
                      <td style={{ padding: "0.25rem 0.5rem", borderBottom: "1px solid #f3f4f6", whiteSpace: "nowrap" }}>
                        {s.topic_code}
                      </td>
                      <td style={{ padding: "0.25rem 0.5rem", borderBottom: "1px solid #f3f4f6" }}>{s.topic}</td>
                      <td style={{ padding: "0.25rem 0.5rem", borderBottom: "1px solid #f3f4f6", whiteSpace: "nowrap" }}>
                        {s.skill_code}
                      </td>
                      <td style={{ padding: "0.25rem 0.5rem", borderBottom: "1px solid #f3f4f6" }}>{s.skill}</td>
                      <td style={{ padding: "0.25rem 0.5rem", borderBottom: "1px solid #f3f4f6", whiteSpace: "nowrap" }}>
                        {s.graded}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </>
  );
}

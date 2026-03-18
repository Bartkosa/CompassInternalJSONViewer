"use client";

import { useRouter, useSearchParams } from "next/navigation";

type Props = {
  sources: { source_id: number; year_session: string }[];
  currentSourceId: number | undefined;
};

export function ExercisesFilter({ sources, currentSourceId }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function handleChange(value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value === "") {
      next.delete("source_id");
    } else {
      next.set("source_id", value);
    }
    router.push(`/exercises?${next.toString()}`);
  }

  return (
    <form className="exercise-filter" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor="filter-source-id" className="muted">
        Egzamin:
      </label>
      <select
        id="filter-source-id"
        value={currentSourceId ?? ""}
        onChange={(e) => handleChange(e.target.value)}
        className="filter-select"
      >
        <option value="">Wszystkie egzaminy</option>
        {sources.map((src) => (
          <option key={src.source_id} value={src.source_id}>
            {src.year_session}
          </option>
        ))}
      </select>
    </form>
  );
}

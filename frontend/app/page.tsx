import Link from "next/link";

export default function HomePage() {
  return (
    <div className="stack">
      <div className="card">
        <h1 className="card-title">Math Exercise JSON Prototype</h1>
        <p className="muted">
          Internal tool for previewing math exam exercises stored as JSON in PostgreSQL.
        </p>
      </div>
      <div className="card">
        <h2 className="card-title">Getting started</h2>
        <p>
          Go to the exercises list to browse tasks loaded from the backend API and open a
          single task to see both the raw JSON and a rendered preview.
        </p>
        <p style={{ marginTop: "0.75rem" }}>
          <Link href="/exercises" className="button-link">
            View exercises
          </Link>
        </p>
      </div>
    </div>
  );
}


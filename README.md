## Math Exercise JSON Prototype

Minimal full-stack prototype for reading math exam exercises from PostgreSQL, exposing them via a FastAPI API, and rendering their `content_json` on a Next.js frontend. This is intended as an internal tool to validate whether your current JSON structures are practical for a future education platform.

### Prerequisites

- **Node.js** (v18+) and npm/pnpm/yarn
- **Python** 3.10+
- **PostgreSQL** with a database and the expected schema (see Backend setup below)

### Quick start (after cloning)

1. **Backend**: Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL`.
2. **Frontend**: Copy `frontend/.env.example` to `frontend/.env.local` and set `NEXT_PUBLIC_API_URL=http://localhost:8000`.
3. Install and run backend (from `backend/`): `pip install -r requirements.txt` then `uvicorn app.main:app --reload`.
4. Install and run frontend (from `frontend/`): `pnpm install` then `pnpm dev`.

Env files (`.env`, `.env.local`) are gitignored; never commit secrets. Use the `.env.example` files as templates.

### Repository layout

- `backend/` – FastAPI + SQLAlchemy + psycopg backend
- `frontend/` – Next.js (App Router) + TypeScript frontend

---

### Backend setup (FastAPI)

#### 1. Environment variables

The backend reads the PostgreSQL connection string from the `DATABASE_URL` environment variable.

Create a `.env` file inside `backend/` based on the example:

```bash
cd backend
cp .env.example .env   # Linux/macOS
# or on Windows: copy .env.example .env
```

Edit `.env` and set:

```bash
DATABASE_URL=postgresql+psycopg://user:password@localhost:5432/your_database_name
```

#### 2. Expected database schema

The backend assumes there is a table `public.exercises` with (at least) the following columns:

- `id bigint` (primary key)
- `source_id bigint`
- `cke_task_number integer`
- `task_type text`
- `answer_type text`
- `max_points numeric`
- `content_json jsonb` (stores the exercise structure)
- `correct_answer text`

No migrations are included – create this table yourself or point to an existing one.

#### 3. Install dependencies

From the repository root:

```bash
cd backend
pip install -r requirements.txt
```

Use a virtual environment if desired.

#### 4. Run the backend

From `backend/`:

```bash
uvicorn app.main:app --reload
```

By default this serves the API at `http://localhost:8000`.

#### 5. Backend endpoints

- `GET /api/health` – simple health response
- `GET /api/exercises` – list of exercises
  - Query parameters:
    - `limit` (optional, default `50`)
    - `offset` (optional, default `0`)
  - Returns objects with:
    - `id`
    - `cke_task_number`
    - `task_type`
    - `answer_type`
    - `max_points`
- `GET /api/exercises/{id}` – single exercise
  - Returns:
    - `id`
    - `source_id`
    - `cke_task_number`
    - `task_type`
    - `answer_type`
    - `max_points`
    - `content_json`
    - `correct_answer`
- `GET /api/exercises/by-task/{cke_task_number}` – first exercise with the given CKE task number

All endpoints return a `404` error with message `"Exercise not found"` if no matching row exists.

---

### Frontend setup (Next.js)

The frontend is a Next.js 14 App Router app with TypeScript.

#### 1. Environment variable

The frontend reads the backend base URL from `NEXT_PUBLIC_API_URL`.

From the repository root:

```bash
cd frontend
cp .env.example .env.local   # Linux/macOS
# or on Windows: copy .env.example .env.local
```

Edit `.env.local` and set:

```bash
NEXT_PUBLIC_API_URL=http://localhost:8000
```

#### 2. Install dependencies

Using your preferred package manager (example with `pnpm`):

```bash
cd frontend
pnpm install
```

#### 3. Run the frontend dev server

From `frontend/`:

```bash
pnpm dev
```

This will start Next.js at `http://localhost:3000`.

#### 4. Frontend URLs

- `http://localhost:3000/` – simple homepage with a link to the exercises list
- `http://localhost:3000/exercises` – list of exercises loaded from the backend
- `http://localhost:3000/exercises/{id}` – single-exercise view:
  - Top: metadata card
  - Left column: pretty-printed `content_json`
  - Right column: rendered preview via `ExerciseRenderer`
  - Bottom (inside the preview card): small debug section showing `correct_answer`

---

### Supported JSON shapes in the renderer

The renderer is intentionally flexible and supports two modes: the **new content-block structure** (recommended) and the **legacy field-based structure**.

`content_json` in the backend is exposed to the frontend as the `ContentJson` TypeScript type.

#### New structure (recommended): `content` array

When `content` is a non-empty array, the renderer uses it as the main body. Each element is a block with:

- **`type`**: `"text"` | `"math"`
- **`text`**: string to display

Meaning of each type:

- **`text`** – rendered as a paragraph. Supports inline LaTeX in `$...$`, *italic* with `*...*`, **bold** with `**...**`, and __underline__ with `__...__` (combinable, e.g. `**__bold and underlined__**`). Example: `"przystanek *Dworzec* do *Galeria*"`.
- **`math`** – rendered as a block equation with KaTeX (e.g. `"(2,4 - 5\\frac{1}{3}) : (-2)"`).

Blocks are rendered in order. After each block there is a line break and vertical spacing.

Additional block types:

- **`list`** – `{ type: "list", items: string[] }` – bullet list; each item supports `$...$` and formatting.
- **`image`** – `{ type: "image", src: string }` – image (path resolved via `getImageUrl`).
- **`expressions`** – `{ type: "expressions", expressions: Record<string, string> }` – key = value pairs.
- **`options`** – `{ type: "options", options: ExerciseOption[] }` – answer options list.
- **`subquestions`** – `{ type: "subquestions", items: ExerciseSubquestion[] }` – sub-questions (or true/false table when `answer_type` is `"true_false"`).
- **`choice_reason_table`** – table with choices (e.g. A. Tak / B. Nie), a “because” label, and numbered reasons (see below).

**Options** in the new structure use the same shape as below: `{ id: string; text?: string; latex?: string }`. The `text` field can contain LaTeX in `$...$` (e.g. `"$-1\\frac{8}{15}$"`), which is rendered with KaTeX.

##### Choice–reason table (`choice_reason_table`)

Use this when the task has two (or more) choices (e.g. “Tak” / “Nie”) and a shared “because” column with a numbered list of possible reasons. Storing it in JSON like this keeps the structure explicit and the renderer builds the table for you. **Rendering:** each choice (A, B, …) spans 2 rows; the “because” cell spans all rows; the reasons column has one numbered statement per row (extra rows are left empty).

**JSON shape:**

```json
{
  "type": "choice_reason_table",
  "because_label": "ponieważ",
  "choices": [
    { "id": "A", "text": "Tak," },
    { "id": "B", "text": "Nie," }
  ],
  "reasons": [
    { "id": "1", "text": "suma obwodów figur F2 i F3 jest równa obwodowi kwadratu K." },
    { "id": "2", "text": "suma pól figur F1, F2 i F3 jest równa 49 cm²." },
    { "id": "3", "text": "suma długości dowolnych boków figur F1, F2 i F3 nie jest równa 7 cm." }
  ]
}
```

- **`because_label`** – text in the middle column (e.g. “ponieważ”); the cell spans all rows.
- **`choices`** – array of `{ id: string, text: string }`. Columns 1–2: id (e.g. “A.”) and text (e.g. “Tak,”). `text` supports inline LaTeX in `$...$` and formatting.
- **`reasons`** – array of `{ id: string, text: string }`, same structure as choices. Columns 4–5: id (e.g. “1.”) and text. If there are more reasons than choices, extra rows have empty choice cells; if more choices than reasons, extra rows have empty reason cells.

**Example in a full `content` array:**

```json
{
  "content": [
    { "type": "text", "text": "Oceń prawdziwość zdania. Wskaż **Tak**, jeśli … lub **Nie**, jeśli …" },
    {
      "type": "choice_reason_table",
      "because_label": "ponieważ",
      "choices": [
        { "id": "A", "text": "Tak," },
        { "id": "B", "text": "Nie," }
      ],
      "reasons": [
        { "id": "1", "text": "suma obwodów figur F2 i F3 jest równa obwodowi kwadratu K." },
        { "id": "2", "text": "suma pól figur F1, F2 i F3 jest równa 49 cm²." },
        { "id": "3", "text": "suma długości dowolnych boków figur F1, F2 i F3 nie jest równa 7 cm." }
      ]
    }
  ]
}
```

Example:

```json
{
  "content": [
    { "type": "text", "text": "Dane jest wyrażenie" },
    { "type": "math", "text": "(2,4 - 5\\frac{1}{3}) : (-2)" },
    { "type": "text", "text": "**Dokończ zdanie.** Wybierz właściwą odpowiedź spośród podanych." },
    { "type": "text", "text": "Wartość tego wyrażenia jest równa" }
  ],
  "options": [
    { "id": "A", "text": "$-1\\frac{8}{15}$" },
    { "id": "B", "text": "$-1\\frac{7}{15}$" }
  ]
}
```

#### Legacy structure: separate fields

When `content` is missing or empty, the renderer falls back to the legacy shape:

- `lead` – introductory text; inline LaTeX in `$...$` is rendered with KaTeX
- `lead_latex` – lead as a single LaTeX block (used only if `lead` is absent)
- `expression_latex` – block equation
- `instruction` – instructions (bold); supports `$...$` inline math
- `question` – main question; supports `$...$` inline math
- `question_latex` – main question as LaTeX block (used only if `question` is absent)
- `additional_text` – extra paragraph
- `image` – path to an illustration (see image handling below)
- `options` – array of answer options: `{ id: string; text?: string; latex?: string }`; `text` supports `$...$` LaTeX
- `subquestions` – array of sub-question blocks, each with `id`, `text?`, `text_before?` / `text_after?`, `options?`
- `expressions` – `Record<string, string>` for definitions such as `K = ...`, `L = ...`

You can safely add other fields to `content_json`; unknown fields are ignored by the renderer.

---

### Image handling

The frontend assumes that images referenced in `content_json.image` live in the frontend `public` folder under `/assets`.

If `content_json.image` is:

```json
"cke/e8/2025/exercise12.png"
```

the renderer will load:

```text
/assets/cke/e8/2025/exercise12.png
```

The mapping is implemented once in:

- `frontend/lib/image.ts` → `getImageUrl(relativePath: string): string`

`ExerciseRenderer` calls this helper for any `image` value.

You are responsible for placing the actual image files under `frontend/public/assets/...`.

---

### How the renderer works and where to extend it

#### 1. Renderer overview

The core reusable React component is:

- `frontend/components/ExerciseRenderer.tsx`

It takes two props:

- `content: ContentJson` – the parsed `content_json` field
- `correctAnswer?: string | null` – shown only in a small debug section, not in the main student view

Rendering behavior:

- **If `content` array is present**: each block is rendered in order; after each block there is a line break and vertical spacing (`marginBottom`). `type: "text"` blocks support inline LaTeX in `$...$`, *italic* `*...*`, **bold** `**...**`, and __underline__ `__...__` (combinable); `type: "math"` is rendered as a KaTeX block equation.
- **If `content` is missing or empty** (legacy): `lead`, `instruction`, `question`, `additional_text` support inline LaTeX in `$...$`; `lead_latex`, `expression_latex`, `question_latex` are rendered as KaTeX blocks.
- `image` → mapped through `getImageUrl` and rendered as a styled `<img>`
- `expressions` → list of `key = value` pairs (legacy only)
- `options` → list of A/B/C/D-style options; `text` supports `$...$` LaTeX; if `latex` is present it is rendered with `InlineMath`
- `subquestions` → each rendered in order with `text` or `text_before` + blank + `text_after`, and nested `options` (legacy only)
- `correctAnswer` → shown only in a dedicated “Correct answer (debug)” box at the bottom of the preview

#### 2. Extending `content_json` fields

To introduce new fields to the JSON structure:

1. **Update the shared type**
   - Edit `frontend/types/exercise.ts` and extend the `ContentJson` interface with any new properties you want to support.
2. **Update the renderer**
   - Adjust `frontend/components/ExerciseRenderer.tsx` to add new rendering rules for those fields (e.g. new sections, labels, or layouts).
3. **(Optional) Update backend documentation**
   - If you formalize a new pattern, update this README or internal docs so that JSON producers follow the new structure.

Because `ContentJson` is defined in one place and used across the app, adding new shapes is explicit and type-checked.

---

### Known limitations

- **Read-only**: there are no create/update/delete endpoints or editing UI. The app is for reading and previewing data only.
- **No authentication**: this is an internal prototype and does not implement auth, roles, or permissions.
- **Minimal validation**: the backend treats `content_json` as opaque JSON; the frontend assumes it roughly matches the expected structure.
- **Styling is intentionally simple**: the UI is built as a lightweight admin/testing tool, not a student-facing production UI.
- **Static assets only**: images are served from the Next.js `public/assets` folder and are not validated by the backend.


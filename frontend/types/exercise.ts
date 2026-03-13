export type ExpressionsMap = Record<string, string>;

export type ContentBlock =
  | { type: "text"; text: string }
  | { type: "math"; text: string }
  | { type: "bold"; text: string }
  | { type: "image"; src: string }
  | { type: "expressions"; expressions: ExpressionsMap }
  | { type: "options"; options: ExerciseOption[] }
  | { type: "subquestions"; items: ExerciseSubquestion[] };

export interface ExerciseOption {
  id: string;
  text?: string;
  latex?: string;
}

export interface ExerciseSubquestion {
  id: string;
  text?: string;
  text_before?: string;
  text_after?: string;
  options?: ExerciseOption[];
}

export interface ContentJson {
  /** New structure: array of text/math blocks rendered in order */
  content?: ContentBlock[];
  options?: ExerciseOption[];

  /** Legacy fields (still supported) */
  lead?: string;
  lead_latex?: string;
  expression_latex?: string;
  instruction?: string;
  question?: string;
  question_latex?: string;
  additional_text?: string;
  image?: string;
  subquestions?: ExerciseSubquestion[];
  expressions?: ExpressionsMap;
  [key: string]: unknown;
}

export interface ExerciseListItem {
  id: number;
  cke_task_number?: number | null;
  task_type?: string | null;
  answer_type?: string | null;
  max_points?: number | null;
}

export interface ExerciseDetail extends ExerciseListItem {
  source_id?: number | null;
  content_json: ContentJson;
  correct_answer?: string | null;
}


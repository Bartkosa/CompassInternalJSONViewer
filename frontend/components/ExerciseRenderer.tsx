import { BlockMath, InlineMath } from "react-katex";
import { ContentBlock, ContentJson, ExerciseOption, ExerciseSubquestion } from "../types/exercise";
import { getImageUrl } from "../lib/image";

/** Regex for **bold**, *italic*, and __underline__. Bold first so **__x__** parses as bold containing underline. */
const INLINE_FORMAT_REGEX = /(\*\*[^*]+\*\*|\*[^*]+\*|__[^_]+__)/g;

/** Renders a segment of text with inline *italic*, **bold**, and __underline__ (combinable; no math). */
function renderInlineFormatted(segment: string, key: number): React.ReactNode {
  const parts = segment.split(INLINE_FORMAT_REGEX);
  if (parts.length === 1) return <span key={key}>{segment}</span>;
  return (
    <span key={key}>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**"))
          return <strong key={i}>{renderInlineFormatted(part.slice(2, -2), i)}</strong>;
        if (part.startsWith("*") && part.endsWith("*") && part.length > 1)
          return <em key={i}>{renderInlineFormatted(part.slice(1, -1), i)}</em>;
        if (part.startsWith("__") && part.endsWith("__") && part.length > 4)
          return <u key={i}>{renderInlineFormatted(part.slice(2, -2), i)}</u>;
        return <span key={i}>{part}</span>;
      })}
    </span>
  );
}

/** Renders text with optional inline LaTeX in $...$ and inline *italic* / **bold** / __underline__. */
function TextWithInlineMath({ text }: { text: string }) {
  const parts = text.split(/(\$[^$]*\$)/g);
  if (parts.length === 1) {
    return <>{renderInlineFormatted(text, 0)}</>;
  }
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("$") && part.endsWith("$")) {
          const math = part.slice(1, -1).trim();
          if (!math) return null;
          return <InlineMath key={i} math={math} />;
        }
        return renderInlineFormatted(part, i);
      })}
    </>
  );
}

interface ExerciseRendererProps {
  content: ContentJson;
  correctAnswer?: string | null;
  /** When "true_false", subquestions with P/F options are rendered as a bordered table. */
  answerType?: string | null;
  /** When provided, correct answer is shown as an editable input with Save button. */
  onCorrectAnswerChange?: (value: string) => void;
  onSaveCorrectAnswer?: () => void | Promise<void>;
  correctAnswerSaveStatus?: "idle" | "saving" | "saved" | "error";
}

const contentBlockStyle = { marginBottom: "0.75em" };

function renderContentBlock(
  block: ContentBlock,
  index: number,
  answerType?: string | null
) {
  if (block.type === "bold") {
    return (
      <div
        key={index}
        className="exercise-content-bold"
        style={contentBlockStyle}
      >
        <TextWithInlineMath text={block.text} />
      </div>
    );
  }
  if (block.type === "math") {
    const hasInlineMath = block.text.includes("$");
    return (
      <div
        key={index}
        className="exercise-content-math"
        style={{ ...contentBlockStyle, textAlign: "center" }}
      >
        {hasInlineMath ? (
          <TextWithInlineMath text={block.text} />
        ) : (
          <BlockMath math={block.text} />
        )}
      </div>
    );
  }
  if (block.type === "list") {
    return (
      <ul key={index} style={{ ...contentBlockStyle, paddingLeft: "1.25rem", marginTop: 0, marginBottom: "0.75em" }}>
        {block.items.map((item, i) => (
          <li key={i}>
            <TextWithInlineMath text={item} />
          </li>
        ))}
      </ul>
    );
  }
  if (block.type === "image") {
    return (
      <div key={index} style={contentBlockStyle} className="exercise-image-wrapper">
        <img
          src={getImageUrl(block.src)}
          alt="Exercise illustration"
          className="exercise-image"
        />
      </div>
    );
  }
  if (block.type === "expressions") {
    const entries = Object.entries(block.expressions);
    if (entries.length === 0) return null;
    return (
      <div
        key={index}
        style={{
          ...contentBlockStyle,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "1.5rem 2rem",
          alignItems: "baseline",
        }}
      >
        {entries.map(([key, value]) => (
          <span key={key} style={{ display: "inline-flex", alignItems: "baseline" }}>
            <span style={{ fontWeight: 500, marginRight: "0.25rem" }}>{key}</span>
            <span>=</span>
            <span style={{ marginLeft: "0.25rem" }}>
              <TextWithInlineMath text={value} />
            </span>
          </span>
        ))}
      </div>
    );
  }
  if (block.type === "options") {
    return (
      <div key={index} style={contentBlockStyle}>
        <ul
          className="exercise-options"
          style={{ listStyleType: "none", paddingLeft: 0, margin: 0 }}
        >
          {block.options.map(renderOption)}
        </ul>
      </div>
    );
  }
  if (block.type === "subquestions") {
    const isTrueFalse = answerType === "true_false";
    return (
      <div key={index} style={contentBlockStyle}>
        {isTrueFalse ? (
          <table className="exercise-tf-table">
            <tbody>
              {block.items.map((sub, idx) => renderSubquestion(sub, idx, true))}
            </tbody>
          </table>
        ) : (
          block.items.map((sub, idx) => renderSubquestion(sub, idx))
        )}
      </div>
    );
  }
  if (block.type === "choice_reason_table") {
    const { because_label, choices, reasons } = block;
    const rowCount = Math.max(choices.length, reasons.length);
    const lastChoiceRowSpan = rowCount - choices.length + 1;
    return (
      <div key={index} style={contentBlockStyle}>
        <table className="exercise-choice-reason-table">
          <tbody>
            {Array.from({ length: rowCount }, (_, rowIndex) => {
              const isLastChoiceRow = rowIndex === choices.length - 1;
              const idRowSpan = isLastChoiceRow && rowCount > choices.length ? lastChoiceRowSpan : undefined;
              const showChoiceCells = rowIndex < choices.length;
              return (
                <tr key={rowIndex}>
                  {showChoiceCells ? (
                    <>
                      <td
                        className="exercise-choice-reason-col-id"
                        rowSpan={rowIndex === choices.length - 1 ? idRowSpan : undefined}
                      >
                        {choices[rowIndex].id}.
                      </td>
                      <td
                        className="exercise-choice-reason-col-choice"
                        rowSpan={rowIndex === choices.length - 1 ? idRowSpan : undefined}
                      >
                        <TextWithInlineMath text={choices[rowIndex].text} />
                      </td>
                    </>
                  ) : null}
                  {rowIndex === 0 ? (
                    <td rowSpan={rowCount} className="exercise-choice-reason-col-because">
                      {because_label}
                    </td>
                  ) : null}
                  <td className="exercise-choice-reason-col-reason-id">
                    {rowIndex < reasons.length ? `${reasons[rowIndex].id}.` : ""}
                  </td>
                  <td className="exercise-choice-reason-col-reason-text">
                    {rowIndex < reasons.length ? (
                      <TextWithInlineMath text={reasons[rowIndex].text} />
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div key={index} style={contentBlockStyle}>
      <TextWithInlineMath text={block.text} />
    </div>
  );
}

function renderOption(option: ExerciseOption) {
  const label = option.id;
  if (option.latex) {
    return (
      <li key={option.id}>
        <span style={{ fontWeight: 500, marginRight: "0.25rem" }}>{label}.</span>
        <InlineMath math={option.latex} />
      </li>
    );
  }
  return (
    <li key={option.id}>
      <span style={{ fontWeight: 500, marginRight: "0.25rem" }}>{label}.</span>
      {option.text != null ? <TextWithInlineMath text={option.text} /> : null}
    </li>
  );
}

function renderSubquestion(
  sub: ExerciseSubquestion,
  index: number,
  asTrueFalseRow?: boolean
) {
  const hasGap = sub.text_before && sub.text_after;
  const hasInlineGapWithOptions = hasGap && sub.options && sub.options.length > 0;

  if (asTrueFalseRow && sub.options && sub.options.length > 0) {
    return (
      <tr key={sub.id}>
        <td className="exercise-tf-statement">
          {sub.text && <TextWithInlineMath text={sub.text} />}
          {hasGap && (
            <>
              <TextWithInlineMath text={sub.text_before ?? ""} />{" "}
              <span
                style={{
                  display: "inline-block",
                  minWidth: "4rem",
                  borderBottom: "2px solid #d1d5db",
                  margin: "0 0.25rem",
                }}
              />{" "}
              <TextWithInlineMath text={sub.text_after ?? ""} />
            </>
          )}
        </td>
        {sub.options.map((opt) => (
          <td key={opt.id} className="exercise-tf-cell">
            {opt.latex ? (
              <InlineMath math={opt.latex} />
            ) : (
              <TextWithInlineMath text={opt.text ?? ""} />
            )}
          </td>
        ))}
      </tr>
    );
  }

  if (hasInlineGapWithOptions) {
    return (
      <div key={sub.id} className="exercise-subquestion">
        <div className="exercise-subquestion-inline">
          {sub.text_before && (
            <span><TextWithInlineMath text={sub.text_before} /></span>
          )}
          <span className="exercise-subquestion-inline-boxes">
            {sub.options!.map((opt) => (
              <span
                key={opt.id}
                className="exercise-subquestion-inline-box"
              >
                {opt.id}
              </span>
            ))}
          </span>
          {sub.text_after && <span><TextWithInlineMath text={sub.text_after} /></span>}
        </div>
        <ul
          className="exercise-options"
          style={{ listStyleType: "none", paddingLeft: 0, margin: "0.35rem 0 0" }}
        >
          {sub.options!.map(renderOption)}
        </ul>
      </div>
    );
  }

  return (
    <div key={sub.id} className="exercise-subquestion">
      {sub.text && (
        <div>
          <TextWithInlineMath text={sub.text} />
        </div>
      )}
      {hasGap && (
        <div>
          <TextWithInlineMath text={sub.text_before ?? ""} />{" "}
          <span
            style={{
              display: "inline-block",
              minWidth: "4rem",
              borderBottom: "2px solid #d1d5db",
              margin: "0 0.25rem",
            }}
          />{" "}
          <TextWithInlineMath text={sub.text_after ?? ""} />
        </div>
      )}
      {sub.options && sub.options.length > 0 && (
        <ul
          className="exercise-options"
          style={{ listStyleType: "none", paddingLeft: 0, margin: 0 }}
        >
          {sub.options.map(renderOption)}
        </ul>
      )}
    </div>
  );
}

export function ExerciseRenderer({
  content,
  correctAnswer,
  answerType,
  onCorrectAnswerChange,
  onSaveCorrectAnswer,
  correctAnswerSaveStatus = "idle",
}: ExerciseRendererProps) {
  const {
    content: contentBlocks,
    lead,
    lead_latex,
    expression_latex,
    instruction,
    question,
    question_latex,
    additional_text,
    image,
    options,
    subquestions,
    expressions,
  } = content;

  const hasNewStructure = contentBlocks && contentBlocks.length > 0;

  return (
    <div className="exercise-preview">
      {hasNewStructure && (
        <>
          <div className="exercise-content">
            {contentBlocks!.map((block, i) =>
              renderContentBlock(block, i, answerType)
            )}
          </div>
          {options && options.length > 0 && (
            <ul
              className="exercise-options"
              style={{ listStyleType: "none", paddingLeft: 0, margin: 0 }}
            >
              {options.map(renderOption)}
            </ul>
          )}
        </>
      )}

      {!hasNewStructure && (
        <>
          {lead && (
            <p>
              <TextWithInlineMath text={lead} />
            </p>
          )}
          {lead_latex && !lead && (
            <div>
              <BlockMath math={lead_latex} />
            </div>
          )}
          {expression_latex && (
            <div>
              <BlockMath math={expression_latex} />
            </div>
          )}
          {instruction && (
            <p>
              <strong>
                <TextWithInlineMath text={instruction} />
              </strong>
            </p>
          )}
          {question && (
            <p>
              <TextWithInlineMath text={question} />
            </p>
          )}
          {question_latex && !question && (
            <div className="exercise-question">
              <BlockMath math={question_latex} />
            </div>
          )}
          {additional_text && <p>{additional_text}</p>}
        </>
      )}

      {image && (
        <div className="exercise-image-wrapper">
          <img
            src={getImageUrl(image)}
            alt="Exercise illustration"
            className="exercise-image"
          />
        </div>
      )}

      {!hasNewStructure && expressions && Object.keys(expressions).length > 0 && (
        <div>
          <ul style={{ paddingLeft: "1.25rem", margin: 0 }}>
            {Object.entries(expressions).map(([key, value]) => (
              <li key={key}>
                <span style={{ fontWeight: 500 }}>{key}</span>
                <span> = {value}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!hasNewStructure && options && options.length > 0 && (
        <div>
          <ul
            className="exercise-options"
            style={{ listStyleType: "none", paddingLeft: 0, margin: 0 }}
          >
            {options.map(renderOption)}
          </ul>
        </div>
      )}

      {subquestions && subquestions.length > 0 && (
        <div>
          {answerType === "true_false" ? (
            <table className="exercise-tf-table">
              <tbody>
                {subquestions.map((sub, idx) =>
                  renderSubquestion(sub, idx, true)
                )}
              </tbody>
            </table>
          ) : (
            subquestions.map((sub, idx) => renderSubquestion(sub, idx))
          )}
        </div>
      )}

      {onSaveCorrectAnswer != null ? (
        <div className="debug-box">
          <div className="debug-label">Correct answer</div>
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
            <input
              type="text"
              value={correctAnswer ?? ""}
              onChange={(e) => onCorrectAnswerChange?.(e.target.value)}
              placeholder="e.g. A or 1,2,3"
              style={{
                flex: "1",
                minWidth: "8rem",
                padding: "0.35rem 0.5rem",
                border: "1px solid #d1d5db",
                borderRadius: "0.375rem",
                fontSize: "0.9rem",
              }}
            />
            <button
              type="button"
              onClick={onSaveCorrectAnswer}
              disabled={correctAnswerSaveStatus === "saving"}
              className="button-link"
              style={{
                cursor: correctAnswerSaveStatus === "saving" ? "wait" : "pointer",
                backgroundColor: correctAnswerSaveStatus === "saved" ? "#d1fae8" : undefined,
              }}
            >
              {correctAnswerSaveStatus === "saving"
                ? "Saving…"
                : correctAnswerSaveStatus === "saved"
                  ? "Saved"
                  : "Save"}
            </button>
          </div>
        </div>
      ) : typeof correctAnswer === "string" && correctAnswer.trim().length > 0 ? (
        <div className="debug-box">
          <div className="debug-label">Correct answer (debug)</div>
          <div>{correctAnswer}</div>
        </div>
      ) : null}
    </div>
  );
}


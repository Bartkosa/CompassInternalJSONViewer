import { BlockMath, InlineMath } from "react-katex";
import { ContentBlock, ContentJson, ExerciseOption, ExerciseSubquestion } from "../types/exercise";
import { getImageUrl } from "../lib/image";

/** Renders text with optional inline LaTeX in $...$ (e.g. "Długość $100\\text{ m}$.") */
function TextWithInlineMath({ text }: { text: string }) {
  const parts = text.split(/(\$[^$]*\$)/g);
  if (parts.length === 1) return <>{text}</>;
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("$") && part.endsWith("$")) {
          const math = part.slice(1, -1).trim();
          if (!math) return null;
          return <InlineMath key={i} math={math} />;
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

interface ExerciseRendererProps {
  content: ContentJson;
  correctAnswer?: string | null;
  /** When "true_false", subquestions with P/F options are rendered as a bordered table. */
  answerType?: string | null;
}

const contentBlockStyle = { marginBottom: "0.75em" };

function renderContentBlock(
  block: ContentBlock,
  index: number,
  answerType?: string | null
) {
  if (block.type === "math") {
    return (
      <div key={index} className="exercise-content-math" style={contentBlockStyle}>
        <BlockMath math={block.text} />
      </div>
    );
  }
  if (block.type === "bold") {
    return (
      <div key={index} style={contentBlockStyle}>
        <strong>
          <TextWithInlineMath text={block.text} />
        </strong>
      </div>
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
        <div className="exercise-content">
          {contentBlocks!.map((block, i) =>
            renderContentBlock(block, i, answerType)
          )}
        </div>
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

      {options && options.length > 0 && (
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

      {typeof correctAnswer === "string" && correctAnswer.trim().length > 0 && (
        <div className="debug-box">
          <div className="debug-label">Correct answer (debug)</div>
          <div>{correctAnswer}</div>
        </div>
      )}
    </div>
  );
}


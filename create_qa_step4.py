from pathlib import Path
import re

ROOT = Path("src/sidepanel")
HTML = ROOT / "sidepanel.html"
CSS = ROOT / "sidepanel.css"
JS = ROOT / "sidepanel.js"

# ---------------------------------------------------------
# 1. HTML — replace the empty QA result area
# ---------------------------------------------------------

html = HTML.read_text()

old = '''          <div
            id="qaResult"
            class="qa-result hidden"
          >

            <div class="qa-result-toolbar">

              <div>

                <div class="qa-result-title">
                  QA Evaluation Complete
                </div>

                <div
                  id="qaResultMeta"
                  class="qa-result-meta"
                >
                  AI-assisted call quality evaluation
                </div>

              </div>

              <div class="qa-export-actions">

                <button
                  id="btnExportQAWord"
                  class="qa-export-btn word"
                  type="button"
                  disabled
                >
                  📝 Word
                </button>

                <button
                  id="btnExportQAPDF"
                  class="qa-export-btn pdf"
                  type="button"
                  disabled
                >
                  📄 PDF
                </button>

                <button
                  id="btnExportQAExcel"
                  class="qa-export-btn excel"
                  type="button"
                  disabled
                >
                  📊 Excel
                </button>

              </div>

            </div>

          </div>'''

new = '''          <div
            id="qaResult"
            class="qa-result hidden"
          >

            <div class="qa-result-toolbar">

              <div>
                <div class="qa-result-title">
                  QA Evaluation Complete
                </div>

                <div
                  id="qaResultMeta"
                  class="qa-result-meta"
                >
                  AI-assisted call quality evaluation
                </div>
              </div>

              <div class="qa-score-summary">

                <div
                  id="qaOverallScore"
                  class="qa-overall-score"
                >
                  —
                </div>

                <div class="qa-score-label">
                  Overall Score
                </div>

              </div>

              <div class="qa-export-actions">

                <button
                  id="btnExportQAWord"
                  class="qa-export-btn word"
                  type="button"
                  disabled
                >
                  📝 Word
                </button>

                <button
                  id="btnExportQAPDF"
                  class="qa-export-btn pdf"
                  type="button"
                  disabled
                >
                  📄 PDF
                </button>

                <button
                  id="btnExportQAExcel"
                  class="qa-export-btn excel"
                  type="button"
                  disabled
                >
                  📊 Excel
                </button>

              </div>

            </div>

            <div
              id="qaResultQuestions"
              class="qa-result-questions"
            ></div>

            <div
              id="qaFeedback"
              class="qa-feedback"
            >

              <div class="qa-feedback-title">
                💡 Feedback
              </div>

              <div class="qa-feedback-grid">

                <div class="qa-feedback-block">
                  <div class="qa-feedback-label">
                    Strengths
                  </div>
                  <div
                    id="qaStrengths"
                    class="qa-feedback-content"
                  >
                    —
                  </div>
                </div>

                <div class="qa-feedback-block">
                  <div class="qa-feedback-label">
                    Coaching
                  </div>
                  <div
                    id="qaCoaching"
                    class="qa-feedback-content"
                  >
                    —
                  </div>
                </div>

                <div class="qa-feedback-block">
                  <div class="qa-feedback-label">
                    OTIs
                  </div>
                  <div
                    id="qaOTIs"
                    class="qa-feedback-content"
                  >
                    —
                  </div>
                </div>

                <div class="qa-feedback-block">
                  <div class="qa-feedback-label">
                    Remarks
                  </div>
                  <div
                    id="qaRemarks"
                    class="qa-feedback-content"
                  >
                    —
                  </div>
                </div>

              </div>

            </div>

          </div>'''

if old not in html:
    raise SystemExit("ERROR: Expected QA result HTML block was not found.")

html = html.replace(old, new, 1)
HTML.write_text(html)

# ---------------------------------------------------------
# 2. CSS — theme-aware QA result UI
# ---------------------------------------------------------

css = CSS.read_text()

marker = "/* =========================================================\n   QA STEP 4 — RESULT PRESENTATION\n   ========================================================= */"

if marker not in css:

    block = r'''
/* =========================================================
   QA STEP 4 — RESULT PRESENTATION
   ========================================================= */

.qa-result {
  gap: 14px;
}

.qa-result-toolbar {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 14px !important;

  padding: 15px 17px !important;

  background: var(--surface) !important;
  color: var(--text) !important;

  border: 1px solid var(--border) !important;
  border-radius: 13px !important;
}

.qa-result-title {
  color: var(--text) !important;
}

.qa-result-meta {
  color: var(--text2) !important;
}

.qa-score-summary {
  min-width: 82px;
  padding: 7px 11px;
  text-align: center;

  border-radius: 10px;
  background: var(--surface2);
  border: 1px solid var(--border);
}

.qa-overall-score {
  color: var(--primary);
  font-size: 20px;
  line-height: 1;
  font-weight: 850;
}

.qa-score-label {
  margin-top: 4px;
  color: var(--text2);
  font-size: 9px;
  font-weight: 700;
}

/* QUESTION LIST */

.qa-result-questions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.qa-question-card {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr) auto;
  gap: 11px;

  padding: 12px 13px;

  background: var(--surface) !important;
  border: 1px solid var(--border) !important;
  border-radius: 11px;

  color: var(--text) !important;
}

.qa-question-number {
  width: 30px;
  height: 30px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 9px;

  background: var(--surface2);
  color: var(--primary);

  font-size: 10px;
  font-weight: 850;
}

.qa-question-title {
  color: var(--text);
  font-size: 11px;
  font-weight: 800;
  line-height: 1.4;
}

.qa-question-evidence {
  margin-top: 5px;
  color: var(--text2);
  font-size: 10px;
  line-height: 1.45;
}

.qa-question-score {
  align-self: start;

  padding: 5px 8px;

  border-radius: 7px;

  font-size: 9px;
  font-weight: 850;

  white-space: nowrap;
}

.qa-badge-yes {
  background: #dcfce7;
  color: #15803d;
}

.qa-badge-no {
  background: #fee2e2;
  color: #b91c1c;
}

.qa-badge-na {
  background: var(--surface2);
  color: var(--text2);
}

.qa-badge-unknown {
  background: #fef3c7;
  color: #a16207;
}

.qa-badge-score {
  background: var(--surface2);
  color: var(--primary);
}

.qa-badge-neutral {
  background: var(--surface2);
  color: var(--text2);
}

/* FEEDBACK */

.qa-feedback {
  padding: 15px;

  background: var(--surface) !important;
  border: 1px solid var(--border) !important;
  border-radius: 13px;

  color: var(--text) !important;
}

.qa-feedback-title {
  color: var(--text);
  font-size: 13px;
  font-weight: 850;
  margin-bottom: 11px;
}

.qa-feedback-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}

.qa-feedback-block {
  padding: 11px;

  background: var(--surface2);
  border: 1px solid var(--border);
  border-radius: 9px;
}

.qa-feedback-label {
  color: var(--primary);
  font-size: 9px;
  font-weight: 850;
  text-transform: uppercase;
  letter-spacing: .04em;
}

.qa-feedback-content {
  margin-top: 5px;
  color: var(--text2);
  font-size: 10px;
  line-height: 1.5;
}

@media (max-width: 650px) {

  .qa-result-toolbar {
    flex-wrap: wrap;
  }

  .qa-score-summary {
    order: 2;
  }

  .qa-export-actions {
    width: 100%;
    justify-content: flex-start;
  }

  .qa-question-card {
    grid-template-columns: 34px minmax(0, 1fr);
  }

  .qa-question-score {
    grid-column: 2;
    justify-self: start;
  }

  .qa-feedback-grid {
    grid-template-columns: 1fr;
  }
}
'''

    css += "\n\n" + marker + "\n" + block

CSS.write_text(css)

# ---------------------------------------------------------
# 3. JS — renderer
# ---------------------------------------------------------

js = JS.read_text()

marker_js = "// =========================================================\n// QA STEP 4 — RESULT RENDERER\n// ========================================================="

if marker_js not in js:

    renderer = r'''
// =========================================================
// QA STEP 4 — RESULT RENDERER
// =========================================================

function qaSafeText(value, fallback = "Not available") {
  if (value === null || value === undefined) {
    return fallback;
  }

  const result = String(value).trim();

  return result || fallback;
}

function qaArrayText(value) {
  if (!Array.isArray(value)) {
    return qaSafeText(value, "None");
  }

  const values = value
    .map((item) => qaSafeText(item, ""))
    .filter(Boolean);

  return values.length ? values.join(" • ") : "None";
}

function qaResultBadge(value, criterion = {}) {

  const normalized =
    qaSafeText(value, "")
      .toUpperCase()
      .replace(/-/g, "_");

  if (criterion.type === "score") {
    return {
      label: qaSafeText(value, "—"),
      className: "qa-badge-score",
    };
  }

  if (normalized === "YES") {
    return {
      label: "YES",
      className: "qa-badge-yes",
    };
  }

  if (normalized === "NO") {
    return {
      label: "NO",
      className: "qa-badge-no",
    };
  }

  if (
    normalized === "N/A" ||
    normalized === "NA"
  ) {
    return {
      label: "N/A",
      className: "qa-badge-na",
    };
  }

  if (
    normalized === "UNABLE_TO_DETERMINE" ||
    normalized === "UNDETERMINED"
  ) {
    return {
      label: "Unable to Determine",
      className: "qa-badge-unknown",
    };
  }

  return {
    label: qaSafeText(value, "—"),
    className: "qa-badge-neutral",
  };
}

function qaExtractQuestions(result) {

  if (Array.isArray(result?.questions)) {
    return result.questions;
  }

  if (Array.isArray(result?.criteria)) {
    return result.criteria;
  }

  const output = [];

  for (let i = 1; i <= 17; i++) {

    const key =
      window.QA_CRITERIA?.find(
        (item) => item.id === i
      )?.key;

    if (!key) {
      continue;
    }

    const item =
      result?.[key] ||
      result?.answers?.[key] ||
      result?.results?.[key];

    if (item !== undefined) {
      output.push({
        id: i,
        key,
        ...(
          typeof item === "object"
            ? item
            : { result: item }
        ),
      });
    }
  }

  return output;
}

function renderQAResult(result) {

  const root =
    document.getElementById("qaResult");

  const questions =
    document.getElementById("qaResultQuestions");

  const score =
    document.getElementById("qaOverallScore");

  const meta =
    document.getElementById("qaResultMeta");

  if (!root || !questions) {
    console.warn("QA result UI elements were not found.");
    return;
  }

  if (!result) {
    root.classList.add("hidden");
    return;
  }

  root.classList.remove("hidden");

  const overall =
    result?.overall ||
    result?.score ||
    result?.overallScore ||
    {};

  const scoreValue =
    overall?.percentage ??
    overall?.score ??
    result?.score ??
    result?.overallScore;

  if (score) {
    score.textContent =
      Number.isFinite(Number(scoreValue))
        ? `${Number(scoreValue).toFixed(0)}%`
        : "—";
  }

  if (meta) {
    const incidentNumber =
      result?.metadata?.ticketNumber ||
      result?.ticketNumber ||
      currentQAIncidentContext?.number ||
      "Current Incident";

    const agent =
      result?.metadata?.agentName ||
      result?.agentName ||
      "Agent";

    meta.textContent =
      `${agent} • ${incidentNumber} • AI-assisted QA evaluation`;
  }

  const criteria =
    window.QA_CRITERIA ||
    [];

  const items =
    qaExtractQuestions(result);

  if (!items.length) {
    questions.innerHTML = `
      <div class="qa-question-card">
        <div class="qa-question-number">—</div>
        <div>
          <div class="qa-question-title">
            QA result received
          </div>
          <div class="qa-question-evidence">
            The evaluation completed, but the question-level
            result structure was not available for display.
          </div>
        </div>
        <div class="qa-question-score qa-badge-neutral">
          REVIEW
        </div>
      </div>
    `;

  } else {

    questions.innerHTML =
      items.map((item, index) => {

        const criterion =
          criteria.find(
            (candidate) =>
              candidate.id === Number(item.id)
          ) ||
          {};

        const value =
          item.result ??
          item.answer ??
          item.value ??
          item.status ??
          item.score ??
          "—";

        const evidence =
          item.evidence ??
          item.reason ??
          item.reasoning ??
          item.explanation ??
          item.notes ??
          "";

        const badge =
          qaResultBadge(value, criterion);

        return `
          <div class="qa-question-card">

            <div class="qa-question-number">
              Q${item.id || index + 1}
            </div>

            <div>

              <div class="qa-question-title">
                ${qaSafeText(
                  criterion.title ||
                  item.title ||
                  item.question,
                  `Question ${item.id || index + 1}`
                )}
              </div>

              ${
                evidence
                  ? `
                    <div class="qa-question-evidence">
                      ${qaSafeText(evidence)}
                    </div>
                  `
                  : ""
              }

            </div>

            <div class="qa-question-score ${badge.className}">
              ${badge.label}
            </div>

          </div>
        `;

      }).join("");
  }

  const q17 =
    result?.q17 ||
    result?.feedback ||
    {};

  const strengths =
    document.getElementById("qaStrengths");

  const coaching =
    document.getElementById("qaCoaching");

  const otis =
    document.getElementById("qaOTIs");

  const remarks =
    document.getElementById("qaRemarks");

  if (strengths) {
    strengths.textContent =
      qaArrayText(q17.strengths);
  }

  if (coaching) {
    coaching.textContent =
      qaArrayText(q17.coaching);
  }

  if (otis) {
    otis.textContent =
      qaArrayText(q17.otis);
  }

  if (remarks) {
    remarks.textContent =
      qaSafeText(q17.remarks, "None");
  }

  // Enable exports only after a real result exists.
  [
    "btnExportQAWord",
    "btnExportQAPDF",
    "btnExportQAExcel",
  ].forEach((id) => {

    const button =
      document.getElementById(id);

    if (button) {
      button.disabled = false;
    }

  });

  console.log(
    "QA result rendered:",
    result
  );
}

window.renderQAResult = renderQAResult;

'''

    # Insert before Step 4 isn't already present.
    js += "\n\n" + marker_js + "\n" + renderer

# ---------------------------------------------------------
# 4. Replace the success section so renderer is called
# ---------------------------------------------------------

old_success = '''      window.currentQAResult =
        await evaluateQA({

          incidentContext:
            currentQAIncidentContext,

          audioAnalysis:
            currentQAAudioAnalysis,

        });

      console.log(
        "QA evaluation completed successfully. Q1-Q17 results are now available in window.currentQAResult."
      );'''

new_success = '''      window.currentQAResult =
        await evaluateQA({

          incidentContext:
            currentQAIncidentContext,

          audioAnalysis:
            currentQAAudioAnalysis,

        });

      renderQAResult(
        window.currentQAResult
      );

      console.log(
        "QA evaluation completed successfully. Q1-Q17 results are now available in window.currentQAResult."
      );'''

if old_success in js:
    js = js.replace(old_success, new_success, 1)
elif "renderQAResult(" not in js:
    print("WARNING: QA evaluation success block was not found; renderer was created but not auto-called.")

JS.write_text(js)

print("Step 4 completed.")
print("Updated:")
print(" - src/sidepanel/sidepanel.html")
print(" - src/sidepanel/sidepanel.css")
print(" - src/sidepanel/sidepanel.js")
print()
print("QA result renderer is now connected.")

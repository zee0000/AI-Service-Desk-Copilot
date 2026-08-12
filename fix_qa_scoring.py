from pathlib import Path
import re

path = Path("src/ai/qa/qa-engine.js")

text = path.read_text()

old_pattern = re.compile(
    r'export function calculateQAScore\(result = \{\}\) \{.*?\n\}\n\nexport function normalizeQAResult',
    re.S,
)

new_function = r'''export function calculateQAScore(result = {}) {
  /*
   * =========================================================
   * QA SCORE MODEL
   * =========================================================
   *
   * Q6-Q15 are the actual QA compliance criteria.
   *
   * YES                  -> Passed
   * NO                   -> Failed
   * N/A                  -> Excluded
   * UNABLE_TO_DETERMINE  -> Excluded from score, reported
   *
   * Q16 is the customer recommendation score and is kept
   * completely separate from the 100-point QA compliance score.
   *
   * This prevents a missing/invalid QA result from becoming
   * a misleading score such as 7/100 simply because Q16=7.
   * =========================================================
   */

  const results =
    result &&
    typeof result.results === "object" &&
    result.results !== null
      ? result.results
      : {};

  const applicableCriteria = [];
  const passedCriteria = [];
  const failedCriteria = [];
  const undeterminedCriteria = [];
  const notApplicableCriteria = [];
  const missingCriteria = [];

  for (let id = 6; id <= 15; id += 1) {
    const key = `q${id}`;
    const item = results[key];

    /*
     * Missing criterion is NOT silently treated as N/A.
     * It is tracked separately so an incomplete AI response
     * cannot accidentally produce an inflated score.
     */
    if (!item || typeof item !== "object") {
      missingCriteria.push(key);
      continue;
    }

    /*
     * The normalized QA engine stores the actual decision in
     * item.result.
     *
     * Also accept item.answer defensively in case another
     * evaluator path supplies that property.
     */
    const rawResult =
      item.result ??
      item.answer ??
      "";

    const normalized =
      normalizeResult(
        rawResult,
        QA_RESULTS.UNDETERMINED
      );

    if (normalized === QA_RESULTS.YES) {
      applicableCriteria.push(key);
      passedCriteria.push(key);
      continue;
    }

    if (normalized === QA_RESULTS.NO) {
      applicableCriteria.push(key);
      failedCriteria.push(key);
      continue;
    }

    if (normalized === QA_RESULTS.NA) {
      notApplicableCriteria.push(key);
      continue;
    }

    /*
     * UNABLE_TO_DETERMINE is deliberately excluded from the
     * denominator. It should not be treated as either a pass
     * or a failure.
     */
    undeterminedCriteria.push(key);
  }

  /*
   * QA compliance percentage.
   *
   * Only explicitly applicable YES/NO criteria participate.
   */
  const applicable =
    applicableCriteria.length;

  const passed =
    passedCriteria.length;

  const failed =
    failedCriteria.length;

  const score =
    applicable > 0
      ? Math.round(
          (passed / applicable) * 100
        )
      : 0;

  let rating = "Not Evaluated";

  if (applicable > 0) {
    if (score >= 90) {
      rating = "Excellent";
    } else if (score >= 80) {
      rating = "Very Good";
    } else if (score >= 70) {
      rating = "Good";
    } else if (score >= 60) {
      rating = "Below Average";
    } else {
      rating = "Needs Improvement";
    }
  }

  /*
   * Q16 is deliberately independent.
   */
  const q16 =
    clampScore(
      result.q16?.score ??
      result.q16?.answer
    );

  return {
    score,
    maxScore: 100,
    rating,

    passed,
    failed,
    applicable,

    passedCriteria,
    failedCriteria,
    notApplicableCriteria,
    undeterminedCriteria,
    missingCriteria,

    customerRecommendation: q16,

    summary:
      applicable > 0
        ? `Final QA score ${score}/100 (${rating}). ` +
          `${passed} of ${applicable} applicable QA criteria passed. ` +
          `${failed} failed.` +
          (notApplicableCriteria.length
            ? ` ${notApplicableCriteria.length} marked N/A.`
            : "") +
          (undeterminedCriteria.length
            ? ` ${undeterminedCriteria.length} could not be determined.`
            : "") +
          (missingCriteria.length
            ? ` ${missingCriteria.length} criteria were missing from the AI response.`
            : "") +
          ` Customer recommendation score: ${q16}/10.`
        : `QA evaluation could not be scored because no applicable ` +
          `Q6-Q15 criteria were returned. ` +
          `Customer recommendation score: ${q16}/10.`,

    /*
     * Machine-readable status is useful for the UI/export layer.
     */
    evaluationStatus:
      applicable > 0
        ? "EVALUATED"
        : "INCOMPLETE",

    /*
     * Keep the detailed criterion lists available for the
     * future Word/PDF/Excel export layer.
     */
    details: {
      applicableCriteria,
      passedCriteria,
      failedCriteria,
      notApplicableCriteria,
      undeterminedCriteria,
      missingCriteria,
    },
  };
}

export function normalizeQAResult'''

match = old_pattern.search(text)

if not match:
    raise SystemExit(
        "ERROR: Existing calculateQAScore() block was not found. "
        "No files were changed."
    )

updated = (
    text[:match.start()]
    + new_function
    + text[match.end():]
)

path.write_text(updated)

print("Step 3.1 completed.")
print(f"Updated: {path}")
print()
print("New QA scoring rules:")
print(" - Q6-Q15 = QA compliance score")
print(" - YES = pass")
print(" - NO = fail")
print(" - N/A = excluded")
print(" - UNABLE_TO_DETERMINE = excluded and reported")
print(" - Missing criteria = reported as incomplete")
print(" - Q16 = separate customer recommendation score")
print(" - Q16 no longer contributes to the 100-point QA score")

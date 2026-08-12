from pathlib import Path
import re
from datetime import datetime
import shutil

path = Path("src/ai/qa/qa-engine.js")

if not path.exists():
    raise SystemExit(f"File not found: {path}")

text = path.read_text()

# ---------------------------------------------------------
# BACKUP
# ---------------------------------------------------------

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = path.with_name(
    f"{path.name}.backup_qa_normalization_{timestamp}"
)

shutil.copy2(path, backup)

# ---------------------------------------------------------
# FIX 1
# normalizeItem()
#
# Gemini returns:
#
# {
#   answer: "YES",
#   evidence: "...",
#   confidence: "HIGH"
# }
#
# Existing code expected:
#
# {
#   result: "YES",
#   evidence: "...",
#   confidence: "HIGH"
# }
#
# Accept BOTH formats.
# ---------------------------------------------------------

old_normalize_item = '''function normalizeItem(item) {
  const source =
    item && typeof item === "object"
      ? item
      : {};

  return {
    result: normalizeResult(source.result),

    confidence:
      normalizeConfidence(source.confidence),

    evidence:
      asText(source.evidence),

    reason:
      asText(source.reason),
  };
}'''

new_normalize_item = '''function normalizeItem(item) {
  const source =
    item && typeof item === "object"
      ? item
      : {};

  /*
   * Gemini may return binary QA answers as either:
   *
   *   result: "YES"
   *
   * or:
   *
   *   answer: "YES"
   *
   * Accept both formats.
   */
  const rawResult =
    source.result ??
    source.answer ??
    "";

  return {
    result:
      normalizeResult(
        rawResult
      ),

    confidence:
      normalizeConfidence(
        source.confidence
      ),

    evidence:
      asText(
        source.evidence
      ),

    reason:
      asText(
        source.reason
      ),
  };
}'''

if old_normalize_item not in text:
    raise SystemExit(
        "ERROR: normalizeItem() block was not found. "
        "No changes were made."
    )

text = text.replace(
    old_normalize_item,
    new_normalize_item,
    1
)

# ---------------------------------------------------------
# FIX 2
# normalizeQAResult()
#
# Gemini currently returns Q6-Q17 at the ROOT level:
#
# {
#   q6: {...},
#   q7: {...},
#   ...
#   q16: {...},
#   q17: {...}
# }
#
# Existing code expects:
#
# {
#   results: {
#     q6: {...},
#     ...
#   }
# }
#
# Accept BOTH structures.
# ---------------------------------------------------------

old_raw_results = '''  const rawResults =
    source.results || {};

  const results = {};'''

new_raw_results = '''  /*
   * Gemini may return QA criteria in either of two valid
   * structures.
   *
   * Structure A:
   *
   * {
   *   results: {
   *     q6: {...},
   *     q7: {...}
   *   }
   * }
   *
   * Structure B:
   *
   * {
   *   q6: {...},
   *   q7: {...}
   * }
   *
   * Support both formats.
   */
  const rawResults =
    source.results &&
    typeof source.results === "object"
      ? source.results
      : source;

  const results = {};'''

if old_raw_results not in text:
    raise SystemExit(
        "ERROR: rawResults block was not found. "
        "No changes were made."
    )

text = text.replace(
    old_raw_results,
    new_raw_results,
    1
)

# ---------------------------------------------------------
# FIX 3
# Preserve Gemini Q16 answer.
#
# The existing normalizer may only look at results.q16.
# Gemini currently returns top-level q16.
# ---------------------------------------------------------

old_q16_block = '''  const q16 =
    source.q16 &&
    typeof source.q16 === "object"
      ? source.q16
      : {};'''

new_q16_block = '''  /*
   * Q16 may be returned at the root level or inside results.
   */
  const q16Source =
    (
      source.q16 &&
      typeof source.q16 === "object"
    )
      ? source.q16
      : (
          rawResults.q16 &&
          typeof rawResults.q16 === "object"
        )
        ? rawResults.q16
        : {};

  const q16 =
    {
      score:
        q16Source.score ??
        q16Source.answer ??
        7,

      answer:
        q16Source.answer ??
        q16Source.score ??
        7,

      confidence:
        normalizeConfidence(
          q16Source.confidence
        ),

      evidence:
        asText(
          q16Source.evidence
        ),

      reason:
        asText(
          q16Source.reason
        ),
    };'''

if old_q16_block in text:
    text = text.replace(
        old_q16_block,
        new_q16_block,
        1
    )
else:
    # If the exact q16 block is not present, do not
    # guess where to insert it.
    print(
        "INFO: Existing q16 block pattern was not found. "
        "Q6-Q15 fixes will still be applied."
    )

# ---------------------------------------------------------
# WRITE
# ---------------------------------------------------------

path.write_text(text)

print("==============================================")
print("Step 3.4 completed.")
print("==============================================")
print(f"Updated: {path}")
print(f"Backup:  {backup}")
print()
print("Normalization fixes:")
print(" - Supports root-level q6-q15")
print(" - Supports results.q6-q15")
print(" - Supports Gemini 'answer' property")
print(" - Supports existing 'result' property")
print(" - Preserves Q16 answer/score")
print(" - No scoring rules changed")
print("==============================================")

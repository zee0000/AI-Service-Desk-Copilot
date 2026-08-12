from pathlib import Path
import shutil
from datetime import datetime

path = Path("src/ai/qa/qa-engine.js")

if not path.exists():
    raise SystemExit(f"File not found: {path}")

text = path.read_text()

old = '''function normalizeItem(item) {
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

new = '''function normalizeItem(item) {
  const source =
    item && typeof item === "object"
      ? item
      : {};

  /*
   * Gemini may return the QA decision using different property
   * names even though the requested schema uses "result".
   *
   * Internally, "result" remains the canonical property.
   */
  const rawResult =
    source.result ??
    source.answer ??
    source.decision ??
    source.status ??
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
        source.evidence ??
        source.supportingEvidence ??
        source.evidenceText
      ),

    reason:
      asText(
        source.reason ??
        source.explanation ??
        source.rationale
      ),
  };
}'''

if old not in text:
    raise SystemExit(
        "Target normalizeItem() block was not found. "
        "No changes were made."
    )

backup = path.with_name(
    path.name +
    ".backup_qa_normalization_" +
    datetime.now().strftime("%Y%m%d_%H%M%S")
)

shutil.copy2(path, backup)

text = text.replace(old, new, 1)

path.write_text(text)

print("Step 3.2 completed.")
print(f"Updated: {path}")
print(f"Backup: {backup}")
print()
print("QA normalization now accepts:")
print(" - result")
print(" - answer")
print(" - decision")
print(" - status")
print()
print("Canonical internal property remains: result")

from pathlib import Path
import re
import shutil
from datetime import datetime

path = Path("src/ai/qa/qa-engine.js")

if not path.exists():
    raise SystemExit(f"ERROR: File not found: {path}")

text = path.read_text()

# =========================================================
# BACKUP
# =========================================================

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = path.with_name(
    f"{path.name}.backup_qa_normalization_v2_{timestamp}"
)

shutil.copy2(path, backup)

# =========================================================
# FIX 1 — normalizeItem()
# =========================================================

normalize_item_pattern = re.compile(
    r'function\s+normalizeItem\s*\(\s*item\s*\)\s*\{'
    r'.*?'
    r'\n\}',
    re.S,
)

match = normalize_item_pattern.search(text)

if not match:
    print("ERROR: Could not locate normalizeItem().")
    print("NO CHANGES MADE.")
    raise SystemExit(1)

old_block = match.group(0)

new_block = '''function normalizeItem(item) {
  const source =
    item && typeof item === "object"
      ? item
      : {};

  /*
   * Gemini may return the QA decision using either:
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
        rawResult,
        QA_RESULTS.UNDETERMINED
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

text = (
    text[:match.start()]
    + new_block
    + text[match.end():]
)

print("FIX 1: normalizeItem() updated.")

# =========================================================
# FIX 2 — rawResults
# =========================================================

raw_results_pattern = re.compile(
    r'const\s+rawResults\s*=\s*'
    r'.*?;'
    r'\s*'
    r'const\s+results\s*=\s*\{\};',
    re.S,
)

match = raw_results_pattern.search(text)

if not match:
    print("ERROR: Could not locate rawResults block.")
    print("Restoring backup.")
    shutil.copy2(backup, path)
    raise SystemExit(1)

new_raw_results = '''/*
   * Gemini can return QA criteria in either structure:
   *
   * A:
   * {
   *   results: {
   *     q6: {...}
   *   }
   * }
   *
   * B:
   * {
   *   q6: {...},
   *   q7: {...}
   * }
   *
   * Support both.
   */
  const rawResults =
    source.results &&
    typeof source.results === "object"
      ? source.results
      : source;

  const results = {};'''

text = (
    text[:match.start()]
    + new_raw_results
    + text[match.end():]
)

print("FIX 2: rawResults handling updated.")

# =========================================================
# FIX 3 — Make Q16 accept answer OR score
# =========================================================

# Find the q16 normalization area inside normalizeQAResult.
# We will not replace the whole function. Instead, ensure
# the q16 object is normalized from both answer and score.

q16_pattern = re.compile(
    r'if\s*\(\s*source\.q16\s*'
    r'[\s\S]{0,1200}?'
    r'\n\s*\}',
    re.S,
)

# We don't blindly replace this area because the existing
# project may have additional logic around Q16.
# Instead, add a compatibility normalization immediately
# after rawResults is established.

anchor = '''  const results = {};'''

q16_compatibility = '''

  /*
   * Q16 compatibility:
   * Gemini may return q16.answer or q16.score.
   */
  const rawQ16 =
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
        : null;

  if (rawQ16) {
    rawResults.q16 = {
      ...rawQ16,

      answer:
        rawQ16.answer ??
        rawQ16.score ??
        7,

      score:
        rawQ16.score ??
        rawQ16.answer ??
        7,
    };
  }
'''

# Insert only once.
if q16_compatibility.strip() not in text:
    pos = text.find(anchor)

    if pos == -1:
        print("ERROR: Could not locate results initialization.")
        print("Restoring backup.")
        shutil.copy2(backup, path)
        raise SystemExit(1)

    insert_pos = pos + len(anchor)

    text = (
        text[:insert_pos]
        + q16_compatibility
        + text[insert_pos:]
    )

    print("FIX 3: Q16 answer/score compatibility added.")
else:
    print("FIX 3: Q16 compatibility already present.")

# =========================================================
# WRITE
# =========================================================

path.write_text(text)

print()
print("==============================================")
print("Step 3.4 completed successfully.")
print("==============================================")
print(f"Updated : {path}")
print(f"Backup  : {backup}")
print()
print("Changes:")
print("  1. Gemini root-level q6-q15 supported")
print("  2. results.q6-q15 still supported")
print("  3. answer property supported")
print("  4. result property still supported")
print("  5. Q16 answer/score supported")
print("  6. QA scoring rules NOT changed")
print("==============================================")

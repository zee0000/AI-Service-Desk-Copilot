from pathlib import Path
import shutil
from datetime import datetime

path = Path("src/ai/qa/qa-evaluator.js")

if not path.exists():
    raise SystemExit(f"File not found: {path}")

text = path.read_text()

marker = '''  // Normalize through the existing QA engine.
  const normalized =
    normalizeQAResult(
      parsed,
      {
        context: qaContext,
        audioAnalysis,
      }
    );
'''

replacement = '''  // =========================================================
  // QA NORMALIZATION DIAGNOSTICS
  // =========================================================

  console.log("========================================");
  console.log("QA DIAGNOSTIC — RAW GEMINI RESULT");
  console.log("Raw parsed object:", parsed);
  console.log(
    "Raw result keys:",
    parsed?.results
      ? Object.keys(parsed.results)
      : []
  );

  for (const id of Array.from(
    { length: 10 },
    (_, index) => index + 6
  )) {
    const key = `q${id}`;

    console.log(
      `RAW ${key}:`,
      parsed?.results?.[key]
    );
  }

  console.log(
    "RAW Q16:",
    parsed?.results?.q16 ||
    parsed?.q16
  );

  console.log("========================================");

  // Normalize through the existing QA engine.
  const normalized =
    normalizeQAResult(
      parsed,
      {
        context: qaContext,
        audioAnalysis,
      }
    );

  // =========================================================
  // QA NORMALIZATION RESULT DIAGNOSTICS
  // =========================================================

  console.log("========================================");
  console.log("QA DIAGNOSTIC — NORMALIZED RESULT");

  for (const id of Array.from(
    { length: 10 },
    (_, index) => index + 6
  )) {
    const key = `q${id}`;

    console.log(
      `NORMALIZED ${key}:`,
      normalized?.results?.[key]
    );
  }

  console.log(
    "NORMALIZED Q16:",
    normalized?.q16
  );

  console.log("========================================");
'''

if marker not in text:
    raise SystemExit(
        "Target normalization section was not found. "
        "No changes were made."
    )

backup = path.with_name(
    path.name +
    ".backup_qa_diagnostics_" +
    datetime.now().strftime("%Y%m%d_%H%M%S")
)

shutil.copy2(path, backup)

text = text.replace(marker, replacement, 1)

path.write_text(text)

print("Step 3.3 completed.")
print(f"Updated: {path}")
print(f"Backup: {backup}")
print()
print("Added diagnostics for:")
print(" - Raw Gemini Q6-Q15")
print(" - Raw Gemini Q16")
print(" - Normalized Q6-Q15")
print(" - Normalized Q16")
print()
print("No QA scoring rules were changed.")

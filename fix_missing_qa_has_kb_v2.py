from pathlib import Path
from datetime import datetime
import shutil

path = Path("src/ai/qa/qa-engine.js")

if not path.exists():
    raise SystemExit(f"ERROR: {path} not found.")

text = path.read_text()

# ---------------------------------------------------------
# Safety checks
# ---------------------------------------------------------

if "function qaHasKBArticle(" in text:
    print("qaHasKBArticle() already exists.")
    print("No changes made.")
    raise SystemExit(0)

if "function q13HasKBArticle(" not in text:
    raise SystemExit(
        "ERROR: Existing q13HasKBArticle() was not found. "
        "No changes made."
    )

# ---------------------------------------------------------
# Backup
# ---------------------------------------------------------

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

backup = path.with_name(
    f"{path.name}.backup_missing_qa_has_kb_{timestamp}"
)

shutil.copy2(path, backup)

# ---------------------------------------------------------
# Compatibility wrapper
# ---------------------------------------------------------

new_function = """
// =========================================================
// KB ARTICLE COMPATIBILITY HELPER
// =========================================================
//
// The Q13 engine already contains q13HasKBArticle().
//
// Some incident-evidence diagnostics use the generic
// qaHasKBArticle() name.
//
// Keep a single underlying KB detection implementation
// instead of creating a second independent detector.
// =========================================================

function qaHasKBArticle(
  incident = {},
  context = {}
) {
  return q13HasKBArticle(
    incident,
    context
  );
}

"""

# ---------------------------------------------------------
# Insert immediately before q13HasKBArticle()
// ---------------------------------------------------------

anchor = "function q13HasKBArticle("

position = text.find(anchor)

if position == -1:
    print("ERROR: q13HasKBArticle() anchor not found.")
    print("No changes were made.")

    try:
        backup.unlink()
    except Exception:
        pass

    raise SystemExit(1)

text = (
    text[:position]
    + new_function
    + text[position:]
)

path.write_text(text)

print("==============================================")
print("Step 5.4 completed successfully.")
print("==============================================")
print(f"Updated : {path}")
print(f"Backup  : {backup}")
print()
print("Fixed:")
print("  - qaHasKBArticle() runtime reference")
print("  - Reuses existing q13HasKBArticle()")
print("  - No duplicate KB detection logic")
print()
print("No QA scoring rules were changed.")
print("No Q12/Q13 business rules were changed.")
print("All modifications were performed by Python.")
print("==============================================")

from pathlib import Path
import re
import shutil
from datetime import datetime

ROOT = Path.cwd()

sidepanel = ROOT / "src/sidepanel/sidepanel.js"
docx = ROOT / "src/ai/reports/docx-report.js"

if not sidepanel.exists():
    raise SystemExit(f"ERROR: {sidepanel} not found")

if not docx.exists():
    raise SystemExit(f"ERROR: {docx} not found")

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

sidepanel_backup = sidepanel.with_name(
    f"sidepanel.js.backup_report_fix_{timestamp}"
)

docx_backup = docx.with_name(
    f"docx-report.js.backup_report_fix_{timestamp}"
)

shutil.copy2(sidepanel, sidepanel_backup)
shutil.copy2(docx, docx_backup)

print(f"Backup created: {sidepanel_backup}")
print(f"Backup created: {docx_backup}")


# =========================================================
# FIX DOCX GENERATOR
# =========================================================

text = docx.read_text(encoding="utf-8")

packer_marker = "const blob = await Packer.toBlob(document);"

if packer_marker not in text:
    raise SystemExit(
        "ERROR: Could not find Packer.toBlob(document)"
    )

packer_index = text.index(packer_marker)

return_blob_match = re.search(
    r"return\s+blob\s*;",
    text[packer_index:],
)

if not return_blob_match:
    raise SystemExit(
        "ERROR: Could not find return blob after Packer.toBlob"
    )

return_start = packer_index + return_blob_match.start()
return_end = packer_index + return_blob_match.end()

replacement = """const blob = await Packer.toBlob(document);

  // Generator returns the Blob.
  // Downloading is handled by sidepanel.js.
  return blob;"""

text = (
    text[:packer_index]
    + replacement
    + text[return_end:]
)

docx.write_text(text, encoding="utf-8")

print("DOCX generator fixed.")


# =========================================================
# REMOVE LARGE REPORT PREVIEW
# =========================================================

text = sidepanel.read_text(encoding="utf-8")

render_count = text.count("renderIncidentReport(report);")

print(
    f"Found {render_count} renderIncidentReport(report); call(s)."
)

if render_count > 0:

    replacement = """// Report generated successfully.
// The full report is intentionally NOT rendered here.
// Users can generate PDF, Word, or Excel directly.

if (loadingStatus) {
  loadingStatus.textContent =
    "AI incident report is ready. Choose PDF, Word, or Excel.";
}

loading?.classList.add("hidden");
result?.classList.add("hidden");

showToast(
  "AI incident report is ready. Use PDF, Word, or Excel to generate the file."
);"""

    text = text.replace(
        "renderIncidentReport(report);",
        replacement,
        1
    )

    sidepanel.write_text(text, encoding="utf-8")

    print("Large report preview removed.")
else:
    print("No report preview call found.")


# =========================================================
# VALIDATION
# =========================================================

docx_after = docx.read_text(encoding="utf-8")
sidepanel_after = sidepanel.read_text(encoding="utf-8")

print()
print("========== VALIDATION ==========")

print(
    "DOCX Packer:",
    "OK" if "Packer.toBlob(document)" in docx_after else "MISSING"
)

print(
    "DOCX returns Blob:",
    "OK" if re.search(r"return\s+blob\s*;", docx_after) else "MISSING"
)

print(
    "DOCX old download:",
    "STILL PRESENT"
    if "document.createElement(\"a\")" in docx_after
    else "REMOVED"
)

print(
    "Large preview:",
    "STILL PRESENT"
    if "renderIncidentReport(report);" in sidepanel_after
    else "REMOVED"
)

print()
print("DONE.")

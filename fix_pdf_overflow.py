from pathlib import Path
from datetime import datetime
import shutil
import re

ROOT = Path.cwd()
PDF = ROOT / "src/ai/reports/pdf-report.js"

if not PDF.exists():
    raise SystemExit(f"ERROR: {PDF} not found")

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = PDF.with_name(f"pdf-report.js.backup_overflow_{timestamp}")

shutil.copy2(PDF, backup)
print(f"Backup created: {backup}")

text = PDF.read_text(encoding="utf-8")

# ---------------------------------------------------------
# 1. Add a safe width helper before executiveSummary()
# ---------------------------------------------------------

marker = "  // =======================================\n  // EXECUTIVE SUMMARY"

helper = """  // =======================================
  // SAFE PDF TEXT WIDTH
  // =======================================

  getSafeTextWidth(extraPadding = 0) {
    const pageWidth =
      typeof this.doc.internal?.pageSize?.getWidth === "function"
        ? this.doc.internal.pageSize.getWidth()
        : this.pageWidth;

    const safeMargin = Number(this.margin) || 18;

    return Math.max(
      20,
      pageWidth - (safeMargin * 2) - extraPadding
    );
  }

"""

if marker not in text:
    raise SystemExit("ERROR: Could not locate EXECUTIVE SUMMARY section.")

if "getSafeTextWidth(extraPadding = 0)" not in text:
    text = text.replace(marker, helper + marker, 1)
    print("Added safe PDF text-width helper.")
else:
    print("Safe PDF text-width helper already exists.")

# ---------------------------------------------------------
# 2. Fix Executive Summary wrapping
# ---------------------------------------------------------

old = """    const lines = this.doc.splitTextToSize(summary, this.contentWidth - 12);"""

new = """    const summaryWidth = this.getSafeTextWidth(12);

    const lines = this.doc.splitTextToSize(
      summary,
      summaryWidth
    );"""

if old in text:
    text = text.replace(old, new, 1)
    print("Fixed Executive Summary text wrapping.")
else:
    print("WARNING: Executive Summary wrapping line not found.")

# ---------------------------------------------------------
# 3. Fix the summary box width so it matches the text width
# ---------------------------------------------------------

old_box = """    this.doc.roundedRect(this.margin, this.y, this.contentWidth, height, 3, 3, "F");"""

new_box = """    const summaryBoxWidth = this.getSafeTextWidth(0);

    this.doc.roundedRect(
      this.margin,
      this.y,
      summaryBoxWidth,
      height,
      3,
      3,
      "F"
    );"""

# Only replace the first occurrence — this is the Executive Summary box.
if old_box in text:
    text = text.replace(old_box, new_box, 1)
    print("Fixed Executive Summary box width.")
else:
    print("WARNING: Executive Summary box line not found.")

# ---------------------------------------------------------
# 4. Make sure summary text has a little more right padding
# ---------------------------------------------------------

old_text = """    this.doc.text(lines, this.margin + 6, this.y + 7);"""

new_text = """    this.doc.text(
      lines,
      this.margin + 6,
      this.y + 7,
      {
        maxWidth: this.getSafeTextWidth(18),
      }
    );"""

if old_text in text:
    text = text.replace(old_text, new_text, 1)
    print("Added hard maxWidth to Executive Summary text.")
else:
    print("WARNING: Executive Summary text output line not found.")

# ---------------------------------------------------------
# Save
# ---------------------------------------------------------

PDF.write_text(text, encoding="utf-8")

print()
print("==========================================")
print("PDF OVERFLOW FIX COMPLETE")
print("==========================================")
print(f"File: {PDF}")
print(f"Backup: {backup}")
print()
print("Next:")
print("  git diff --check")
print("  npm run build")

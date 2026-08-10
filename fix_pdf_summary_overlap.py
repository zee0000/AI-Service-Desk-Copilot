from pathlib import Path
import shutil
from datetime import datetime

pdf = Path("src/ai/reports/pdf-report.js")

if not pdf.exists():
    raise SystemExit(f"ERROR: {pdf} not found")

backup = pdf.with_name(
    f"pdf-report.js.backup_summary_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
)

shutil.copy2(pdf, backup)
print(f"Backup created: {backup}")

text = pdf.read_text(encoding="utf-8")

# ---------------------------------------------------------
# Replace the current Executive Summary function completely
# ---------------------------------------------------------

start_marker = "  executiveSummary() {"
end_marker = "\n  // =======================================\n  // KEY VALUE TABLE"

start = text.find(start_marker)
end = text.find(end_marker, start)

if start == -1:
    raise SystemExit("ERROR: executiveSummary() was not found")

if end == -1:
    raise SystemExit("ERROR: End of executiveSummary() was not found")

new_function = r'''  executiveSummary() {
    this.sectionTitle(
      "🎯",
      "Executive Summary",
      "AI synthesis of the complete incident",
      COLORS.blue
    );

    const summary = text(
      this.report.executiveSummary,
      "No executive summary was returned."
    );

    // ---------------------------------------------------
    // IMPORTANT:
    // Wrap the text ONCE and use the exact same width
    // for both height calculation and rendering.
    // ---------------------------------------------------

    const summaryPadding = 12;

    const summaryWidth = Math.max(
      20,
      this.contentWidth - summaryPadding
    );

    const lines = this.doc.splitTextToSize(
      summary,
      summaryWidth
    );

    // Match the actual line spacing used by the PDF font.
    const lineHeight = 4.8;

    const topPadding = 7;
    const bottomPadding = 7;

    const height =
      Math.max(
        10,
        lines.length * lineHeight +
        topPadding +
        bottomPadding
      );

    // Make sure the complete summary block fits before
    // drawing it.
    this.checkPage(height + 8);

    // ---------------------------------------------------
    // SUMMARY BACKGROUND
    // ---------------------------------------------------

    this.doc.setFillColor(...COLORS.blueLight);

    this.doc.roundedRect(
      this.margin,
      this.y,
      this.contentWidth,
      height,
      3,
      3,
      "F"
    );

    // ---------------------------------------------------
    // SUMMARY TEXT
    // ---------------------------------------------------

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(9);
    this.doc.setTextColor(...COLORS.navy);

    // DO NOT use maxWidth here.
    //
    // splitTextToSize() already wrapped the text above.
    // Passing maxWidth here would cause jsPDF to wrap it
    // again and make the text taller than the box.
    this.doc.text(
      lines,
      this.margin + 6,
      this.y + topPadding
    );

    // ---------------------------------------------------
    // MOVE CURSOR BELOW THE COMPLETE SUMMARY BLOCK
    // ---------------------------------------------------

    this.y += height + 10;
  }

'''

text = text[:start] + new_function + text[end:]

pdf.write_text(text, encoding="utf-8")

print()
print("==========================================")
print("EXECUTIVE SUMMARY OVERLAP FIXED")
print("==========================================")
print()
print(f"Updated: {pdf}")
print(f"Backup:  {backup}")
print()
print("Now run:")
print("  git diff --check")
print("  npm run build")

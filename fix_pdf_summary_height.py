from pathlib import Path
import shutil
from datetime import datetime

pdf = Path("src/ai/reports/pdf-report.js")

if not pdf.exists():
    raise SystemExit(f"ERROR: {pdf} not found")

backup = pdf.with_name(
    f"pdf-report.js.backup_summary_height_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
)

shutil.copy2(pdf, backup)
print(f"Backup created: {backup}")

text = pdf.read_text(encoding="utf-8")

start_marker = "  executiveSummary() {"
end_marker = "\n  // =======================================\n  // KEY VALUE TABLE"

start = text.find(start_marker)
end = text.find(end_marker, start)

if start == -1:
    raise SystemExit("ERROR: executiveSummary() not found")

if end == -1:
    raise SystemExit("ERROR: end of executiveSummary() not found")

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
    // EXECUTIVE SUMMARY TEXT
    // ---------------------------------------------------

    const summaryWidth = Math.max(
      20,
      this.contentWidth - 14
    );

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(9);

    const lines = this.doc.splitTextToSize(
      summary,
      summaryWidth
    );

    // ---------------------------------------------------
    // USE jsPDF'S ACTUAL TEXT DIMENSIONS
    // INSTEAD OF A MANUALLY ESTIMATED LINE HEIGHT
    // ---------------------------------------------------

    let textHeight = 0;

    try {
      const dimensions = this.doc.getTextDimensions(lines, {
        fontSize: 9,
      });

      textHeight = Number(dimensions?.h) || 0;
    } catch (error) {
      console.warn(
        "Unable to calculate PDF text dimensions:",
        error
      );
    }

    // Reliable fallback.
    if (!textHeight || textHeight < 5) {
      textHeight = lines.length * 4.6;
    }

    const topPadding = 7;
    const bottomPadding = 8;

    const height =
      Math.max(
        14,
        textHeight + topPadding + bottomPadding
      );

    // ---------------------------------------------------
    // ENSURE THE WHOLE BLOCK FITS ON THE PAGE
    // ---------------------------------------------------

    this.checkPage(height + 12);

    // ---------------------------------------------------
    // BACKGROUND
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
    // TEXT
    // ---------------------------------------------------

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(9);
    this.doc.setTextColor(...COLORS.navy);

    // The text has already been wrapped with
    // splitTextToSize(), therefore DO NOT provide
    // maxWidth here.
    this.doc.text(
      lines,
      this.margin + 6,
      this.y + topPadding
    );

    // ---------------------------------------------------
    // MOVE COMPLETELY BELOW THE SUMMARY BOX
    // ---------------------------------------------------

    this.y += height + 14;
  }

'''

text = text[:start] + new_function + text[end:]

pdf.write_text(text, encoding="utf-8")

print()
print("==========================================")
print("PDF SUMMARY HEIGHT FIX COMPLETE")
print("==========================================")
print()
print("The Executive Summary now:")
print("  - Uses jsPDF actual text dimensions")
print("  - Calculates the box height from real text")
print("  - Adds bottom padding")
print("  - Moves the next section farther down")
print("  - Does not double-wrap the text")
print()
print("Run:")
print("  git diff --check")
print("  npm run build")

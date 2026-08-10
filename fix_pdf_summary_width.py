from pathlib import Path
import shutil
from datetime import datetime

pdf = Path("src/ai/reports/pdf-report.js")

if not pdf.exists():
    raise SystemExit(f"ERROR: {pdf} not found")

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = pdf.with_name(f"pdf-report.js.backup_summary_width_{timestamp}")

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
    // CALCULATE THE REAL PDF PAGE WIDTH
    // ---------------------------------------------------

    const pageWidth =
      this.doc.internal.pageSize.getWidth();

    const margin = Number(this.margin) || 18;

    // Text starts 6 units inside the box.
    const textX = margin + 6;

    // Keep a safe 8-unit gap from the right margin.
    const rightLimit = pageWidth - margin - 8;

    // This is the ACTUAL available width for text.
    const textWidth = Math.max(
      20,
      rightLimit - textX
    );

    // ---------------------------------------------------
    // WRAP TEXT TO THE REAL AVAILABLE WIDTH
    // ---------------------------------------------------

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(9);

    const lines = this.doc.splitTextToSize(
      summary,
      textWidth
    );

    // ---------------------------------------------------
    // CALCULATE ACTUAL TEXT HEIGHT
    // ---------------------------------------------------

    let textHeight = 0;

    try {
      const dimensions = this.doc.getTextDimensions(lines, {
        fontSize: 9,
      });

      textHeight = Number(dimensions?.h) || 0;
    } catch (error) {
      console.warn(
        "Unable to calculate summary dimensions:",
        error
      );
    }

    if (!textHeight || textHeight < 5) {
      textHeight = lines.length * 4.6;
    }

    const topPadding = 7;
    const bottomPadding = 8;

    const height =
      textHeight +
      topPadding +
      bottomPadding;

    // ---------------------------------------------------
    // PAGE BREAK SAFETY
    // ---------------------------------------------------

    this.checkPage(height + 12);

    // ---------------------------------------------------
    // SUMMARY BOX
    // ---------------------------------------------------

    const boxWidth =
      pageWidth - (margin * 2);

    this.doc.setFillColor(...COLORS.blueLight);

    this.doc.roundedRect(
      margin,
      this.y,
      boxWidth,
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

    // IMPORTANT:
    // Do not pass maxWidth here.
    //
    // splitTextToSize() already performed the wrapping.
    this.doc.text(
      lines,
      textX,
      this.y + topPadding
    );

    // ---------------------------------------------------
    // MOVE BELOW THE COMPLETE SUMMARY
    // ---------------------------------------------------

    this.y += height + 14;
  }

'''

text = text[:start] + new_function + text[end:]

pdf.write_text(text, encoding="utf-8")

print()
print("==========================================")
print("FINAL PDF SUMMARY WIDTH FIX COMPLETE")
print("==========================================")
print()
print("The summary now uses:")
print("  - Actual PDF page width")
print("  - Actual left/right margins")
print("  - Exact text X position")
print("  - Exact available text width")
print("  - jsPDF wrapping")
print("  - Actual text height")
print()
print("Backup:")
print(backup)
print()
print("Next:")
print("  git diff --check")
print("  npm run build")

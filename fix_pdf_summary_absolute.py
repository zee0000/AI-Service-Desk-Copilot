from pathlib import Path
import shutil
from datetime import datetime

pdf = Path("src/ai/reports/pdf-report.js")

if not pdf.exists():
    raise SystemExit(f"ERROR: {pdf} not found")

stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = pdf.with_name(f"pdf-report.js.backup_absolute_{stamp}")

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
    raise SystemExit("ERROR: KEY VALUE TABLE marker not found")

new_function = r'''  executiveSummary() {
    this.sectionTitle(
      "🎯",
      "Executive Summary",
      "AI synthesis of the complete incident",
      COLORS.blue
    );

    // =====================================================
    // EXECUTIVE SUMMARY
    // =====================================================

    const summary = text(
      this.report.executiveSummary,
      "No executive summary was returned."
    );

    // -----------------------------------------------------
    // PDF GEOMETRY
    // -----------------------------------------------------

    const pageWidth =
      this.doc.internal.pageSize.getWidth();

    const margin =
      Number(this.margin) || 18;

    const boxWidth =
      pageWidth - (margin * 2);

    const textX =
      margin + 7;

    /*
     * IMPORTANT:
     *
     * We intentionally use a conservative width.
     * This prevents jsPDF/font metric differences from
     * ever allowing text to reach the right page edge.
     */
    const textWidth =
      Math.min(
        boxWidth - 14,
        0.82 * boxWidth
      );

    // -----------------------------------------------------
    // FONT
    // -----------------------------------------------------

    const fontSize = 9;

    this.doc.setFont(
      "helvetica",
      "normal"
    );

    this.doc.setFontSize(
      fontSize
    );

    this.doc.setTextColor(
      ...COLORS.navy
    );

    // -----------------------------------------------------
    // ABSOLUTE WORD WRAPPER
    // -----------------------------------------------------

    const wrapLine = (value) => {
      const words =
        String(value || "")
          .trim()
          .split(/\s+/);

      const lines = [];
      let current = "";

      for (const word of words) {

        const candidate =
          current
            ? `${current} ${word}`
            : word;

        const measured =
          this.doc.getTextWidth(candidate);

        if (
          !current ||
          measured <= textWidth
        ) {
          current = candidate;
          continue;
        }

        lines.push(current);
        current = word;
      }

      if (current) {
        lines.push(current);
      }

      return lines;
    };

    const paragraphs =
      String(summary)
        .split(/\r?\n/);

    const lines = [];

    for (const paragraph of paragraphs) {
      if (!paragraph.trim()) {
        lines.push("");
        continue;
      }

      lines.push(
        ...wrapLine(paragraph)
      );
    }

    if (!lines.length) {
      lines.push(
        "No executive summary was returned."
      );
    }

    // -----------------------------------------------------
    // HARD SAFETY CHECK
    //
    // If a line is somehow still too wide, split it
    // character-by-character.
    // -----------------------------------------------------

    const safeLines = [];

    for (const originalLine of lines) {

      let line = "";

      for (const character of originalLine) {

        const candidate =
          line + character;

        if (
          !line ||
          this.doc.getTextWidth(candidate) <= textWidth
        ) {
          line = candidate;
        } else {
          safeLines.push(line);
          line = character;
        }
      }

      if (line) {
        safeLines.push(line);
      }
    }

    // -----------------------------------------------------
    // DIMENSIONS
    // -----------------------------------------------------

    const lineHeight = 4.6;

    const topPadding = 7;
    const bottomPadding = 8;

    const boxHeight =
      Math.max(
        18,
        safeLines.length * lineHeight +
        topPadding +
        bottomPadding
      );

    // -----------------------------------------------------
    // PAGE SAFETY
    // -----------------------------------------------------

    this.checkPage(
      boxHeight + 12
    );

    // -----------------------------------------------------
    // BLUE SUMMARY BOX
    // -----------------------------------------------------

    this.doc.setFillColor(
      ...COLORS.blueLight
    );

    this.doc.roundedRect(
      margin,
      this.y,
      boxWidth,
      boxHeight,
      3,
      3,
      "F"
    );

    // -----------------------------------------------------
    // DRAW EVERY LINE INDIVIDUALLY
    //
    // This is deliberate.
    // No array text rendering.
    // No splitTextToSize().
    // No maxWidth.
    // -----------------------------------------------------

    this.doc.setFont(
      "helvetica",
      "normal"
    );

    this.doc.setFontSize(
      fontSize
    );

    this.doc.setTextColor(
      ...COLORS.navy
    );

    let lineY =
      this.y + topPadding;

    for (const line of safeLines) {

      this.doc.text(
        line,
        textX,
        lineY
      );

      lineY += lineHeight;
    }

    // -----------------------------------------------------
    // MOVE TO A DEFINITELY SAFE POSITION
    // -----------------------------------------------------

    this.y +=
      boxHeight + 16;
  }

'''

text = (
    text[:start]
    + new_function
    + text[end:]
)

pdf.write_text(
    text,
    encoding="utf-8"
)

print()
print("================================================")
print("ABSOLUTE EXECUTIVE SUMMARY FIX INSTALLED")
print("================================================")
print()
print("This version:")
print("  - Does NOT use splitTextToSize()")
print("  - Does NOT use maxWidth")
print("  - Uses conservative text width")
print("  - Measures every word")
print("  - Has character-level overflow protection")
print("  - Draws each PDF line individually")
print("  - Calculates box height from exact line count")
print("  - Moves Incident Overview below the box")
print()
print(f"Updated: {pdf}")
print(f"Backup:  {backup}")
print()

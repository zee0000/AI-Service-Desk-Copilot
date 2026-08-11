from pathlib import Path
import shutil
from datetime import datetime

pdf = Path("src/ai/reports/pdf-report.js")

if not pdf.exists():
    raise SystemExit(f"ERROR: {pdf} not found")

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = pdf.with_name(
    f"pdf-report.js.backup_final_summary_{timestamp}"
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
    // PDF FONT
    // -----------------------------------------------------

    const fontSize = 9;
    const lineHeightFactor = 1.15;

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(fontSize);
    this.doc.setTextColor(...COLORS.navy);

    // -----------------------------------------------------
    // REAL PAGE GEOMETRY
    // -----------------------------------------------------

    const pageWidth =
      this.doc.internal.pageSize.getWidth();

    const margin =
      Number(this.margin) || 18;

    const boxWidth =
      pageWidth - (margin * 2);

    // Text starts 7 units inside the box.
    const textX =
      margin + 7;

    // Leave 7 units on the right.
    const textRightPadding = 7;

    const maxTextWidth =
      boxWidth - 14;

    // -----------------------------------------------------
    // MANUAL WORD WRAPPING
    //
    // We deliberately DO NOT use:
    //   splitTextToSize()
    //   maxWidth
    //
    // Every line is measured with getTextWidth().
    // -----------------------------------------------------

    function wrapTextExactly(value, width) {
      const paragraphs = String(value ?? "").split(/\r?\n/);
      const result = [];

      for (const paragraph of paragraphs) {
        const words = paragraph.trim().split(/\s+/);

        if (!words.length || !words[0]) {
          result.push("");
          continue;
        }

        let line = "";

        for (const word of words) {
          const candidate =
            line ? `${line} ${word}` : word;

          const candidateWidth =
            this.doc.getTextWidth(candidate);

          if (
            candidateWidth <= width ||
            !line
          ) {
            line = candidate;
            continue;
          }

          result.push(line);

          // Handle a single extremely long word.
          if (
            this.doc.getTextWidth(word) > width
          ) {
            let chunk = "";

            for (const char of word) {
              const testChunk =
                chunk + char;

              if (
                this.doc.getTextWidth(testChunk) <= width
              ) {
                chunk = testChunk;
              } else {
                if (chunk) {
                  result.push(chunk);
                }

                chunk = char;
              }
            }

            line = chunk;
          } else {
            line = word;
          }
        }

        if (line) {
          result.push(line);
        }
      }

      return result.length ? result : [""];
    }

    const lines =
      wrapTextExactly.call(
        this,
        summary,
        maxTextWidth
      );

    // -----------------------------------------------------
    // LINE HEIGHT
    // -----------------------------------------------------

    const scaleFactor =
      Number(
        this.doc.internal?.scaleFactor
      ) || 1;

    const lineHeight =
      (fontSize * lineHeightFactor) /
      scaleFactor;

    const topPadding = 7;
    const bottomPadding = 8;

    const textHeight =
      Math.max(
        lineHeight,
        lines.length * lineHeight
      );

    const boxHeight =
      textHeight +
      topPadding +
      bottomPadding;

    // -----------------------------------------------------
    // PAGE BREAK
    // -----------------------------------------------------

    this.checkPage(boxHeight + 12);

    // -----------------------------------------------------
    // SUMMARY BACKGROUND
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
    // SUMMARY TEXT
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

    // IMPORTANT:
    // The lines are already manually wrapped.
    // Therefore there is NO maxWidth here.
    this.doc.text(
      lines,
      textX,
      this.y + topPadding,
      {
        lineHeightFactor,
      }
    );

    // -----------------------------------------------------
    // MOVE BELOW THE ENTIRE BOX
    // -----------------------------------------------------

    this.y +=
      boxHeight + 14;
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
print("==============================================")
print("FINAL EXECUTIVE SUMMARY PDF FIX INSTALLED")
print("==============================================")
print()
print("This version:")
print("  ✓ Measures every line with getTextWidth()")
print("  ✓ Uses the real PDF page width")
print("  ✓ Uses the real report margins")
print("  ✓ Manually wraps long words")
print("  ✓ Calculates box height from actual line count")
print("  ✓ Does NOT use splitTextToSize()")
print("  ✓ Does NOT use maxWidth")
print("  ✓ Moves Incident Overview below the box")
print()
print(f"Updated: {pdf}")
print(f"Backup:  {backup}")
print()

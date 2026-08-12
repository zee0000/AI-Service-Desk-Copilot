from pathlib import Path
import shutil
import subprocess
import sys

TARGET = Path("src/ai/reports/pdf-report.js")

if not TARGET.exists():
    print(f"ERROR: {TARGET} not found.")
    sys.exit(1)

source = TARGET.read_text(encoding="utf-8")

if "  detailTable(rows = []) {" in source:
    print("detailTable() already exists. Nothing to patch.")
else:
    marker = "  subBlock(title, value, color = COLORS.blue) {"

    if marker not in source:
        print("ERROR: Could not find subBlock() insertion point.")
        sys.exit(1)

    backup = TARGET.with_suffix(".js.bak")
    shutil.copy2(TARGET, backup)

    method = r'''  // =======================================
  // DETAIL TABLE
  // =======================================

  detailTable(rows = []) {
    if (!Array.isArray(rows) || !rows.length) {
      return;
    }

    const labelWidth = 42;
    const valueWidth = this.contentWidth - labelWidth;
    const lineHeight = 4.2;

    rows.forEach((row) => {
      if (!Array.isArray(row)) {
        return;
      }

      const label = text(row[0], "");
      const value = text(row[1], "Not available");

      if (!label) {
        return;
      }

      const labelLines = this.doc.splitTextToSize(
        label,
        labelWidth - 8
      );

      const valueLines = this.doc.splitTextToSize(
        value,
        valueWidth - 8
      );

      const rowHeight =
        Math.max(
          labelLines.length,
          valueLines.length
        ) * lineHeight + 7;

      this.checkPage(rowHeight + 3);

      const startY = this.y;

      // Row background
      this.doc.setFillColor(...COLORS.slateLight);

      this.doc.roundedRect(
        this.margin,
        startY,
        this.contentWidth,
        rowHeight,
        2,
        2,
        "F"
      );

      // Vertical divider
      this.doc.setDrawColor(...COLORS.border);

      this.doc.line(
        this.margin + labelWidth,
        startY,
        this.margin + labelWidth,
        startY + rowHeight
      );

      // Label
      this.doc.setFont(
        "helvetica",
        "bold"
      );

      this.doc.setFontSize(7.5);

      this.doc.setTextColor(
        ...COLORS.gray
      );

      this.doc.text(
        labelLines,
        this.margin + 4,
        startY + 5
      );

      // Value
      this.doc.setFont(
        "helvetica",
        "normal"
      );

      this.doc.setFontSize(8);

      this.doc.setTextColor(
        ...COLORS.navy
      );

      this.doc.text(
        valueLines,
        this.margin + labelWidth + 4,
        startY + 5
      );

      this.y =
        startY +
        rowHeight +
        2;
    });

    this.y += 3;
  }

'''

    source = source.replace(
        marker,
        method + marker,
        1
    )

    TARGET.write_text(
        source,
        encoding="utf-8"
    )

    print(f"PATCHED: {TARGET}")
    print(f"BACKUP : {backup}")

# Verify
updated = TARGET.read_text(encoding="utf-8")

if "  detailTable(rows = []) {" not in updated:
    print("ERROR: detailTable() was not added.")
    sys.exit(1)

if "this.detailTable([" not in updated:
    print("ERROR: overview() detailTable call not found.")
    sys.exit(1)

print("Verified: detailTable() exists.")
print("Verified: overview() calls detailTable().")

# Build
print("\nRunning npm run build...\n")

result = subprocess.run(
    ["npm", "run", "build"],
    text=True
)

if result.returncode != 0:
    print("ERROR: npm run build failed.")
    sys.exit(result.returncode)

# Check whitespace
print("\nRunning git diff --check...\n")

result = subprocess.run(
    ["git", "diff", "--check"],
    text=True
)

if result.returncode != 0:
    print("ERROR: git diff --check failed.")
    sys.exit(result.returncode)

print("\n========================================")
print("PDF FIX COMPLETED SUCCESSFULLY")
print("========================================")
print("detailTable() added.")
print("PDF bundle rebuilt.")
print("git diff --check passed.")

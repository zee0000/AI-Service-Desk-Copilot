from pathlib import Path
import re
import shutil
from datetime import datetime

FILE = Path("src/sidepanel/sidepanel.js")

if not FILE.exists():
    raise SystemExit(
        "ERROR: src/sidepanel/sidepanel.js was not found.\n"
        "Run this script from the AI-Service-Desk-Copilot project root."
    )

original = FILE.read_text(encoding="utf-8")

# ============================================================
# BACKUP
# ============================================================

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = FILE.with_name(f"sidepanel.js.backup_{timestamp}")
shutil.copy2(FILE, backup)

print(f"Backup created: {backup}")


# ============================================================
# 1. REMOVE LARGE REPORT PREVIEW FROM REPORT CENTER
# ============================================================

# We only remove renderIncidentReport(report) when it occurs
# inside generateIncidentReport().
#
# The structured report itself is still generated and stored
# in currentIncidentReport.

generate_start = original.find("async function generateIncidentReport()")

if generate_start == -1:
    raise SystemExit(
        "ERROR: Could not find async function generateIncidentReport().\n"
        "No changes were written."
    )

# Find the end of the function using the next major section.
after_generate = original.find(
    "// =========================================\n// CHAT SEND EVENTS",
    generate_start
)

if after_generate == -1:
    # Fallback: use the next function/section.
    after_generate = original.find(
        "// =========================================",
        generate_start + 50
    )

generate_block = (
    original[generate_start:after_generate]
    if after_generate != -1
    else original[generate_start:]
)

if "renderIncidentReport(report)" in generate_block:

    generate_block = generate_block.replace(
        """renderIncidentReport(report);""",
        """// Do NOT render the complete report inside the Report Center.
// The report is generated and kept in memory for export only.

if (loadingStatus) {
  loadingStatus.textContent =
    "AI incident report generated successfully.";
}

showToast(
  "AI incident report is ready. Choose PDF, Word, or Excel."
);"""
    )

    original = (
        original[:generate_start]
        + generate_block
        + original[after_generate:]
        if after_generate != -1
        else original[:generate_start] + generate_block
    )

    print("✓ Removed large Report Center preview.")
else:
    print("✓ Large Report Center preview was already removed.")


# ============================================================
# 2. REMOVE OLD REPORT EXPORT WRAPPER FUNCTIONS
# ============================================================

# These are the old functions that attempted to call generators
# which previously downloaded files themselves.

export_function_pattern = re.compile(
    r"""
    //\s*={5,}\s*
    (?:\r?\n|\s)
    .*?
    (?:INCIDENT REPORT EXPORTS|PDF EXPORT|WORD EXPORT|EXCEL EXPORT)
    .*?
    async\s+function\s+exportCurrentReportPDF\s*\([^)]*\)\s*\{.*?
    \n\}
    .*?
    async\s+function\s+exportCurrentReportDOCX\s*\([^)]*\)\s*\{.*?
    \n\}
    .*?
    async\s+function\s+exportCurrentReportExcel\s*\([^)]*\)\s*\{.*?
    \n\}
    """,
    re.DOTALL | re.VERBOSE | re.IGNORECASE,
)

m = export_function_pattern.search(original)

if m:
    original = original[:m.start()] + original[m.end():]
    print("✓ Removed old export wrapper block.")
else:
    print("✓ No old combined export wrapper block found.")


# ============================================================
# 3. REMOVE INDIVIDUAL OLD EXPORT FUNCTIONS IF THEY REMAIN
# ============================================================

def remove_named_function(text, function_name):
    pattern = re.compile(
        rf"""
        (?:^|\n)
        (?:
            //[^\n]*\n
        )?
        \s*(?:async\s+)?function\s+{re.escape(function_name)}
        \s*\([^)]*\)\s*\{{ 
        """,
        re.VERBOSE,
    )

    match = pattern.search(text)

    if not match:
        return text, False

    start = match.start()

    # Find matching braces.
    brace_start = text.find("{", match.start())
    if brace_start == -1:
        return text, False

    depth = 0
    in_string = None
    escape = False

    i = brace_start

    while i < len(text):
        ch = text[i]

        if in_string:
            if escape:
                escape = False
            elif ch == "\\":
                escape = True
            elif ch == in_string:
                in_string = None
        else:
            if ch in ("'", '"', "`"):
                in_string = ch
            elif ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1

                if depth == 0:
                    end = i + 1

                    # Consume following whitespace/newlines.
                    while end < len(text) and text[end] in " \t\r\n":
                        end += 1

                    return text[:start] + text[end:], True

        i += 1

    return text, False


for fn in [
    "exportCurrentReportPDF",
    "exportCurrentReportDOCX",
    "exportCurrentReportExcel",
]:

    original, removed = remove_named_function(original, fn)

    if removed:
        print(f"✓ Removed old {fn}().")


# ============================================================
# 4. ADD NEW BLOB DOWNLOAD HELPERS
# ============================================================

new_export_functions = r'''
// =========================================================
// AI INCIDENT REPORT DOWNLOAD HELPERS
// =========================================================
// Generators create files/blobs.
// These functions are responsible ONLY for downloading them.
// =========================================================

function downloadReportBlob(blob, fileName) {

  if (!blob) {
    throw new Error("The report generator returned an empty file.");
  }

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = fileName;

  document.body.appendChild(anchor);

  anchor.click();

  anchor.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}


// =========================================================
// PDF
// =========================================================

async function exportCurrentReportPDF() {

  if (!currentIncidentReport) {
    showToast(
      "Please generate the AI incident report first."
    );
    return;
  }

  try {

    showToast(
      "Preparing professional PDF report..."
    );

    const blob =
      await exportIncidentReportPDF(
        currentIncidentReport
      );

    const incidentNumber =
      String(
        currentIncidentReport?.metadata?.incidentNumber ||
        "Incident"
      ).replace(
        /[^a-z0-9_-]/gi,
        "_"
      );

    downloadReportBlob(
      blob,
      `${incidentNumber}-AI-Incident-Investigation-Report.pdf`
    );

    showToast(
      "PDF report downloaded successfully."
    );

  } catch (error) {

    console.error(
      "PDF REPORT EXPORT ERROR:",
      error
    );

    showToast(
      error?.message ||
      "Unable to export PDF report."
    );

    throw error;
  }
}


// =========================================================
// WORD / DOCX
// =========================================================

async function exportCurrentReportDOCX() {

  if (!currentIncidentReport) {
    showToast(
      "Please generate the AI incident report first."
    );
    return;
  }

  try {

    showToast(
      "Preparing professional Word report..."
    );

    const blob =
      await generateIncidentReportDOCX(
        currentIncidentReport
      );

    const incidentNumber =
      String(
        currentIncidentReport?.metadata?.incidentNumber ||
        "Incident"
      ).replace(
        /[^a-z0-9_-]/gi,
        "_"
      );

    downloadReportBlob(
      blob,
      `Incident_Report_${incidentNumber}.docx`
    );

    showToast(
      "Word report downloaded successfully."
    );

  } catch (error) {

    console.error(
      "DOCX REPORT EXPORT ERROR:",
      error
    );

    showToast(
      error?.message ||
      "Unable to export Word report."
    );

    throw error;
  }
}


// =========================================================
// EXCEL / XLSX
// =========================================================

async function exportCurrentReportExcel() {

  if (!currentIncidentReport) {
    showToast(
      "Please generate the AI incident report first."
    );
    return;
  }

  try {

    showToast(
      "Preparing professional Excel report..."
    );

    const blob =
      await downloadExcelReport(
        currentIncidentReport
      );

    const incidentNumber =
      String(
        currentIncidentReport?.metadata?.incidentNumber ||
        "Incident"
      ).replace(
        /[^a-z0-9_-]/gi,
        "_"
      );

    downloadReportBlob(
      blob,
      `AI-Incident-Report-${incidentNumber}.xlsx`
    );

    showToast(
      "Excel report downloaded successfully."
    );

  } catch (error) {

    console.error(
      "EXCEL REPORT EXPORT ERROR:",
      error
    );

    showToast(
      error?.message ||
      "Unable to export Excel report."
    );

    throw error;
  }
}

'''

# Insert before generateIncidentReport().
insert_marker = "async function generateIncidentReport()"

if insert_marker not in original:
    raise SystemExit(
        "ERROR: Could not find generateIncidentReport().\n"
        "No changes were written."
    )

if "function downloadReportBlob(blob, fileName)" not in original:

    original = original.replace(
        insert_marker,
        new_export_functions + "\n" + insert_marker,
        1
    )

    print("✓ Added Blob-based PDF/Word/Excel download functions.")
else:
    print("✓ Blob download functions already exist.")


# ============================================================
# 5. CLEAN OLD REPORT CENTER BUTTON LISTENERS
# ============================================================

# Remove old individual listener statements.
old_listener_pattern = re.compile(
    r"""
    document\.getElementById\(
        ["']btnExportReport(?:PDF|DOCX|Excel)["']
    \)\?
    \.addEventListener\(
        ["']click["'],
        [^;]+
    \);
    """,
    re.VERBOSE,
)

original, listener_count = old_listener_pattern.subn(
    "",
    original
)

if listener_count:
    print(
        f"✓ Removed {listener_count} old Report Center "
        "export listener(s)."
    )


# ============================================================
# 6. ADD CLEAN REPORT CENTER BUTTON LISTENERS
# ============================================================

report_listeners = r'''
// =========================================================
// REPORT CENTER EXPORT BUTTONS
// =========================================================
// Generate AI Report does NOT display the complete report.
// These buttons directly create and download the selected file.
// =========================================================

document
  .getElementById("btnExportReportPDF")
  ?.addEventListener(
    "click",
    exportCurrentReportPDF
  );

document
  .getElementById("btnExportReportDOCX")
  ?.addEventListener(
    "click",
    exportCurrentReportDOCX
  );

document
  .getElementById("btnExportReportExcel")
  ?.addEventListener(
    "click",
    exportCurrentReportExcel
  );

'''

# Add only if these listeners aren't already together.
if "REPORT CENTER EXPORT BUTTONS" not in original:

    # Put listeners immediately after the new functions.
    marker = "async function generateIncidentReport()"

    original = original.replace(
        marker,
        report_listeners + marker,
        1
    )

    print("✓ Added clean Report Center export listeners.")
else:
    print("✓ Report Center export listeners already exist.")


# ============================================================
# 7. REMOVE RENDER REPORT FROM REPORT CENTER IF ANY DUPLICATE
# ============================================================

# Only target occurrences close to generateIncidentReport.
# Do not globally delete renderIncidentReport because other
# parts of the application may legitimately use it.

generate_start = original.find(
    "async function generateIncidentReport()"
)

if generate_start != -1:

    next_section = original.find(
        "// =========================================================",
        generate_start + 40
    )

    block_end = (
        next_section
        if next_section != -1
        else len(original)
    )

    block = original[generate_start:block_end]

    block = re.sub(
        r"""
        \n\s*if\s*\(loadingStatus\)\s*\{
        .*?
        \}
        \s*
        renderIncidentReport\s*\(\s*report\s*\)\s*;
        """,
        """
        \\nif (loadingStatus) {
          loadingStatus.textContent =
            "AI incident report generated successfully.";
        }

        showToast(
          "AI incident report is ready. Choose PDF, Word, or Excel."
        );
        """,
        block,
        flags=re.DOTALL | re.VERBOSE,
    )

    original = (
        original[:generate_start]
        + block
        + original[block_end:]
    )


# ============================================================
# 8. SAFETY CHECKS
# ============================================================

checks = {
    "generateIncidentReportAI": "generateIncidentReportAI",
    "currentIncidentReport": "currentIncidentReport",
    "downloadReportBlob": "function downloadReportBlob(blob, fileName)",
    "exportCurrentReportPDF": "function exportCurrentReportPDF()",
    "exportCurrentReportDOCX": "function exportCurrentReportDOCX()",
    "exportCurrentReportExcel": "function exportCurrentReportExcel()",
    "btnExportReportPDF": "btnExportReportPDF",
    "btnExportReportDOCX": "btnExportReportDOCX",
    "btnExportReportExcel": "btnExportReportExcel",
}

missing = [
    name
    for name, marker in checks.items()
    if marker not in original
]

if missing:
    print("\nERROR: Safety check failed.")
    print("Missing:")
    for item in missing:
        print(f"  - {item}")

    print("\nYour original file was NOT overwritten.")
    print(f"Backup remains at: {backup}")
    raise SystemExit(1)


# ============================================================
# 9. WRITE FILE
# ============================================================

FILE.write_text(
    original,
    encoding="utf-8",
    newline=""
)

print("\n==============================================")
print("PATCH COMPLETE")
print("==============================================")
print(f"Updated: {FILE}")
print(f"Backup:  {backup}")
print()
print("Next commands:")
print("  git diff --check")
print("  npm run build")
print()
print("Then reload the Chrome extension.")

from pathlib import Path
from datetime import datetime
import shutil
import subprocess
import re

FILE = Path("src/sidepanel/sidepanel.js")

if not FILE.exists():
    raise SystemExit(f"ERROR: {FILE} not found")

text = FILE.read_text(encoding="utf-8")

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = FILE.with_name(
    f"{FILE.name}.backup_reference_display_{timestamp}"
)

shutil.copy2(FILE, backup)

print("=" * 80)
print("SERVICE NOW REFERENCE DISPLAY VALUE FIX")
print("=" * 80)
print(f"File   : {FILE}")
print(f"Backup : {backup}")

# ------------------------------------------------------------------
# Find the existing getFieldValue() implementation inside
# buildQAIncidentContext().
# ------------------------------------------------------------------

marker = "function buildQAIncidentContext()"

start = text.find(marker)

if start == -1:
    raise SystemExit(
        "ERROR: buildQAIncidentContext() was not found."
    )

function_end = text.find(
    "\nfunction ",
    start + len(marker)
)

if function_end == -1:
    function_end = len(text)

section = text[start:function_end]

old = '''  function getFieldValue(...possibleNames) {
    const wanted = possibleNames.map(normalizeKey);

    for (const field of rawFields) {
      if (!field || typeof field !== "object") {
        continue;
      }

      const candidates = [
        field.name,
        field.label,
        field.fieldName,
        field.field_name,
        field.originalName,
        field.original_name,
        field.id,
      ]
        .filter(Boolean)
        .map(normalizeKey);

      if (!candidates.some((candidate) => wanted.includes(candidate))) {
        continue;
      }

      const result = normalizeText(
        field.value ??
        field.displayValue ??
        field.display_value ??
        field.text ??
        field.display ??
        field.content ??
        ""
      );

      if (result) {
        return result;
      }
    }

    for (const name of possibleNames) {
      const result = normalizeText(incidentData?.[name]);

      if (result) {
        return result;
      }
    }

    return "";
  }
'''

new = '''  function getFieldValue(...possibleNames) {
    const wanted = possibleNames.map(normalizeKey);

    const matchingFields = [];

    for (const field of rawFields) {
      if (!field || typeof field !== "object") {
        continue;
      }

      const candidates = [
        field.name,
        field.label,
        field.fieldName,
        field.field_name,
        field.originalName,
        field.original_name,
        field.id,
      ]
        .filter(Boolean)
        .map(normalizeKey);

      if (!candidates.some((candidate) => wanted.includes(candidate))) {
        continue;
      }

      matchingFields.push(field);
    }

    /*
     * ============================================================
     * SERVICE NOW REFERENCE FIELD HANDLING
     * ============================================================
     *
     * ServiceNow reference fields can expose:
     *
     *   value         = sys_id
     *   displayValue  = human-readable value
     *
     * Example:
     *
     *   cmdb_ci         = 60afae96dba57b046e4e73c58c961968
     *   configurationItem = NotaryCam
     *
     * Never allow a 32-character ServiceNow sys_id to win over
     * an available display/reference value.
     */

    function isServiceNowSysId(value) {
      return /^[0-9a-f]{32}$/i.test(
        String(value || "").trim()
      );
    }

    function getDisplayValue(field) {
      if (!field || typeof field !== "object") {
        return "";
      }

      const displayCandidates = [
        field.displayValue,
        field.display_value,
        field.display,
        field.text,
        field.labelValue,
        field.referenceDisplayValue,
        field.reference_display_value,
      ];

      for (const candidate of displayCandidates) {
        const value = normalizeText(candidate);

        if (value && !isServiceNowSysId(value)) {
          return value;
        }
      }

      return "";
    }

    /*
     * PASS 1
     *
     * Prefer explicit display/reference values.
     */
    for (const field of matchingFields) {
      const displayValue = getDisplayValue(field);

      if (displayValue) {
        console.log(
          "QA REFERENCE DISPLAY VALUE:",
          {
            requested: possibleNames,
            fieldName:
              field.name ||
              field.fieldName ||
              field.originalName ||
              field.id ||
              "",
            rawValue:
              field.value ||
              "",
            displayValue,
          }
        );

        return displayValue;
      }
    }

    /*
     * PASS 2
     *
     * Prefer fields whose name itself represents the normalized
     * ServiceNow display field, for example:
     *
     *   configurationItem = NotaryCam
     *
     * over:
     *
     *   cmdb_ci = sys_id
     */
    for (const field of matchingFields) {
      const fieldName = normalizeKey(
        field.name ||
        field.fieldName ||
        field.originalName ||
        field.id ||
        ""
      );

      const rawValue = normalizeText(
        field.value ??
        field.text ??
        field.content ??
        ""
      );

      if (
        rawValue &&
        !isServiceNowSysId(rawValue) &&
        (
          fieldName === "configuration item" ||
          fieldName === "configurationitem" ||
          fieldName === "caller" ||
          fieldName === "assignment group" ||
          fieldName === "assignmentgroup" ||
          fieldName === "assigned to" ||
          fieldName === "assignedto" ||
          fieldName === "opened by" ||
          fieldName === "openedby"
        )
      ) {
        return rawValue;
      }
    }

    /*
     * PASS 3
     *
     * Normal scalar field values.
     */
    for (const field of matchingFields) {
      const result = normalizeText(
        field.value ??
        field.text ??
        field.content ??
        field.defaultValue ??
        ""
      );

      if (result && !isServiceNowSysId(result)) {
        return result;
      }
    }

    /*
     * PASS 4
     *
     * Existing incident object remains the final fallback.
     */
    for (const name of possibleNames) {
      const result = normalizeText(
        incidentData?.[name]
      );

      if (result && !isServiceNowSysId(result)) {
        return result;
      }
    }

    /*
     * PASS 5
     *
     * If absolutely nothing else exists, return the sys_id.
     * This preserves data rather than silently dropping it.
     */
    for (const field of matchingFields) {
      const result = normalizeText(
        field.value ??
        field.text ??
        field.content ??
        ""
      );

      if (result) {
        return result;
      }
    }

    return "";
  }
'''

if old not in section:
    print()
    print("ERROR: Expected getFieldValue() block was not found.")
    print()
    print("The file may have changed from the version this fix targets.")
    print("NO SOURCE CODE WAS MODIFIED.")
    print(f"Backup created at: {backup}")
    raise SystemExit(1)

section = section.replace(old, new, 1)

text = text[:start] + section + text[function_end:]

FILE.write_text(text, encoding="utf-8")

print()
print("FIX APPLIED")
print("----------")
print("Updated buildQAIncidentContext().getFieldValue().")
print()
print("The new priority is:")
print("  1. ServiceNow displayValue/display_value")
print("  2. Explicit human-readable reference field")
print("  3. Normal scalar value")
print("  4. incidentData fallback")
print("  5. sys_id only as final fallback")
print()

# ------------------------------------------------------------------
# Static validation
# ------------------------------------------------------------------

updated = FILE.read_text(encoding="utf-8")

checks = [
    (
        "displayValue support",
        "field.displayValue" in updated
    ),
    (
        "display_value support",
        "field.display_value" in updated
    ),
    (
        "sys_id detection",
        "isServiceNowSysId" in updated
    ),
    (
        "reference display diagnostic",
        "QA REFERENCE DISPLAY VALUE:" in updated
    ),
    (
        "buildQAIncidentContext",
        "function buildQAIncidentContext()" in updated
    ),
]

print("=" * 80)
print("STATIC VALIDATION")
print("=" * 80)

failed = False

for name, passed in checks:
    print(
        f"{'PASS' if passed else 'FAIL'}: {name}"
    )
    if not passed:
        failed = True

if failed:
    print()
    print("VALIDATION FAILED.")
    print("Restoring backup...")

    shutil.copy2(backup, FILE)

    raise SystemExit(1)

# ------------------------------------------------------------------
# JavaScript syntax validation using Node.
# ------------------------------------------------------------------

print()
print("=" * 80)
print("JAVASCRIPT SYNTAX CHECK")
print("=" * 80)

result = subprocess.run(
    [
        "node",
        "--check",
        str(FILE),
    ],
    capture_output=True,
    text=True,
)

if result.returncode != 0:
    print("FAIL: JavaScript syntax error")
    print(result.stderr)

    print()
    print("Restoring backup...")

    shutil.copy2(backup, FILE)

    raise SystemExit(1)

print("PASS: src/sidepanel/sidepanel.js")

print()
print("=" * 80)
print("FIX COMPLETED SUCCESSFULLY")
print("=" * 80)

print()
print("Backup:")
print(backup)

print()
print("NEXT COMMANDS:")
print("npm run build")
print("git diff --check")

print()
print("Then reload the extension.")

print()
print("IMPORTANT DIAGNOSTIC:")
print("Look for:")
print("QA REFERENCE DISPLAY VALUE:")

print()
print("For Configuration Item we expect:")
print("rawValue: 60afae96dba57b046e4e73c58c961968")
print("displayValue: NotaryCam")

print()
print("The QA result should remain:")
print("Q7 = YES")

print()
print("This fix does NOT change:")
print("- Q7 scoring")
print("- Q13")
print("- AI prompts")
print("- NotaryCam business rules")
print("- ServiceNow data")
print("=" * 80)

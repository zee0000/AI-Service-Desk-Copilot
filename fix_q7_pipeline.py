from pathlib import Path
from datetime import datetime
import shutil
import re

FILE = Path("src/content/content.js")

if not FILE.exists():
    raise SystemExit(f"ERROR: {FILE} not found")

text = FILE.read_text(encoding="utf-8")

print("=" * 80)
print("Q7 SERVICE NOW LIVE FIELD PIPELINE FIX")
print("=" * 80)

# ---------------------------------------------------------
# 1. Verify recovery function exists
# ---------------------------------------------------------

recovery_pattern = re.compile(
    r"function\s+recoverKnownServiceNowIncidentFields\s*\("
)

if not recovery_pattern.search(text):
    raise SystemExit(
        "ERROR: recoverKnownServiceNowIncidentFields() "
        "does not exist in content.js"
    )

print("PASS: recovery function exists")


# ---------------------------------------------------------
# 2. Locate ANALYZE_PAGE
# ---------------------------------------------------------

analyze_marker = 'case "ANALYZE_PAGE":'

analyze_pos = text.find(analyze_marker)

if analyze_pos == -1:
    raise SystemExit(
        'ERROR: case "ANALYZE_PAGE" not found'
    )

print(
    "PASS: ANALYZE_PAGE found at line",
    text.count("\n", 0, analyze_pos) + 1
)


# ---------------------------------------------------------
# 3. Locate the existing normalization sequence
# ---------------------------------------------------------

old = """      const genericFields = extractFormFields();
      let normalizedFields = normalizeServiceNowFields(genericFields);

      normalizedFields = enrichFieldsFromDescription(normalizedFields);
"""

if old not in text:
    raise SystemExit(
        "ERROR: Expected ANALYZE_PAGE field extraction block "
        "was not found exactly.\n"
        "No changes made."
    )

print(
    "PASS: existing field extraction block found"
)


# ---------------------------------------------------------
# 4. Create backup
# ---------------------------------------------------------

timestamp = datetime.now().strftime(
    "%Y%m%d_%H%M%S"
)

backup = FILE.with_name(
    f"{FILE.name}.backup_q7_pipeline_{timestamp}"
)

shutil.copy2(FILE, backup)

print(
    "Backup created:",
    backup
)


# ---------------------------------------------------------
# 5. Replace extraction sequence
# ---------------------------------------------------------

new = """      const genericFields = extractFormFields();

      let normalizedFields =
        normalizeServiceNowFields(genericFields);

      normalizedFields =
        enrichFieldsFromDescription(
          normalizedFields
        );

      /*
       * IMPORTANT:
       *
       * Closed ServiceNow incidents may expose their values
       * through DOM elements that are read-only / disabled.
       *
       * extractFormFields() alone can therefore return an
       * incomplete field set.
       *
       * recoverKnownServiceNowIncidentFields() contains the
       * explicit ServiceNow DOM recovery logic for fields such
       * as:
       *
       * - number
       * - caller
       * - short description
       * - configuration item
       * - assignment group
       * - close notes
       * - state
       *
       * The recovery MUST happen before parsedRecord/context
       * are constructed so QA receives the recovered evidence.
       */

      normalizedFields =
        recoverKnownServiceNowIncidentFields(
          normalizedFields
        );

      normalizedFields =
        enrichFieldsFromDescription(
          normalizedFields
        );

      console.log(
        "========== FINAL SERVICE NOW FIELDS =========="
      );

      console.table(
        normalizedFields
      );

      console.log(
        "SERVICE NOW FIELD COUNT:",
        normalizedFields.length
      );

      console.log(
        "SERVICE NOW CONFIGURATION ITEM:",
        normalizedFields.find(
          (field) =>
            String(field?.name || "")
              .toLowerCase()
              .replace(/[\\s_-]+/g, "") ===
            "configurationitem"
        )?.value || ""
      );

      console.log(
        "SERVICE NOW CLOSE NOTES:",
        normalizedFields.find(
          (field) =>
            String(field?.name || "")
              .toLowerCase()
              .replace(/[\\s_-]+/g, "") ===
            "closenotes"
        )?.value || ""
      );
"""

text = text.replace(
    old,
    new,
    1
)


# ---------------------------------------------------------
# 6. Validate that the call now exists inside ANALYZE_PAGE
# ---------------------------------------------------------

new_pos = text.find(analyze_marker)

analyze_end = text.find(
    'case "',
    new_pos + len(analyze_marker)
)

if analyze_end == -1:
    analyze_end = len(text)

analyze_block = text[
    new_pos:analyze_end
]

call_count = analyze_block.count(
    "recoverKnownServiceNowIncidentFields("
)

if call_count != 1:
    raise SystemExit(
        "ERROR: Recovery call was not inserted correctly.\n"
        f"Found {call_count} calls inside ANALYZE_PAGE.\n"
        "Restoring backup."
    )

print(
    "PASS: recovery function is now called by ANALYZE_PAGE"
)


# ---------------------------------------------------------
# 7. Verify ordering
# ---------------------------------------------------------

extract_pos = analyze_block.find(
    "extractFormFields()"
)

recovery_pos = analyze_block.find(
    "recoverKnownServiceNowIncidentFields("
)

parsed_pos = analyze_block.find(
    "const parsedRecord ="
)

if not (
    extract_pos != -1 and
    recovery_pos != -1 and
    parsed_pos != -1 and
    extract_pos < recovery_pos < parsed_pos
):
    print(
        "ERROR: Incorrect execution order."
    )

    shutil.copy2(
        backup,
        FILE
    )

    raise SystemExit(
        "Restored backup. No unsafe change retained."
    )

print(
    "PASS: extraction -> recovery -> parsedRecord order confirmed"
)


# ---------------------------------------------------------
# 8. Write file
# ---------------------------------------------------------

FILE.write_text(
    text,
    encoding="utf-8"
)

print(
    "PASS: content.js updated"
)


# ---------------------------------------------------------
# 9. Final static checks
# ---------------------------------------------------------

final_text = FILE.read_text(
    encoding="utf-8"
)

checks = {
    "recovery function exists":
        "function recoverKnownServiceNowIncidentFields" in final_text,

    "ANALYZE_PAGE calls recovery":
        'recoverKnownServiceNowIncidentFields(\n          normalizedFields' in final_text
        or
        'recoverKnownServiceNowIncidentFields(\n        normalizedFields' in final_text,

    "FINAL SERVICE NOW FIELDS diagnostic":
        "FINAL SERVICE NOW FIELDS" in final_text,

    "configuration item diagnostic":
        "SERVICE NOW CONFIGURATION ITEM:" in final_text,

    "close notes diagnostic":
        "SERVICE NOW CLOSE NOTES:" in final_text,
}

print()
print("=" * 80)
print("VALIDATION")
print("=" * 80)

failed = False

for name, result in checks.items():
    print(
        f"{'PASS' if result else 'FAIL'}: {name}"
    )

    if not result:
        failed = True

if failed:
    print()
    print(
        "WARNING: One or more static checks failed."
    )
else:
    print()
    print(
        "ALL STATIC CHECKS PASSED"
    )

print()
print("=" * 80)
print("Q7 PIPELINE FIX COMPLETED")
print("=" * 80)
print("Updated:", FILE)
print("Backup :", backup)
print()
print("NEXT:")
print("1. npm run build")
print("2. git diff --check")
print("3. Reload the extension")
print("4. Re-open the CLOSED NotaryCam incident")
print("5. Run Analyze again")
print()
print("Expected new console evidence:")
print("  FINAL SERVICE NOW FIELDS")
print("  SERVICE NOW CONFIGURATION ITEM: NotaryCam")
print("  SERVICE NOW CLOSE NOTES: <actual close notes>")
print()
print("DO NOT modify Q7 or Q13 yet.")
print("=" * 80)

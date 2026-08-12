from pathlib import Path
from datetime import datetime
import shutil

path = Path("src/ai/qa/qa-engine.js")

if not path.exists():
    raise SystemExit(f"ERROR: {path} not found.")

text = path.read_text()

# ---------------------------------------------------------
# Safety check
# ---------------------------------------------------------

if "function qaExtractShortDescription(" in text:
    print("qaExtractShortDescription() already exists.")
    print("No changes made.")
    raise SystemExit(0)

# ---------------------------------------------------------
# Backup
# ---------------------------------------------------------

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = path.with_name(
    f"{path.name}.backup_missing_short_description_{timestamp}"
)

shutil.copy2(path, backup)

# ---------------------------------------------------------
# Function to insert
# ---------------------------------------------------------

new_function = r'''
// =========================================================
// SHORT DESCRIPTION EXTRACTION
// =========================================================
//
// ServiceNow incident data can expose the short description
// in different locations:
//
//   incident.shortDescription
//   incident.short_description
//   incident.fields[]
//   incident.fieldValues[]
//   incident.data
//   metadata
//
// QA must not assume that only one location is valid.
//
// =========================================================

function qaExtractShortDescription(
  incident = {},
  context = {}
) {
  const candidates = [];

  function addCandidate(value) {
    if (
      value !== undefined &&
      value !== null &&
      String(value).trim()
    ) {
      candidates.push(String(value).trim());
    }
  }

  function inspectObject(source) {
    if (
      !source ||
      typeof source !== "object"
    ) {
      return;
    }

    // Direct ServiceNow-style properties.
    addCandidate(source.shortDescription);
    addCandidate(source.short_description);
    addCandidate(source.shortdescription);
    addCandidate(source.shortDesc);
    addCandidate(source.short_desc);

    // Some collectors use "description" for the incident
    // short description. Do NOT use it before checking
    // explicit short-description fields.
    addCandidate(source.incidentShortDescription);

    // Inspect common field collections.
    const collections = [
      source.fields,
      source.fieldValues,
      source.formFields,
      source.incidentFields,
      source.data,
    ];

    for (const collection of collections) {
      if (Array.isArray(collection)) {
        for (const field of collection) {
          if (
            !field ||
            typeof field !== "object"
          ) {
            continue;
          }

          const name = String(
            field.name ||
            field.id ||
            field.key ||
            field.fieldName ||
            ""
          )
            .trim()
            .toLowerCase()
            .replace(/[\s_-]+/g, "");

          if (
            [
              "shortdescription",
              "shortdesc",
              "incidentshortdescription",
            ].includes(name)
          ) {
            addCandidate(
              field.value ??
              field.displayValue ??
              field.text ??
              field.display_value
            );
          }
        }
      } else if (
        collection &&
        typeof collection === "object"
      ) {
        for (const [key, value] of Object.entries(collection)) {
          const normalizedKey =
            String(key)
              .trim()
              .toLowerCase()
              .replace(/[\s_-]+/g, "");

          if (
            [
              "shortdescription",
              "shortdesc",
              "incidentshortdescription",
            ].includes(normalizedKey)
          ) {
            if (
              value &&
              typeof value === "object"
            ) {
              addCandidate(
                value.value ??
                value.displayValue ??
                value.text ??
                value.display_value
              );
            } else {
              addCandidate(value);
            }
          }
        }
      }
    }
  }

  // Inspect the main incident first.
  inspectObject(incident);

  // Then inspect the surrounding QA context.
  inspectObject(context);

  // Then inspect nested incident/context objects.
  inspectObject(context?.incident);
  inspectObject(context?.metadata);

  // Return the first explicit short description found.
  return candidates.length
    ? candidates[0]
    : "";
}

'''

# ---------------------------------------------------------
# Insert before Q13 extraction helpers
# ---------------------------------------------------------

anchor = "function q13Flatten(value) {"

if anchor not in text:
    print("ERROR: q13Flatten() anchor not found.")
    print("No changes were made.")

    try:
        backup.unlink()
    except Exception:
        pass

    raise SystemExit(1)

text = text.replace(
    anchor,
    new_function + anchor,
    1
)

path.write_text(text)

print("==============================================")
print("Step 5.2 completed successfully.")
print("==============================================")
print(f"Updated : {path}")
print(f"Backup  : {backup}")
print()
print("Added:")
print("  - qaExtractShortDescription()")
print("  - ServiceNow shortDescription support")
print("  - short_description support")
print("  - fields[] support")
print("  - fieldValues[] support")
print("  - nested incident/context support")
print()
print("No QA scoring rules were changed.")
print("All modifications were performed by Python.")

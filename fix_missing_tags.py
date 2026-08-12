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

if "function qaExtractTags(" in text:
    print("qaExtractTags() already exists.")
    print("No changes made.")
    raise SystemExit(0)

# ---------------------------------------------------------
# Backup
# ---------------------------------------------------------

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

backup = path.with_name(
    f"{path.name}.backup_missing_tags_{timestamp}"
)

shutil.copy2(path, backup)

# ---------------------------------------------------------
# Function
# ---------------------------------------------------------

new_function = r'''
// =========================================================
// TAG EXTRACTION
// =========================================================
//
// ServiceNow tag information can appear in several places:
//
//   incident.tags
//   incident.tag
//   incident.labels
//   incident.fields[]
//   incident.fieldValues[]
//   context
//
// This function extracts the raw tag evidence without making
// any QA decision.
//
// IMPORTANT:
// Scenario-specific mandatory-tag decisions remain in Q13.
// This function only discovers what tags actually exist.
// =========================================================

function qaExtractTags(
  incident = {},
  context = {}
) {
  const values = [];

  function add(value) {
    if (
      value === undefined ||
      value === null
    ) {
      return;
    }

    if (
      Array.isArray(value)
    ) {
      for (const item of value) {
        add(item);
      }
      return;
    }

    if (
      typeof value === "object"
    ) {
      // Common tag object structures.
      add(value.name);
      add(value.label);
      add(value.tag);
      add(value.value);
      add(value.displayValue);
      add(value.display_value);
      return;
    }

    const text =
      String(value).trim();

    if (text) {
      values.push(text);
    }
  }

  function inspect(source) {
    if (
      !source ||
      typeof source !== "object"
    ) {
      return;
    }

    // Direct properties.
    add(source.tags);
    add(source.tag);
    add(source.labels);
    add(source.tagAttached);

    // Common ServiceNow field collections.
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

          const name =
            String(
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
              "tag",
              "tags",
              "labels",
              "tagattached",
              "incidenttag",
              "incidenttags",
            ].includes(name)
          ) {
            add(
              field.value ??
              field.displayValue ??
              field.display_value ??
              field.text ??
              field
            );
          }
        }
      } else if (
        collection &&
        typeof collection === "object"
      ) {
        for (
          const [key, value]
          of Object.entries(collection)
        ) {
          const normalizedKey =
            String(key)
              .trim()
              .toLowerCase()
              .replace(/[\s_-]+/g, "");

          if (
            [
              "tag",
              "tags",
              "labels",
              "tagattached",
              "incidenttag",
              "incidenttags",
            ].includes(normalizedKey)
          ) {
            add(value);
          }
        }
      }
    }
  }

  // Main incident evidence.
  inspect(incident);

  // Surrounding QA context.
  inspect(context);

  // Nested structures.
  inspect(context?.incident);
  inspect(context?.metadata);

  // Remove duplicates while preserving order.
  return [
    ...new Set(
      values
        .map((value) =>
          String(value).trim()
        )
        .filter(Boolean)
    ),
  ];
}

'''

# ---------------------------------------------------------
# Insert before q13TagsText
# ---------------------------------------------------------

anchor = "function q13TagsText("

if anchor not in text:
    print("ERROR: q13TagsText() anchor not found.")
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
print("Step 5.3 completed successfully.")
print("==============================================")
print(f"Updated : {path}")
print(f"Backup  : {backup}")
print()
print("Added:")
print("  - qaExtractTags()")
print("  - direct tags/tag/labels support")
print("  - fields[] support")
print("  - fieldValues[] support")
print("  - nested incident/context support")
print("  - duplicate tag removal")
print()
print("IMPORTANT:")
print("  - No Q13 scoring rules were changed.")
print("  - No Q12 rules were changed.")
print("  - Tag discovery only.")
print("  - All modifications were performed by Python.")
print("==============================================")

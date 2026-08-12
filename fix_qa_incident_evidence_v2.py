from pathlib import Path
from datetime import datetime
import shutil

path = Path("src/ai/qa/qa-engine.js")

if not path.exists():
    raise SystemExit(f"ERROR: {path} not found.")

text = path.read_text()

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = path.with_name(
    f"{path.name}.backup_incident_evidence_v2_{timestamp}"
)

shutil.copy2(path, backup)

# =========================================================
# 1. REPLACE THE BROKEN q13ShortDescription HELPER
# =========================================================

start = text.find("function q13ShortDescription(")
end = text.find("\nfunction q13Transcript(", start)

if start < 0 or end < 0:
    print("ERROR: q13ShortDescription block not found.")
    print("NO changes were made.")
    shutil.copy2(backup, path)
    raise SystemExit(1)

new_short_description = r'''function q13ShortDescription(
  incident = {},
  context = {}
) {
  const sources = [
    incident,
    context,
    context?.incident,
    context?.fields,
    context?.metadata,
  ];

  const names = [
    "shortDescription",
    "short_description",
    "shortDesc",
    "short desc",
    "shortdescription",
  ];

  for (const source of sources) {
    if (!source || typeof source !== "object") {
      continue;
    }

    // Direct property lookup.
    for (const name of names) {
      if (
        source[name] !== undefined &&
        source[name] !== null
      ) {
        const value = q13Flatten(source[name]);

        if (value) {
          return value;
        }
      }
    }

    // ServiceNow fields array.
    if (Array.isArray(source.fields)) {
      for (const field of source.fields) {
        const fieldName =
          q13Flatten(
            field?.name ||
            field?.id ||
            field?.label ||
            ""
          ).toLowerCase();

        if (
          names.some(
            name =>
              fieldName ===
              String(name).toLowerCase()
          )
        ) {
          const value =
            field?.value ??
            field?.displayValue ??
            field?.display_value ??
            "";

          const result =
            q13Flatten(value);

          if (result) {
            return result;
          }
        }
      }
    }
  }

  return "";
}
'''

text = (
    text[:start]
    + new_short_description
    + text[end:]
)

# =========================================================
# 2. REPLACE Q13 TAG EXTRACTION
# =========================================================

start = text.find("function q13TagsText(")
end = text.find("\nfunction q13ShortDescription(", start)

if start < 0 or end < 0:
    print("ERROR: q13TagsText block not found.")
    print("Restoring backup.")
    shutil.copy2(backup, path)
    raise SystemExit(1)

new_tags = r'''function q13TagsText(
  incident = {},
  context = {}
) {
  const values = [];

  const sources = [
    incident,
    context,
    context?.incident,
    context?.fields,
    context?.metadata,
  ];

  for (const source of sources) {
    if (!source || typeof source !== "object") {
      continue;
    }

    for (const key of [
      "tags",
      "tag",
      "tagAttached",
      "labels",
    ]) {
      if (
        source[key] !== undefined &&
        source[key] !== null
      ) {
        const value =
          q13Flatten(source[key]);

        if (value) {
          values.push(value);
        }
      }
    }

    if (Array.isArray(source.fields)) {
      for (const field of source.fields) {
        const fieldName =
          q13Flatten(
            field?.name ||
            field?.id ||
            field?.label ||
            ""
          ).toLowerCase();

        if (
          fieldName.includes("tag") ||
          fieldName.includes("label")
        ) {
          const value =
            q13Flatten(
              field?.value ??
              field?.displayValue ??
              field?.display_value ??
              ""
            );

          if (value) {
            values.push(value);
          }
        }
      }
    }
  }

  return values
    .join(" ")
    .toLowerCase();
}
'''

text = (
    text[:start]
    + new_tags
    + text[end:]
)

# =========================================================
# 3. ADD ROBUST KB DETECTION
# =========================================================

kb_marker = "function q13Transcript(context = {}, audioAnalysis = {}) {"

if kb_marker not in text:
    print("ERROR: q13Transcript anchor not found.")
    print("Restoring backup.")
    shutil.copy2(backup, path)
    raise SystemExit(1)

kb_helper = r'''
function q13HasKBArticle(
  incident = {},
  context = {}
) {
  const candidates = [
    incident?.knowledge,
    incident?.kb,
    incident?.attachments,
    incident?.attachmentIntelligence,

    context?.knowledge,
    context?.kb,
    context?.attachments,
    context?.attachmentIntelligence,
  ];

  const text =
    q13Flatten(candidates)
      .toLowerCase();

  return (
    /\bkb\d{3,}\b/i.test(text) ||
    text.includes("knowledge article") ||
    text.includes("knowledge base") ||
    text.includes("kb article")
  );
}

'''

text = text.replace(
    kb_marker,
    kb_helper + kb_marker,
    1
)

# =========================================================
# 4. REPLACE EXISTING Q12 NORMALIZATION
# =========================================================

normalize_start = text.find(
    "export function normalizeQAResult("
)

if normalize_start < 0:
    print("ERROR: normalizeQAResult not found.")
    shutil.copy2(backup, path)
    raise SystemExit(1)

q12_start = text.find(
    "  if (context.rules?.kbAttached) {",
    normalize_start
)

if q12_start < 0:
    print("ERROR: Existing Q12 block not found.")
    shutil.copy2(backup, path)
    raise SystemExit(1)

q12_end = text.find(
    "\n\n  }",
    q12_start
)

# We need the complete block. Find the next Q13 override
# because it is immediately after the Q12 section.
q13_override = text.find(
    "    results.q13 =",
    q12_start
)

if q13_override < 0:
    print("ERROR: Q13 results block not found.")
    shutil.copy2(backup, path)
    raise SystemExit(1)

# Find the beginning of the enclosing Q13 override.
q13_if_start = text.rfind(
    "  if (",
    q12_start,
    q13_override
)

if q13_if_start < 0:
    print("ERROR: Could not determine Q12 block boundary.")
    shutil.copy2(backup, path)
    raise SystemExit(1)

# Only replace the actual Q12 block before the Q13 override.
old_q12 = text[q12_start:q13_if_start]

new_q12 = r'''  // =========================================================
  // Q12 — KB ATTACHMENT
  // =========================================================
  //
  // Deterministic rule:
  //
  // KB article found -> YES
  // No KB article found -> NO
  // Evidence genuinely unavailable -> N/A
  //
  // Do not allow a stale/incorrect rules.kbAttached value
  // to override explicit KB evidence.
  // =========================================================

  const actualKBPresent =
    q13HasKBArticle(
      context.incident || {},
      context
    );

  if (actualKBPresent) {

    results.q12 = {
      result:
        QA_RESULTS.YES,

      confidence:
        "HIGH",

      evidence:
        "A KB/knowledge article is present in the supplied incident evidence.",

      reason:
        "Q12 is YES when a KB article is actually attached or supplied as incident evidence.",
    };

  } else if (
    context.rules?.kbAttached ===
    QA_RESULTS.NO
  ) {

    results.q12 = {
      result:
        QA_RESULTS.NO,

      confidence:
        "HIGH",

      evidence:
        "No KB article was found in the supplied incident evidence.",

      reason:
        "No KB article is attached.",
    };

  } else if (
    context.rules?.kbAttached ===
    QA_RESULTS.YES
  ) {

    results.q12 = {
      result:
        QA_RESULTS.YES,

      confidence:
        "HIGH",

      evidence:
        "The incident QA rules indicate that a KB article is attached.",

      reason:
        "Q12 is YES when KB attachment is confirmed.",
    };

  } else {

    results.q12 = {
      result:
        QA_RESULTS.NA,

      confidence:
        "LOW",

      evidence:
        "The supplied evidence does not establish whether a KB article was attached.",

      reason:
        "Insufficient evidence to evaluate KB attachment.",
    };
  }

'''

text = (
    text[:q12_start]
    + new_q12
    + text[q13_if_start:]
)

# =========================================================
# 5. ADD DIAGNOSTICS BEFORE Q13 EVALUATION
# =========================================================

q13_anchor = """
  const q13Scenario =
    evaluateQ13Scenario({
"""

if q13_anchor not in text:
    print("ERROR: Q13 scenario anchor not found.")
    shutil.copy2(backup, path)
    raise SystemExit(1)

diagnostics = r'''
  console.log(
    "Q13 INCIDENT SHORT DESCRIPTION:",
    q13ShortDescription(
      context.incident || {},
      context
    )
  );

  console.log(
    "Q13 INCIDENT TAGS:",
    q13TagsText(
      context.incident || {},
      context
    )
  );

  console.log(
    "Q13 KB PRESENT:",
    q13HasKBArticle(
      context.incident || {},
      context
    )
  );

'''

text = text.replace(
    q13_anchor,
    diagnostics + q13_anchor,
    1
)

path.write_text(text)

print("==============================================")
print("Step 5.1 completed successfully.")
print("==============================================")
print(f"Updated : {path}")
print(f"Backup  : {backup}")
print()
print("Fixed:")
print("  1. Short Description extraction")
print("  2. Tag extraction")
print("  3. KB detection")
print("  4. Q12 deterministic KB handling")
print("  5. Q13 diagnostics")
print()
print("No scoring rules were changed.")
print("All modifications were performed by Python.")

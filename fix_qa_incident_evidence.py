from pathlib import Path
from datetime import datetime
import shutil

path = Path("src/ai/qa/qa-engine.js")

if not path.exists():
    raise SystemExit(f"ERROR: {path} not found.")

text = path.read_text()

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = path.with_name(
    f"{path.name}.backup_incident_evidence_{timestamp}"
)

shutil.copy2(path, backup)

# =========================================================
# 1. ADD ROBUST INCIDENT FIELD EXTRACTION
# =========================================================

anchor = """
function q13ShortDescription(incident = {}, context = {}) {
"""

if anchor not in text:
    raise SystemExit(
        "ERROR: q13ShortDescription() anchor not found."
    )

helper = r'''
// =========================================================
// QA INCIDENT EVIDENCE EXTRACTION
// =========================================================

function qaGetFieldValue(source = {}, names = []) {
  if (!source || typeof source !== "object") {
    return "";
  }

  const wanted = names.map(
    name => String(name).trim().toLowerCase()
  );

  // Direct properties
  for (const [key, value] of Object.entries(source)) {
    if (
      wanted.includes(
        String(key).trim().toLowerCase()
      )
    ) {
      const text = q13Flatten(value);

      if (text) {
        return text;
      }
    }
  }

  // ServiceNow-style fields array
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
        wanted.includes(fieldName)
      ) {
        const value =
          field?.value ??
          field?.displayValue ??
          field?.display_value ??
          "";

        const text = q13Flatten(value);

        if (text) {
          return text;
        }
      }
    }
  }

  return "";
}

function qaExtractShortDescription(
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
    const value =
      qaGetFieldValue(
        source,
        names
      );

    if (value) {
      return value;
    }
  }

  return "";
}

function qaExtractTags(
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
        values.push(
          q13Flatten(source[key])
        );
      }
    }
  }

  // Also inspect fields.
  for (const source of sources) {
    if (!Array.isArray(source?.fields)) {
      continue;
    }

    for (const field of source.fields) {
      const name =
        q13Flatten(
          field?.name ||
          field?.id ||
          field?.label ||
          ""
        ).toLowerCase();

      if (
        name.includes("tag") ||
        name.includes("label")
      ) {
        values.push(
          q13Flatten(
            field?.value ??
            field?.displayValue ??
            field?.display_value ??
            ""
          )
        );
      }
    }
  }

  return values
    .filter(Boolean)
    .join(" ");
}

function qaExtractKnowledge(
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

  const result = [];

  for (const value of candidates) {
    if (
      value !== undefined &&
      value !== null
    ) {
      result.push(value);
    }
  }

  return result;
}

function qaHasKBArticle(
  incident = {},
  context = {}
) {
  const knowledge =
    qaExtractKnowledge(
      incident,
      context
    );

  const text =
    q13Flatten(knowledge)
      .toLowerCase();

  return (
    /\bkb\d{3,}\b/i.test(text) ||
    text.includes("knowledge article") ||
    text.includes("knowledge base") ||
    text.includes("kb article") ||
    text.includes("notarycam master kb")
  );
}

'''

text = text.replace(
    anchor,
    helper + anchor,
    1
)

# =========================================================
# 2. REPLACE Q13 SHORT DESCRIPTION EXTRACTION
# =========================================================

old_start = text.find(
    "function q13ShortDescription("
)

old_end = text.find(
    "\nfunction q13Transcript(",
    old_start
)

if old_start < 0 or old_end < 0:
    print(
        "ERROR: Could not locate q13ShortDescription block."
    )
    shutil.copy2(backup, path)
    raise SystemExit(1)

new_short = r'''function q13ShortDescription(
  incident = {},
  context = {}
) {
  return qaExtractShortDescription(
    incident,
    context
  );
}
'''

text = (
    text[:old_start]
    + new_short
    + text[old_end:]
)

# =========================================================
# 3. REPLACE Q13 TAG EXTRACTION
# =========================================================

old_start = text.find(
    "function q13TagsText("
)

old_end = text.find(
    "\nfunction q13ShortDescription(",
    old_start
)

if old_start < 0 or old_end < 0:
    print(
        "ERROR: Could not locate q13TagsText block."
    )
    shutil.copy2(backup, path)
    raise SystemExit(1)

new_tags = r'''function q13TagsText(
  incident = {},
  context = {}
) {
  return qaExtractTags(
    incident,
    context
  ).toLowerCase();
}
'''

text = (
    text[:old_start]
    + new_tags
    + text[old_end:]
)

# =========================================================
# 4. MAKE Q12 DETERMINISTICALLY RECOGNIZE KB
# =========================================================

normalize_start = text.find(
    "export function normalizeQAResult("
)

if normalize_start < 0:
    raise SystemExit(
        "ERROR: normalizeQAResult() not found."
    )

# Locate the existing KB override.
kb_anchor = """
  if (context.rules?.kbAttached) {
"""

kb_pos = text.find(
    kb_anchor,
    normalize_start
)

if kb_pos < 0:
    print(
        "WARNING: Existing Q12 kbAttached block was not found."
    )
else:
    # Find matching block by locating the next known
    # Q13/service-desk section after it.
    next_anchor = """
  if (
    context.rules?.serviceDeskAssignmentGroup ===
"""

    end_pos = text.find(
        next_anchor,
        kb_pos
    )

    if end_pos < 0:
        print(
            "WARNING: Could not locate end of Q12 block."
        )
    else:
        old_block = text[kb_pos:end_pos]

        new_block = r'''
  // =========================================================
  // Q12 — KB ATTACHMENT + RELEVANCE
  // =========================================================
  //
  // First determine whether a KB article actually exists
  // in the supplied incident evidence.
  //
  // Do NOT allow rules.kbAttached = NO to override an
  // explicitly supplied KB article.
  // =========================================================

  const incidentForQA =
    context.incident ||
    {};

  const actualKBPresent =
    qaHasKBArticle(
      incidentForQA,
      context
    );

  if (actualKBPresent) {

    results.q12 = {
      result:
        QA_RESULTS.YES,

      confidence:
        "HIGH",

      evidence:
        "A knowledge article is present in the supplied incident evidence.",

      reason:
        "Q12 requires an attached KB article. Presence is established from the supplied KB/knowledge evidence.",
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
        "No attached KB article was detected.",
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
        "The supplied incident rules indicate that a KB article is attached.",

      reason:
        "Q12 checks KB attachment presence.",
    };

  } else {

    results.q12 = {
      result:
        QA_RESULTS.NA,

      confidence:
        "LOW",

      evidence:
        "The supplied evidence is insufficient to determine whether a KB article was attached.",

      reason:
        "When KB attachment status cannot be reliably established, Q12 is not penalized.",
    };
  }

'''

        text = (
            text[:kb_pos]
            + new_block
            + text[end_pos:]
        )

# =========================================================
# 5. IMPROVE Q13 DIAGNOSTICS
# =========================================================

diagnostic_anchor = """
  const q13Scenario =
    evaluateQ13Scenario({
"""

if diagnostic_anchor not in text:
    print(
        "WARNING: Q13 scenario block not found."
    )
else:
    diagnostic_insert = r'''
  console.log(
    "Q13 INCIDENT SHORT DESCRIPTION:",
    qaExtractShortDescription(
      context.incident || {},
      context
    )
  );

  console.log(
    "Q13 INCIDENT TAGS:",
    qaExtractTags(
      context.incident || {},
      context
    )
  );

  console.log(
    "Q13 KB DETECTED:",
    qaHasKBArticle(
      context.incident || {},
      context
    )
  );

'''

    text = text.replace(
        diagnostic_anchor,
        diagnostic_insert + diagnostic_anchor,
        1
    )

# =========================================================
# 6. FIX EVALUATOR CONTEXT TO INCLUDE INCIDENT DATA
# =========================================================

# This is in qa-evaluator.js, not qa-engine.js, so do not
# modify here. The engine receives context.incident from
# the existing evaluator path.

path.write_text(text)

print("==============================================")
print("Step 5 completed successfully.")
print("==============================================")
print(f"Updated : {path}")
print(f"Backup  : {backup}")
print()
print("Changes:")
print("  1. Robust short-description extraction")
print("  2. Robust tag extraction")
print("  3. Robust KB detection")
print("  4. Q12 no longer trusts false kbAttached=NO")
print("  5. Q12 supports YES / NO / N/A correctly")
print("  6. Added Q13 incident diagnostics")
print("  7. No scoring model changes")
print()
print("All modifications were made by Python.")

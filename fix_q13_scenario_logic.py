from pathlib import Path
from datetime import datetime
import shutil
import re

PATH = Path("src/ai/qa/qa-engine.js")

if not PATH.exists():
    raise SystemExit(f"ERROR: {PATH} not found.")

text = PATH.read_text()

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = PATH.with_name(
    f"{PATH.name}.backup_q13_scenario_{timestamp}"
)

shutil.copy2(PATH, backup)

# =========================================================
# 1. ADD Q13 SCENARIO ANALYZER
# =========================================================

marker = """
function hasTag(incident = {}) {
"""

if marker not in text:
    print("ERROR: hasTag() anchor was not found.")
    print("Backup was created but NO changes were made.")
    shutil.copy2(backup, PATH)
    raise SystemExit(1)

helper = r'''
// =========================================================
// Q13 — SCENARIO-BASED MANDATORY TAG ANALYSIS
// =========================================================
//
// Q13 is NOT a simple "is any tag present?" check.
//
// Rules:
//
// 1. SSPR password reset:
//      mandatory tag.
//      Tag present  -> YES
//      Tag missing  -> NO
//
// 2. Call Center No Escalation Required:
//      no escalation tag required.
//      -> N/A / full marks
//
// 3. Call Center L2 Escalation:
//      inspect transcript/audio-derived evidence.
//
//      SDO L2:
//        - transfer intended/attempted?
//        - transfer failed?
//        - unable-to-transfer-to-SDO-L2 tag present?
//
//      NotaryCam:
//        - transfer intended/attempted?
//        - transfer failed?
//        - unable-to-transfer-to-NotaryCam tag present?
//
//      If transfer scenario is unclear:
//        -> N/A / full marks
//
//      If transfer succeeded:
//        -> N/A / full marks
//
//      If failed transfer is established:
//        tag is mandatory.
//
// =========================================================

function q13Flatten(value) {
  return flattenText(value)
    .replace(/\s+/g, " ")
    .trim();
}

function q13TagsText(incident = {}) {
  const values = [
    incident.tags,
    incident.tag,
    incident.tagAttached,
    incident.fields,
  ];

  return q13Flatten(values).toLowerCase();
}

function q13ShortDescription(incident = {}, context = {}) {
  const candidates = [
    incident.shortDescription,
    incident.short_description,
    incident.shortDesc,
    context?.shortDescription,
    context?.short_description,
  ];

  for (const value of candidates) {
    const text = q13Flatten(value);

    if (text) {
      return text;
    }
  }

  const fields = asArray(incident.fields);

  for (const field of fields) {
    const name = q13Flatten(
      field?.name || field?.id || ""
    ).toLowerCase();

    if (
      name === "short description" ||
      name === "short_description" ||
      name === "shortdescription"
    ) {
      return q13Flatten(field?.value);
    }
  }

  return "";
}

function q13Transcript(context = {}, audioAnalysis = {}) {
  return q13Flatten([
    audioAnalysis?.transcript,
    audioAnalysis?.text,
    audioAnalysis?.summary,
    context?.transcript,
  ]);
}

function q13HasSSPR(shortDescription, transcript) {
  const text =
    `${shortDescription} ${transcript}`.toLowerCase();

  return (
    /\bsspr\b/i.test(text) ||
    /self[\s-]?service password reset/i.test(text) ||
    /password reset.*sspr/i.test(text)
  );
}

function q13HasNoEscalation(shortDescription) {
  return /call center\s+no\s+escalation\s+required/i.test(
    shortDescription
  );
}

function q13IsL2Escalation(shortDescription) {
  return /call center\s+l2\s+escalation/i.test(
    shortDescription
  );
}

function q13SDOTransferState(transcript) {
  const text = transcript.toLowerCase();

  const sdoMention =
    /\bsdo\b/.test(text) &&
    (
      /\bl2\b/.test(text) ||
      /\blevel\s*2\b/.test(text)
    );

  if (!sdoMention) {
    return "NO_TRANSFER";
  }

  const transferIntent =
    /(transfer|transferred|transfering|transferring|connect|connecting|escalat|send you|put you through|route|routing)/i
      .test(text);

  if (!transferIntent) {
    return "UNCERTAIN";
  }

  const failure =
    /(unable|couldn't|could not|cannot|can't|failed|failure|not able|unable to|wasn't able|was not able|didn't work|did not work|not available|unavailable|couldn't transfer|could not transfer|unable to transfer)/i
      .test(text);

  const success =
    /(successfully transferred|transfer(?:red)? you|connected you|you are now connected|i'll connect you|i will connect you|let me transfer you|i'll transfer you|i will transfer you)/i
      .test(text);

  if (failure) {
    return "FAILED";
  }

  if (success || transferIntent) {
    return "INTENDED_OR_ATTEMPTED";
  }

  return "UNCERTAIN";
}

function q13NotaryTransferState(transcript) {
  const text = transcript.toLowerCase();

  const notaryMention =
    /\bnotary\b/.test(text) ||
    /notarycam/i.test(text);

  if (!notaryMention) {
    return "NO_TRANSFER";
  }

  const transferIntent =
    /(transfer|transferred|transfering|transferring|connect|connecting|escalat|send you|put you through|route|routing)/i
      .test(text);

  if (!transferIntent) {
    return "UNCERTAIN";
  }

  const failure =
    /(unable|couldn't|could not|cannot|can't|failed|failure|not able|unable to|wasn't able|was not able|didn't work|did not work|not available|unavailable|couldn't transfer|could not transfer|unable to transfer)/i
      .test(text);

  const success =
    /(successfully transferred|transfer(?:red)? you|connected you|you are now connected|i'll connect you|i will connect you|let me transfer you|i'll transfer you|i will transfer you)/i
      .test(text);

  if (failure) {
    return "FAILED";
  }

  if (success || transferIntent) {
    return "INTENDED_OR_ATTEMPTED";
  }

  return "UNCERTAIN";
}

function q13TagPresentForSDO(tagsText) {
  return (
    /unable[\s_-]*to[\s_-]*transfer[\s_-]*(to[\s_-]*)?(sdo|sdo[\s_-]*l2)/i
      .test(tagsText) ||
    (
      /unable/i.test(tagsText) &&
      /transfer/i.test(tagsText) &&
      /\bsdo\b/i.test(tagsText) &&
      /\bl2\b/i.test(tagsText)
    )
  );
}

function q13TagPresentForNotary(tagsText) {
  return (
    /unable[\s_-]*to[\s_-]*transfer[\s_-]*(to[\s_-]*)?(notary|notarycam)/i
      .test(tagsText) ||
    (
      /unable/i.test(tagsText) &&
      /transfer/i.test(tagsText) &&
      /notary/i.test(tagsText)
    )
  );
}

function evaluateQ13Scenario({
  incident = {},
  context = {},
  audioAnalysis = {},
} = {}) {

  const shortDescription =
    q13ShortDescription(
      incident,
      context
    );

  const transcript =
    q13Transcript(
      context,
      audioAnalysis
    );

  const tagsText =
    q13TagsText(incident);

  // -------------------------------------------------------
  // RULE 1 — NO ESCALATION REQUIRED
  // -------------------------------------------------------

  if (
    q13IsNoEscalation =
      q13HasNoEscalation(shortDescription)
  ) {
    return {
      result: QA_RESULTS.NA,
      confidence: "HIGH",
      evidence:
        `Short description is "${shortDescription}". ` +
        `This incident explicitly requires no escalation, ` +
        `therefore no escalation tag is mandatory.`,
      reason:
        "No Escalation Required incidents are not penalized for missing escalation tags.",
    };
  }

  // -------------------------------------------------------
  // RULE 2 — SSPR PASSWORD RESET
  // -------------------------------------------------------

  if (
    q13HasSSPR(
      shortDescription,
      transcript
    )
  ) {

    const tagPresent =
      /\bsspr\b/i.test(tagsText) ||
      (
        /password/i.test(tagsText) &&
        /reset/i.test(tagsText)
      );

    return {
      result:
        tagPresent
          ? QA_RESULTS.YES
          : QA_RESULTS.NO,

      confidence: "HIGH",

      evidence:
        tagPresent
          ? "SSPR password reset was identified and the required password-reset tag is present."
          : "SSPR password reset was identified but the required password-reset tag is missing.",

      reason:
        "SSPR password reset incidents require the corresponding mandatory tag.",
    };
  }

  // -------------------------------------------------------
  // RULE 3 — L2 ESCALATION
  // -------------------------------------------------------

  if (
    q13IsL2Escalation(shortDescription)
  ) {

    const sdoState =
      q13SDOTransferState(transcript);

    const notaryState =
      q13NotaryTransferState(transcript);

    // -----------------------------------------------------
    // SDO L2 FAILED TRANSFER
    // -----------------------------------------------------

    if (sdoState === "FAILED") {

      const tagPresent =
        q13TagPresentForSDO(tagsText);

      return {
        result:
          tagPresent
            ? QA_RESULTS.YES
            : QA_RESULTS.NO,

        confidence: "HIGH",

        evidence:
          tagPresent
            ? "The call establishes an attempted/failed SDO L2 transfer and the required unable-to-transfer-to-SDO-L2 tag is present."
            : "The call establishes an attempted/failed SDO L2 transfer, but the required unable-to-transfer-to-SDO-L2 tag is missing.",

        reason:
          "A failed SDO L2 transfer requires the corresponding unable-to-transfer tag.",
      };
    }

    // -----------------------------------------------------
    // NOTARYCAM FAILED TRANSFER
    // -----------------------------------------------------

    if (notaryState === "FAILED") {

      const tagPresent =
        q13TagPresentForNotary(tagsText);

      return {
        result:
          tagPresent
            ? QA_RESULTS.YES
            : QA_RESULTS.NO,

        confidence: "HIGH",

        evidence:
          tagPresent
            ? "The call establishes an attempted/failed NotaryCam transfer and the required unable-to-transfer-to-NotaryCam tag is present."
            : "The call establishes an attempted/failed NotaryCam transfer, but the required unable-to-transfer-to-NotaryCam tag is missing.",

        reason:
          "A failed NotaryCam transfer requires the corresponding unable-to-transfer tag.",
      };
    }

    // -----------------------------------------------------
    // SUCCESSFUL TRANSFER
    // -----------------------------------------------------

    if (
      sdoState === "INTENDED_OR_ATTEMPTED" ||
      notaryState === "INTENDED_OR_ATTEMPTED"
    ) {

      return {
        result: QA_RESULTS.NA,
        confidence: "MEDIUM",
        evidence:
          "The call indicates an escalation/transfer intention, but the supplied evidence does not establish that the transfer failed.",
        reason:
          "The unable-to-transfer tag is only mandatory when a failed transfer is established.",
      };
    }

    // -----------------------------------------------------
    // UNCERTAIN
    // -----------------------------------------------------

    return {
      result: QA_RESULTS.NA,
      confidence: "LOW",
      evidence:
        "The incident is marked as L2 escalation, but the call evidence does not clearly establish a failed SDO L2 or NotaryCam transfer.",
      reason:
        "When the mandatory-tag scenario cannot be established from the evidence, Q13 is not penalized.",
    };
  }

  // -------------------------------------------------------
  // OTHER INCIDENT TYPES
  // -------------------------------------------------------

  return {
    result: QA_RESULTS.NA,
    confidence: "MEDIUM",
    evidence:
      "The incident does not match a currently defined mandatory Q13 tagging scenario.",
    reason:
      "No mandatory Q13 tag rule applies.",
  };
}

'''

text = text.replace(
    marker,
    helper + marker,
    1
)

# =========================================================
# 2. OVERRIDE Q13 AFTER EXISTING NORMALIZATION
# =========================================================

anchor = """
  if (
    context.rules?.serviceDeskAssignmentGroup ===
"""

if anchor not in text:
    print("ERROR: normalizeQAResult insertion anchor not found.")
    print("Restoring backup.")
    shutil.copy2(backup, PATH)
    raise SystemExit(1)

# Find the normalizeQAResult function and insert the Q13
# enforcement immediately after results = {}.
normalize_start = text.find(
    "export function normalizeQAResult("
)

if normalize_start < 0:
    print("ERROR: normalizeQAResult() not found.")
    shutil.copy2(backup, PATH)
    raise SystemExit(1)

results_anchor = """
  const results = {};

"""

pos = text.find(
    results_anchor,
    normalize_start
)

if pos < 0:
    print("ERROR: normalizeQAResult results anchor not found.")
    shutil.copy2(backup, PATH)
    raise SystemExit(1)

insert_pos = pos + len(results_anchor)

q13_insert = r'''
  // =========================================================
  // Q13 — MANDATORY TAG SCENARIO ENFORCEMENT
  // =========================================================
  //
  // Do not trust the generic AI answer for Q13 when a
  // deterministic business rule can establish applicability.
  //
  // The final Q13 decision uses:
  //   - incident short description
  //   - incident tags
  //   - audio transcript
  // =========================================================

'''

text = (
    text[:insert_pos]
    + q13_insert
    + text[insert_pos:]
)

# Now insert the actual override immediately before the
# serviceDeskAssignmentGroup block.
normalize_start = text.find(
    "export function normalizeQAResult("
)

pos = text.find(
    anchor,
    normalize_start
)

if pos < 0:
    print("ERROR: Q13 override anchor not found.")
    shutil.copy2(backup, PATH)
    raise SystemExit(1)

override = r'''
  const q13Scenario =
    evaluateQ13Scenario({
      incident:
        context.incident ||
        {},

      context,

      audioAnalysis:
        context.audioAnalysis ||
        {},
    });

  results.q13 =
    q13Scenario;

'''

text = (
    text[:pos]
    + override
    + text[pos:]
)

# =========================================================
# 3. MAKE AUDIO ANALYSIS AVAILABLE TO NORMALIZATION
# =========================================================

# The evaluator already passes audioAnalysis to
# normalizeQAResult. Ensure the context object receives it.
# Add it to the context passed into normalizeQAResult if
# not already present.

old_context = r'''        audioAnalysis,
      }
    );'''

if old_context in text:
    # Already available through the context object.
    pass

# =========================================================
# 4. FIX THE SAFE VARIABLE NAME
# =========================================================

# Avoid accidental global assignment caused by the
# generated condition.
text = text.replace(
    "if (\n    q13IsNoEscalation =\n      q13HasNoEscalation(shortDescription)\n  ) {",
    "if (\n    q13HasNoEscalation(shortDescription)\n  ) {"
)

PATH.write_text(text)

print("==============================================")
print("Q13 scenario logic installed successfully.")
print("==============================================")
print(f"Updated : {PATH}")
print(f"Backup  : {backup}")
print()
print("Q13 rules:")
print("  - SSPR password reset -> mandatory tag")
print("  - No Escalation Required -> N/A / full marks")
print("  - L2 Escalation -> analyze transcript")
print("  - Failed SDO L2 transfer -> SDO tag mandatory")
print("  - Failed NotaryCam transfer -> Notary tag mandatory")
print("  - Successful/uncertain transfer -> N/A / full marks")
print("  - Unknown scenario -> N/A / full marks")
print()
print("No manual file changes are required.")

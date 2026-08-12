from pathlib import Path
from datetime import datetime
import shutil

path = Path("src/ai/qa/qa-engine.js")

if not path.exists():
    raise SystemExit(f"ERROR: File not found: {path}")

text = path.read_text()

# =========================================================
# BACKUP
# =========================================================

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

backup = path.with_name(
    f"{path.name}.backup_q13_mandatory_tags_{timestamp}"
)

shutil.copy2(path, backup)

# =========================================================
# 1. ADD DETERMINISTIC Q13 BUSINESS RULE ENGINE
# =========================================================

marker = "function clampScore(value) {"

if marker not in text:
    print("ERROR: Could not find clampScore() anchor.")
    print("No changes were made.")
    raise SystemExit(1)

helper = r'''
// =========================================================
// Q13 — DETERMINISTIC TAG BUSINESS RULES
// =========================================================
//
// Mandatory tag scenarios:
//
// 1. SSPR password reset
// 2. Call transferred to SDO L2
// 3. Notary person unavailable / unable to transfer
//
// Rules:
//
// Mandatory scenario + tag exists
//     -> YES
//
// Mandatory scenario + tag missing
//     -> NO
//
// Non-mandatory scenario + tag exists
//     -> YES
//
// Non-mandatory scenario + tag missing
//     -> N/A
//
// Gemini is NOT allowed to override this rule.
// =========================================================

const Q13_MANDATORY_TAG_RULES = Object.freeze([
  {
    id: "sspr-password-reset",

    label: "SSPR password reset",

    patterns: [
      /\bsspr\b[\s\S]{0,120}\bpassword\b[\s\S]{0,120}\b(reset|resets|resetting|change|changed|changing)\b/i,

      /\bpassword\b[\s\S]{0,120}\b(reset|resets|resetting|change|changed|changing)\b[\s\S]{0,120}\bsspr\b/i,

      /\bpassword\s+reset\b[\s\S]{0,120}\bsspr\b/i,

      /\bsspr\b[\s\S]{0,120}\bpassword\s+reset\b/i,
    ],
  },

  {
    id: "sdo-l2-transfer",

    label: "Call transferred to SDO L2",

    patterns: [
      /\bcall\b[\s\S]{0,100}\btransferr(?:ed|ing)?\b[\s\S]{0,100}\bsdo\b[\s\S]{0,50}\bl2\b/i,

      /\btransferr(?:ed|ing)?\b[\s\S]{0,100}\bcall\b[\s\S]{0,100}\bsdo\b[\s\S]{0,50}\bl2\b/i,

      /\bsdo\b[\s\S]{0,50}\bl2\b[\s\S]{0,100}\btransfer(?:red|ring)?\b/i,

      /\bsdo\s*l2\b/i,
    ],
  },

  {
    id: "notary-unavailable-transfer-failure",

    label: "Notary unavailable / unable to transfer",

    patterns: [
      /\bnotary\b[\s\S]{0,100}\b(unavailable|not available|isn't available|is not available|wasn't available|was not available)\b/i,

      /\b(unable|cannot|can't|couldn't|could not|failed|failure)\b[\s\S]{0,100}\btransfer\b[\s\S]{0,100}\bnotary\b/i,

      /\bnotary\b[\s\S]{0,100}\b(unable|cannot|can't|couldn't|could not|failed|failure)\b[\s\S]{0,100}\btransfer\b/i,

      /\btransfer\b[\s\S]{0,100}\bnotary\b[\s\S]{0,100}\b(unable|cannot|can't|couldn't|could not|failed|failure)\b/i,

      /\bnotary\b[\s\S]{0,100}\bperson\b[\s\S]{0,100}\b(unavailable|not available)\b/i,
    ],
  },
]);

function getQ13EvidenceText(
  qaContext = {},
  audioAnalysis = {}
) {
  const contextText =
    typeof qaContext === "string"
      ? qaContext
      : JSON.stringify(
          qaContext || {},
          null,
          2
        );

  const transcript =
    audioAnalysis?.transcript ||
    "";

  const audioText =
    typeof audioAnalysis === "string"
      ? audioAnalysis
      : JSON.stringify(
          audioAnalysis || {},
          null,
          2
        );

  return [
    contextText,
    transcript,
    audioText,
  ]
    .filter(Boolean)
    .join("\n")
    .toLowerCase();
}

function getQ13MandatoryRule(
  qaContext = {},
  audioAnalysis = {}
) {
  const evidence =
    getQ13EvidenceText(
      qaContext,
      audioAnalysis
    );

  for (
    const rule of Q13_MANDATORY_TAG_RULES
  ) {
    if (
      rule.patterns.some(
        (pattern) =>
          pattern.test(evidence)
      )
    ) {
      return rule;
    }
  }

  return null;
}

function getQ13TagPresent(
  qaContext = {}
) {
  const rules =
    qaContext?.rules || {};

  /*
   * Prefer the existing deterministic tag
   * detection performed by the QA context.
   */
  if (
    rules.tagAttached === QA_RESULTS.YES
  ) {
    return true;
  }

  if (
    rules.tagAttached === QA_RESULTS.NO
  ) {
    return false;
  }

  const incident =
    qaContext?.incident ||
    qaContext ||
    {};

  const candidates = [
    incident.tags,
    incident.tag,
    incident.labels,
    incident.incidentTags,
  ];

  for (
    const candidate of candidates
  ) {
    if (
      Array.isArray(candidate) &&
      candidate.some(
        (item) =>
          item !== null &&
          item !== undefined &&
          String(
            typeof item === "object"
              ? (
                  item.name ||
                  item.label ||
                  item.value ||
                  item.displayValue ||
                  ""
                )
              : item
          ).trim()
      )
    ) {
      return true;
    }

    if (
      typeof candidate === "string" &&
      candidate.trim()
    ) {
      return true;
    }
  }

  /*
   * Check fields for tag-like values.
   */
  const fields =
    Array.isArray(incident.fields)
      ? incident.fields
      : [];

  for (
    const field of fields
  ) {
    const name =
      String(
        field?.name ||
        field?.id ||
        ""
      ).toLowerCase();

    if (
      name.includes("tag")
    ) {
      const value =
        field?.value ??
        field?.displayValue ??
        "";

      if (
        String(value).trim()
      ) {
        return true;
      }
    }
  }

  return false;
}

function applyDeterministicQ13Rule(
  normalized,
  qaContext = {},
  audioAnalysis = {}
) {
  if (
    !normalized ||
    typeof normalized !== "object"
  ) {
    return normalized;
  }

  const mandatoryRule =
    getQ13MandatoryRule(
      qaContext,
      audioAnalysis
    );

  const tagPresent =
    getQ13TagPresent(
      qaContext
    );

  /*
   * Mandatory scenario.
   */
  if (mandatoryRule) {
    normalized.results.q13 = {
      result:
        tagPresent
          ? QA_RESULTS.YES
          : QA_RESULTS.NO,

      confidence:
        "HIGH",

      evidence:
        tagPresent
          ? `Mandatory tagging scenario detected: ${mandatoryRule.label}. A tag is attached to the incident.`
          : `Mandatory tagging scenario detected: ${mandatoryRule.label}. No tag is attached to the incident.`,

      reason:
        tagPresent
          ? "A tag is mandatory for this incident type and the required tagging condition is satisfied."
          : "A tag is mandatory for this incident type but no tag is attached.",
    };

    return normalized;
  }

  /*
   * Non-mandatory scenario.
   */
  normalized.results.q13 = {
    result:
      tagPresent
        ? QA_RESULTS.YES
        : QA_RESULTS.NA,

    confidence:
      "HIGH",

    evidence:
      tagPresent
        ? "A tag is attached to the incident."
        : "No tag is attached to the incident.",

    reason:
      tagPresent
        ? "A tag is present, so Q13 receives full credit."
        : "Tagging is not mandatory for this incident type and no tag is present. Q13 is not applicable.",
  };

  return normalized;
}

'''

text = text.replace(
    marker,
    helper + marker,
    1
)

# =========================================================
# 2. APPLY RULE BEFORE OVERALL SCORE
# =========================================================

score_marker = '''  normalized.overall =
    calculateQAScore(
      normalized
    );'''

if score_marker not in text:
    print("ERROR: Could not find final calculateQAScore() anchor.")
    print("No changes were made.")
    raise SystemExit(1)

replacement = '''  /*
   * =========================================================
   * FINAL Q13 BUSINESS RULE ENFORCEMENT
   * =========================================================
   *
   * Q13 is calculated by deterministic application rules.
   * Gemini's Q13 answer is ignored.
   *
   * This MUST happen before calculateQAScore().
   * =========================================================
   */

  applyDeterministicQ13Rule(
    normalized,
    qaContext,
    audioAnalysis
  );

  normalized.overall =
    calculateQAScore(
      normalized
    );'''

text = text.replace(
    score_marker,
    replacement,
    1
)

# =========================================================
# 3. WRITE
# =========================================================

path.write_text(text)

print("==============================================")
print("Step 3.5 completed successfully.")
print("==============================================")
print()
print(f"Updated : {path}")
print(f"Backup  : {backup}")
print()
print("Q13 mandatory scenarios:")
print("  1. SSPR password reset")
print("  2. Call transferred to SDO L2")
print("  3. Notary unavailable / unable to transfer")
print()
print("Mandatory scenario:")
print("  Tag present -> YES")
print("  Tag missing -> NO")
print()
print("Non-mandatory scenario:")
print("  Tag present -> YES")
print("  Tag missing -> N/A")
print()
print("Gemini cannot override Q13.")
print("Q13 is applied BEFORE final QA scoring.")
print("==============================================")

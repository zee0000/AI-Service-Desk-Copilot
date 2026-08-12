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
# 1. FIND CLAMPSCORE ANCHOR
# =========================================================

marker = "function clampScore(value) {"

if marker not in text:
    print("ERROR: clampScore() anchor not found.")
    print("No changes were made.")
    raise SystemExit(1)

# =========================================================
# 2. ADD Q13 BUSINESS RULE FUNCTIONS
# =========================================================

helper = r'''
// =========================================================
// Q13 — DETERMINISTIC TAG BUSINESS RULES
// =========================================================
//
// Mandatory tagging scenarios:
//
// 1. SSPR password reset
// 2. Call transferred to SDO L2
// 3. Notary person unavailable / unable to transfer
//
// Mandatory scenario:
//   Tag present -> YES
//   Tag missing -> NO
//
// Non-mandatory scenario:
//   Tag present -> YES
//   Tag missing -> N/A
//
// Gemini cannot override this rule.
// =========================================================

const Q13_MANDATORY_TAG_RULES = Object.freeze([
  {
    id: "sspr-password-reset",

    label: "SSPR password reset",

    patterns: [
      /\bsspr\b[\s\S]{0,120}\bpassword\b[\s\S]{0,120}\b(reset|resetting|change|changing)\b/i,

      /\bpassword\b[\s\S]{0,120}\b(reset|resetting|change|changing)\b[\s\S]{0,120}\bsspr\b/i,

      /\bpassword\s+reset\b[\s\S]{0,120}\bsspr\b/i,

      /\bsspr\b[\s\S]{0,120}\bpassword\s+reset\b/i,
    ],
  },

  {
    id: "sdo-l2-transfer",

    label: "Call transferred to SDO L2",

    patterns: [
      /\bcall\b[\s\S]{0,120}\btransfer(?:red|ring)?\b[\s\S]{0,120}\bsdo\b[\s\S]{0,50}\bl2\b/i,

      /\btransfer(?:red|ring)?\b[\s\S]{0,120}\bcall\b[\s\S]{0,120}\bsdo\b[\s\S]{0,50}\bl2\b/i,

      /\bsdo\s*l2\b/i,

      /\bsdo\b[\s\S]{0,50}\bl2\b[\s\S]{0,120}\btransfer/i,
    ],
  },

  {
    id: "notary-unavailable-transfer-failure",

    label: "Notary person unavailable / unable to transfer",

    patterns: [
      /\bnotary\b[\s\S]{0,120}\b(unavailable|not available|isn't available|is not available|wasn't available|was not available)\b/i,

      /\b(unable|cannot|can't|couldn't|could not|failed|failure)\b[\s\S]{0,120}\btransfer\b[\s\S]{0,120}\bnotary\b/i,

      /\bnotary\b[\s\S]{0,120}\b(unable|cannot|can't|couldn't|could not|failed|failure)\b[\s\S]{0,120}\btransfer\b/i,

      /\btransfer\b[\s\S]{0,120}\bnotary\b[\s\S]{0,120}\b(unable|cannot|can't|couldn't|could not|failed|failure)\b/i,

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

function getQ13MandatoryTagRule(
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
   * The QA context already calculates tagAttached.
   * Use that deterministic value first.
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
      Array.isArray(candidate)
    ) {
      if (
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
    }

    if (
      typeof candidate === "string" &&
      candidate.trim()
    ) {
      return true;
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

  if (
    !normalized.results ||
    typeof normalized.results !== "object"
  ) {
    normalized.results = {};
  }

  const mandatoryRule =
    getQ13MandatoryTagRule(
      qaContext,
      audioAnalysis
    );

  const tagPresent =
    getQ13TagPresent(
      qaContext
    );

  /*
   * -------------------------------------------------------
   * MANDATORY TAG SCENARIO
   * -------------------------------------------------------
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
          ? `Mandatory tagging scenario detected: ${mandatoryRule.label}. A tag is attached.`
          : `Mandatory tagging scenario detected: ${mandatoryRule.label}. No tag is attached.`,

      reason:
        tagPresent
          ? "Tagging is mandatory for this incident scenario and a tag is present."
          : "Tagging is mandatory for this incident scenario but no tag is present.",
    };

    console.log(
      "Q13 DETERMINISTIC RESULT:",
      normalized.results.q13
    );

    return normalized;
  }

  /*
   * -------------------------------------------------------
   * NON-MANDATORY TAG SCENARIO
   * -------------------------------------------------------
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
        ? "A tag is present; Q13 receives full credit."
        : "Tagging is not mandatory for this incident scenario. Q13 is N/A and receives full credit.",
  };

  console.log(
    "Q13 DETERMINISTIC RESULT:",
    normalized.results.q13
  );

  return normalized;
}

'''

text = text.replace(
    marker,
    helper + marker,
    1
)

# =========================================================
# 3. INSERT Q13 RULE BEFORE OVERALL SCORE
# =========================================================

old = '''  normalized.overall =
    calculateQAScore(
      normalized
    );'''

new = '''  // =========================================================
  // FINAL Q13 BUSINESS RULE ENFORCEMENT
  // =========================================================
  //
  // Q13 is deterministic and cannot be overridden by Gemini.
  //
  // Mandatory scenario:
  //   tag -> YES
  //   no tag -> NO
  //
  // Other scenario:
  //   tag -> YES
  //   no tag -> N/A
  //
  // This MUST execute before calculateQAScore().
  // =========================================================

  applyDeterministicQ13Rule(
    normalized,
    qaContext,
    audioAnalysis
  );

  normalized.overall =
    calculateQAScore(
      normalized
    );'''

if old not in text:
    print("ERROR: Exact overall score anchor not found.")
    print("No changes were made.")
    raise SystemExit(1)

text = text.replace(
    old,
    new,
    1
)

# =========================================================
# 4. WRITE FILE
# =========================================================

path.write_text(text)

print("==============================================")
print("Step 3.5 completed successfully.")
print("==============================================")
print()
print(f"Updated : {path}")
print(f"Backup  : {backup}")
print()
print("Mandatory Q13 scenarios:")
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
print("Q13 is applied before final QA scoring.")
print("==============================================")

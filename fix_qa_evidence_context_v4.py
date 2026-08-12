from pathlib import Path
from datetime import datetime
import shutil

ENGINE = Path("src/ai/qa/qa-engine.js")
EVALUATOR = Path("src/ai/qa/qa-evaluator.js")

if not ENGINE.exists():
    raise SystemExit(f"ERROR: {ENGINE} not found.")

if not EVALUATOR.exists():
    raise SystemExit(f"ERROR: {EVALUATOR} not found.")

engine = ENGINE.read_text()
evaluator = EVALUATOR.read_text()

# =========================================================
# SAFETY
# =========================================================

if "QA_EVIDENCE_CONTEXT_V4" in engine:
    print("QA evidence context v4 already exists.")
    raise SystemExit(0)

if "QA_Q12_DETERMINISTIC_V4" in evaluator:
    print("QA Q12 deterministic override v4 already exists.")
    raise SystemExit(0)

required_engine = [
    "export function buildQAContext(",
    "export function buildQAEvaluationPrompt(",
    "function qaExtractShortDescription(",
    "function qaExtractTags(",
]

for anchor in required_engine:
    if anchor not in engine:
        raise SystemExit(
            f"ERROR: Required engine anchor not found: {anchor}"
        )

required_evaluator = [
    "const normalized =",
    "normalizeQAResult(",
    "QA NORMALIZATION RESULT DIAGNOSTICS",
]

for anchor in required_evaluator:
    if anchor not in evaluator:
        raise SystemExit(
            f"ERROR: Required evaluator anchor not found: {anchor}"
        )

# =========================================================
# BACKUPS
# =========================================================

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

engine_backup = ENGINE.with_name(
    f"{ENGINE.name}.backup_evidence_context_v4_{timestamp}"
)

evaluator_backup = EVALUATOR.with_name(
    f"{EVALUATOR.name}.backup_evidence_context_v4_{timestamp}"
)

shutil.copy2(ENGINE, engine_backup)
shutil.copy2(EVALUATOR, evaluator_backup)

# =========================================================
# 1. REPLACE buildQAContext()
# =========================================================

engine_start = engine.find(
    "export function buildQAContext("
)

engine_end = engine.find(
    "export function buildQAEvaluationPrompt(",
    engine_start
)

if engine_start == -1 or engine_end == -1:
    raise SystemExit(
        "ERROR: Could not locate complete buildQAContext() block."
    )

new_context = r'''
export function buildQAContext({
  incident = {},
  transcript = "",
  audio = {},
  kb = [],
  knowledge = [],
} = {}) {

  /*
   * =========================================================
   * QA_EVIDENCE_CONTEXT_V4
   * =========================================================
   *
   * Normalize all incident evidence before QA evaluation.
   *
   * Important:
   * - Work notes are NOT universally mandatory.
   * - NotaryCam can be identified through Configuration Item.
   * - Caller information can exist in multiple fields.
   * - Explicit KB/Knowledge evidence is authoritative.
   * =========================================================
   */

  const safeIncident =
    incident &&
    typeof incident === "object"
      ? incident
      : {};

  const shortDescription =
    qaExtractShortDescription(
      safeIncident,
      safeIncident
    );

  const tags =
    qaExtractTags(
      safeIncident,
      safeIncident
    );

  const configurationItem =
    getIncidentValue(
      safeIncident,
      "configurationItem",
      "configuration_item",
      "configItem",
      "cmdb_ci",
      "cmdbCi",
      "configurationitem",
      "ci"
    ) || "";

  const caller =
    getIncidentValue(
      safeIncident,
      "caller",
      "callerName",
      "caller_name",
      "user",
      "userName",
      "user_name",
      "requestedFor",
      "requested_for",
      "anonymousUser",
      "anonymous_user"
    ) || "";

  const description =
    getIncidentValue(
      safeIncident,
      "description",
      "detailedDescription",
      "detailed_description",
      "comments"
    ) || "";

  /*
   * KB evidence can come from:
   *   explicit kb
   *   explicit knowledge
   *   incident.knowledge
   *   incident.kb
   */
  const incidentKnowledge =
    Array.isArray(safeIncident.knowledge)
      ? safeIncident.knowledge
      : [];

  const incidentKB =
    Array.isArray(safeIncident.kb)
      ? safeIncident.kb
      : [];

  let effectiveKB = [];

  if (Array.isArray(kb) && kb.length) {
    effectiveKB = kb;
  } else if (
    Array.isArray(knowledge) &&
    knowledge.length
  ) {
    effectiveKB = knowledge;
  } else if (incidentKnowledge.length) {
    effectiveKB = incidentKnowledge;
  } else if (incidentKB.length) {
    effectiveKB = incidentKB;
  }

  const combinedNotaryText = [
    configurationItem,
    shortDescription,
    description,
  ]
    .map((value) =>
      asText(value).toLowerCase()
    )
    .join(" ");

  const isNotaryCam =
    /\bnotarycam\b/i.test(
      combinedNotaryText
    ) ||
    /\bnotary\s*cam\b/i.test(
      combinedNotaryText
    );

  const videoRequirement =
    detectVideoVerificationRequirement(
      safeIncident,
      transcript
    );

  /*
   * Explicit KB evidence is authoritative.
   */
  const kbAttached =
    effectiveKB.length > 0 ||
    hasKB(safeIncident);

  const tagAttached =
    tags.length > 0 ||
    hasTag(safeIncident);

  return {
    metadata:
      buildQAMetadata({
        incident: safeIncident,
        audio,
        transcript,
      }),

    incident:
      safeIncident,

    transcript:
      asText(transcript),

    audio,

    kb:
      asArray(effectiveKB),

    knowledge:
      asArray(effectiveKB),

    /*
     * Explicit normalized evidence.
     */
    incidentEvidence: {
      shortDescription,
      configurationItem,
      caller,
      description,
      tags,
      knowledge: asArray(effectiveKB),
      kb: asArray(effectiveKB),
      isNotaryCam,
    },

    rules: {
      serviceDeskAssignmentGroup:
        isServiceDeskIncident(
          safeIncident
        )
          ? QA_RESULTS.NA
          : QA_RESULTS.YES,

      kbAttached:
        kbAttached
          ? QA_RESULTS.YES
          : QA_RESULTS.NO,

      tagAttached:
        tagAttached
          ? QA_RESULTS.YES
          : QA_RESULTS.NO,

      videoVerification:
        videoRequirement,

      isNotaryCam:
        isNotaryCam
          ? QA_RESULTS.YES
          : QA_RESULTS.NO,
    },
  };
}

'''

engine = (
    engine[:engine_start]
    + new_context
    + engine[engine_end:]
)

# =========================================================
# 2. UPDATE QA PROMPT SAFE CONTEXT
# =========================================================

old_safe = '''  const safe = {
    metadata: context.metadata || {},
    incident: context.incident || {},
    transcript: context.transcript || "",
    kb: context.kb || [],
    rules: context.rules || {},
  };'''

new_safe = '''  const safe = {
    metadata: context.metadata || {},
    incident: context.incident || {},
    incidentEvidence:
      context.incidentEvidence || {},
    transcript: context.transcript || "",
    kb: context.kb || [],
    knowledge: context.knowledge || [],
    rules: context.rules || {},
  };'''

if old_safe not in engine:
    raise SystemExit(
        "ERROR: QA prompt safe context block not found."
    )

engine = engine.replace(
    old_safe,
    new_safe,
    1
)

# =========================================================
# 3. UPDATE Q7/Q12/Q13 PROMPT RULES
# =========================================================

old_q12_q13 = '''Q12:

Only verify whether a KB article is attached.

Do NOT judge whether it is the best KB for Q12.

Q13:

Only verify whether a tag is attached.

Do NOT judge whether it is the perfect tag for Q13.'''

new_q12_q13 = '''Q7:

Evaluate ALL supplied incident evidence.

Caller information may exist in the caller field, user field,
anonymous user, requested-for, short description, description,
or other incident fields.

Do NOT automatically fail Q7 because a dedicated caller field
or work notes are empty.

For NotaryCam incidents, Configuration Item = NotaryCam is valid
evidence identifying the interaction type.

Work notes are not automatically mandatory for a NotaryCam call.

Q12:

Q12 is based on actual KB attachment evidence.

If the supplied KB/Knowledge evidence contains at least one
KB article, Q12 MUST be YES.

If no KB article is supplied, Q12 MUST be NO.

Do NOT return N/A when concrete KB evidence has been supplied.

Q13:

Q13 is scenario-based.

Use the supplied:
- short description
- configuration item
- tags
- transcript
- incident evidence
- KB evidence

For Call Center L2 Escalation:

Determine from the transcript whether the agent attempted,
intended, or stated that the call should be transferred/escalated.

For NotaryCam:

If transfer to the Notary was required and the Notary person
was unavailable or the transfer could not be completed:

- required Notary transfer tag present = YES
- required Notary transfer tag missing = NO

If short description is "Call Center No Escalation Required",
the Notary transfer tag is not mandatory.

For SDO L2:

If the agent states or clearly intends to transfer/escalate
the call to SDO L2:

- required SDO L2 tag present = YES
- required SDO L2 tag missing = NO

If the transfer scenario genuinely cannot be established,
use N/A rather than inventing a failure.'''

if old_q12_q13 not in engine:
    raise SystemExit(
        "ERROR: Existing Q12/Q13 prompt block not found."
    )

engine = engine.replace(
    old_q12_q13,
    new_q12_q13,
    1
)

# =========================================================
# 4. DETERMINISTIC Q12 OVERRIDE
# =========================================================

diagnostic_anchor = '''  // =========================================================
  // QA NORMALIZATION RESULT DIAGNOSTICS
  // ========================================================='''

q12_override = r'''  // =========================================================
  // QA_Q12_DETERMINISTIC_V4
  // =========================================================
  //
  // The evidence collector already knows whether a KB article
  // exists. Gemini must not downgrade concrete KB evidence to N/A.
  // =========================================================

  if (
    qaContext?.rules?.kbAttached ===
    QA_RESULTS.YES
  ) {
    normalized.results.q12 = {
      result: QA_RESULTS.YES,
      confidence: "HIGH",
      evidence:
        "A KB article was detected in the supplied KB/Knowledge evidence.",
      reason:
        "Q12 is determined from actual KB evidence.",
    };
  } else if (
    qaContext?.rules?.kbAttached ===
    QA_RESULTS.NO
  ) {
    normalized.results.q12 = {
      result: QA_RESULTS.NO,
      confidence: "HIGH",
      evidence:
        "No KB article was detected in the supplied KB/Knowledge evidence.",
      reason:
        "Q12 is determined from actual KB evidence.",
    };
  }

'''

if diagnostic_anchor not in evaluator:
    raise SystemExit(
        "ERROR: QA normalization diagnostic anchor not found."
    )

evaluator = evaluator.replace(
    diagnostic_anchor,
    q12_override + diagnostic_anchor,
    1
)

# =========================================================
# WRITE ONLY AFTER ALL CHECKS PASS
# =========================================================

ENGINE.write_text(engine)
EVALUATOR.write_text(evaluator)

print("==============================================")
print("Step 5.5 completed successfully.")
print("==============================================")
print(f"Updated : {ENGINE}")
print(f"Updated : {EVALUATOR}")
print(f"Backup  : {engine_backup}")
print(f"Backup  : {evaluator_backup}")
print()
print("Fixed:")
print("  1. Normalized incident evidence")
print("  2. Configuration Item detection")
print("  3. Caller/user/anonymous evidence")
print("  4. Short Description evidence")
print("  5. Tag evidence")
print("  6. KB/Knowledge evidence")
print("  7. NotaryCam detection")
print("  8. Deterministic Q12 handling")
print("  9. Q7 NotaryCam/work-note guidance")
print(" 10. Scenario-based Q13 guidance")
print()
print("QA scoring formula was NOT changed.")
print("Q16 was NOT changed.")
print("All modifications were performed by Python.")
print("==============================================")

from pathlib import Path
from datetime import datetime
import shutil

path = Path("src/ai/qa/qa-engine.js")

if not path.exists():
    raise SystemExit(f"ERROR: {path} not found.")

text = path.read_text()

# ---------------------------------------------------------
# Safety
# ---------------------------------------------------------

if "QA_NORMALIZED_INCIDENT_EVIDENCE_V3" in text:
    print("Step 5.5 already applied.")
    raise SystemExit(0)

required = [
    "export function buildQAContext(",
    "export function buildQAEvaluationPrompt(",
    "function qaExtractShortDescription(",
    "function qaExtractTags(",
]

for item in required:
    if item not in text:
        raise SystemExit(
            f"ERROR: Required anchor not found: {item}"
        )

# ---------------------------------------------------------
# Backup
# ---------------------------------------------------------

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

backup = path.with_name(
    f"{path.name}.backup_evidence_context_v3_{timestamp}"
)

shutil.copy2(path, backup)

# ---------------------------------------------------------
# Replace buildQAContext
# ---------------------------------------------------------

start = text.find("export function buildQAContext(")
end = text.find(
    "export function buildQAEvaluationPrompt(",
    start
)

if start == -1 or end == -1:
    raise SystemExit(
        "ERROR: buildQAContext() replacement anchors not found."
    )

new_build_context = r'''export function buildQAContext({
  incident = {},
  transcript = "",
  audio = {},
  kb = [],
  knowledge = [],
} = {}) {

  /*
   * =========================================================
   * QA_NORMALIZED_INCIDENT_EVIDENCE_V3
   * =========================================================
   *
   * Create one authoritative evidence layer for QA.
   *
   * ServiceNow/sidepanel data can arrive in different places:
   *
   *   incident.short_description
   *   incident.shortDescription
   *   incident.fields[]
   *   incident.fieldValues[]
   *   incident.tags
   *   incident.knowledge
   *   incident.kb
   *
   * Do not require work notes for every incident type.
   * =========================================================
   */

  const safeIncident =
    incident &&
    typeof incident === "object"
      ? incident
      : {};

  const extractedShortDescription =
    qaExtractShortDescription(
      safeIncident,
      safeIncident
    );

  const extractedTags =
    qaExtractTags(
      safeIncident,
      safeIncident
    );

  /*
   * KB/Knowledge evidence can come from either the
   * incident object or the explicit buildQAContext input.
   *
   * Prefer explicit collected knowledge because the
   * sidepanel already discovered the actual KB article.
   */
  const incidentKB =
    Array.isArray(safeIncident.knowledge)
      ? safeIncident.knowledge
      : Array.isArray(safeIncident.kb)
        ? safeIncident.kb
        : [];

  const effectiveKB =
    Array.isArray(kb) && kb.length
      ? kb
      : Array.isArray(knowledge) && knowledge.length
        ? knowledge
        : incidentKB;

  /*
   * Configuration Item extraction.
   */
  const configurationItem =
    getIncidentValue(
      safeIncident,
      "configurationItem",
      "configuration_item",
      "configItem",
      "cmdb_ci",
      "cmdbCi",
      "ci",
      "configurationitem"
    ) ||
    "";

  /*
   * Caller/user evidence.
   *
   * Do not assume caller must exist in one dedicated field.
   */
  const callerEvidence =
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
    ) ||
    "";

  const descriptionEvidence =
    getIncidentValue(
      safeIncident,
      "description",
      "detailedDescription",
      "detailed_description",
      "comments"
    ) ||
    "";

  /*
   * NotaryCam detection.
   *
   * Configuration Item is the preferred signal.
   * Short description and other incident text are
   * secondary supporting signals.
   */
  const notaryCamText = [
    configurationItem,
    extractedShortDescription,
    descriptionEvidence,
  ]
    .map((value) => asText(value).toLowerCase())
    .join(" ");

  const isNotaryCam =
    /\bnotarycam\b/i.test(notaryCamText) ||
    /\bnotary\s*cam\b/i.test(notaryCamText);

  const videoRequirement =
    detectVideoVerificationRequirement(
      safeIncident,
      transcript
    );

  /*
   * KB detection is authoritative when explicit KB/knowledge
   * evidence was collected.
   */
  const kbAttached =
    effectiveKB.length > 0 ||
    hasKB(safeIncident);

  const tagAttached =
    extractedTags.length > 0 ||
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
     * Explicit normalized evidence for the AI evaluator.
     */
    incidentEvidence: {
      shortDescription:
        extractedShortDescription,

      configurationItem:
        configurationItem,

      caller:
        callerEvidence,

      description:
        descriptionEvidence,

      tags:
        extractedTags,

      knowledge:
        asArray(effectiveKB),

      kb:
        asArray(effectiveKB),

      isNotaryCam:
        isNotaryCam,
    },

    rules: {
      serviceDeskAssignmentGroup:
        isServiceDeskIncident(safeIncident)
          ? QA_RESULTS.NA
          : QA_RESULTS.YES,

      /*
       * IMPORTANT:
       * Explicitly discovered KB evidence wins.
       */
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

text = text[:start] + new_build_context + text[end:]

# ---------------------------------------------------------
# Enhance prompt safe context
# ---------------------------------------------------------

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

if old_safe not in text:
    raise SystemExit(
        "ERROR: QA prompt safe-context block not found."
    )

text = text.replace(
    old_safe,
    new_safe,
    1
)

# ---------------------------------------------------------
# Add explicit QA instructions
# ---------------------------------------------------------

anchor = '''Q8 RESOLUTION:

The agent does NOT have to personally fix every technical issue.'''

instructions = r'''Q7 INCIDENT DOCUMENTATION:

Evaluate the incident using ALL supplied incident evidence.

Caller information may exist in:
- caller
- user
- anonymous user
- requested-for
- short description
- description
- detailed description
- incident fields
- other supplied incident evidence

Do NOT automatically fail Q7 because a dedicated caller field is empty.

For NotaryCam incidents, Configuration Item = NotaryCam is a valid
indicator that the interaction is a NotaryCam case.

Do NOT automatically fail a NotaryCam incident merely because work
notes are absent. Work notes are not universally mandatory for every
NotaryCam call.

Q12 KB ATTACHMENT:

Q12 is deterministic.

If supplied incidentEvidence.knowledge or supplied KB evidence contains
at least one actual KB article, Q12 MUST be YES.

If no KB article is supplied, Q12 MUST be NO.

Do NOT return N/A when the system has already supplied a KB article.

Q13 TAGGING:

Q13 is scenario-based.

Use:
- short description
- configuration item
- tags
- transcript
- incident evidence
- supplied KB evidence

For a Call Center L2 Escalation, determine from the transcript whether
the agent attempted, intended, or stated that the call should be
transferred to another team/person.

For a NotaryCam transfer scenario:
- If transfer to Notary was required and the transfer was unsuccessful
  because the Notary person was unavailable, the mandatory
  unable-to-transfer-to-NotaryCam tag must be present.
- If the tag is present, Q13 = YES.
- If the tag is required but missing, Q13 = NO.
- If the short description explicitly says Call Center No Escalation
  Required, the Notary transfer tag is not mandatory.

For an SDO L2 scenario:
- If the agent states or clearly intends to transfer/escalate the
  call to SDO L2, inspect whether the required SDO L2 transfer tag
  is present.
- Tag present = YES.
- Required tag missing = NO.

If the transfer scenario genuinely cannot be established from the
available evidence, use N/A rather than inventing a failure.

'''

if anchor not in text:
    raise SystemExit(
        "ERROR: Q8 prompt anchor not found."
    )

text = text.replace(
    anchor,
    instructions + anchor,
    1
)

# ---------------------------------------------------------
# Add deterministic Q12 override after normalizeQAResult()
# ---------------------------------------------------------

normalize_anchor = '''  const normalized =
    normalizeQAResult(
      parsed,
      {
        context: qaContext,
        audioAnalysis,
      }
    );'''

q12_override = r'''  /*
   * =========================================================
   * Q12 DETERMINISTIC OVERRIDE
   * =========================================================
   *
   * The evidence collector already discovered the KB.
   * Gemini must not downgrade concrete KB evidence to N/A.
   * =========================================================
   */

  if (
    qaContext?.rules?.kbAttached ===
    QA_RESULTS.YES
  ) {
    normalized.results.q12 = {
      result: QA_RESULTS.YES,
      confidence: "HIGH",
      evidence:
        "A KB article was detected in the supplied incident knowledge evidence.",
      reason:
        "Q12 is based on actual KB attachment evidence.",
    };
  } else if (
    qaContext?.rules?.kbAttached ===
    QA_RESULTS.NO
  ) {
    normalized.results.q12 = {
      result: QA_RESULTS.NO,
      confidence: "HIGH",
      evidence:
        "No KB article was detected in the supplied incident knowledge evidence.",
      reason:
        "Q12 is based on actual KB attachment evidence.",
    };
  }

'''

if normalize_anchor not in text:
    raise SystemExit(
        "ERROR: normalizeQAResult() anchor not found."
    )

text = text.replace(
    normalize_anchor,
    normalize_anchor + "\n" + q12_override,
    1
)

# ---------------------------------------------------------
# Write
# ---------------------------------------------------------

path.write_text(text)

print("==============================================")
print("Step 5.5 completed successfully.")
print("==============================================")
print(f"Updated : {path}")
print(f"Backup  : {backup}")
print()
print("Fixed:")
print("  1. Normalized incident evidence")
print("  2. Configuration Item extraction")
print("  3. Caller/user/anonymous evidence")
print("  4. Short Description evidence")
print("  5. Tag evidence")
print("  6. KB/Knowledge evidence")
print("  7. NotaryCam detection")
print("  8. Deterministic Q12 KB result")
print("  9. Q7 NotaryCam/work-note handling guidance")
print(" 10. Q13 scenario evidence available to AI")
print()
print("QA scoring formula was NOT changed.")
print("Q16 was NOT changed.")
print("All modifications were performed by Python.")
print("==============================================")

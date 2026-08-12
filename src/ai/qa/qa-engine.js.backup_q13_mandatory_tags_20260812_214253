// =========================================
// AI CALL QA ENGINE
// =========================================

export const QA_VERSION = "1.0";

export const QA_RESULTS = Object.freeze({
  YES: "YES",
  NO: "NO",
  NA: "N/A",
  UNDETERMINED: "UNABLE_TO_DETERMINE",
});

export const QA_CRITERIA = Object.freeze([
  { id: 1, key: "evaluationType", title: "Evaluation Type", source: "incident", type: "metadata" },
  { id: 2, key: "agentName", title: "Agent Name", source: "incident", type: "metadata" },
  { id: 3, key: "region", title: "Region", source: "incident", type: "metadata" },
  { id: 4, key: "callReference", title: "Call Reference", source: "audio", type: "metadata" },
  { id: 5, key: "ticketNumber", title: "Ticket Number", source: "incident", type: "metadata" },

  { id: 6, key: "openingScript", title: "Used call opening script?", source: "audio", type: "binary" },
  { id: 7, key: "documentation", title: "Created Tickets and correctly documented?", source: "incident+audio", type: "binary" },
  { id: 8, key: "resolution", title: "Did the agent provide the correct resolution?", source: "incident+audio+kb", type: "binary" },
  { id: 9, key: "professionalHandling", title: "Efficient, professional and customer-service compliant handling", source: "audio", type: "binary" },
  { id: 10, key: "furtherAssistance", title: "Offered Further Assistance?", source: "audio", type: "binary" },
  { id: 11, key: "closingScript", title: "Used call closing script?", source: "audio", type: "binary" },
  { id: 12, key: "kbAttached", title: "Attached KB article?", source: "incident", type: "binary" },
  { id: 13, key: "tagAttached", title: "Tags added?", source: "incident", type: "binary" },
  { id: 14, key: "assignmentGroup", title: "Routed to the correct assignment group?", source: "incident", type: "conditional" },
  { id: 15, key: "videoVerification", title: "Performed video verification?", source: "incident+audio", type: "conditional" },
  { id: 16, key: "recommendationScore", title: "Likelihood customer would recommend support", source: "ai", type: "score", min: 1, max: 10 },
  { id: 17, key: "feedback", title: "Feedback", source: "ai", type: "feedback" },
]);

export const VIDEO_VERIFICATION_TRIGGERS = Object.freeze([
  {
    id: "ad-password-reset",
    label: "AD password reset",
    patterns: [
      /\b(ad|active directory)\b.{0,80}\b(password|pwd)\b.{0,80}\b(reset|change)\b/i,
      /\b(password|pwd)\b.{0,80}\b(reset|change)\b.{0,80}\b(ad|active directory)\b/i,
    ],
  },
  {
    id: "azure-mfa-reset",
    label: "MFA reset through Azure portal",
    patterns: [
      /\bmfa\b.{0,100}\b(reset|re-register|registration)\b.{0,100}\b(azure|portal)\b/i,
      /\bazure\b.{0,100}\bmfa\b.{0,100}\b(reset|re-register|registration)\b/i,
    ],
  },
  {
    id: "sysadmin-password",
    label: "Providing sysadmin password",
    patterns: [
      /\b(sysadmin|system administrator)\b.{0,100}\b(password|pwd)\b/i,
      /\b(password|pwd)\b.{0,100}\b(sysadmin|system administrator)\b/i,
    ],
  },
]);

function asText(value, fallback = "") {
  if (value === null || value === undefined) return fallback;
  const result = String(value).trim();
  return result || fallback;
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function flattenText(value) {
  if (value === null || value === undefined) return "";

  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(flattenText).filter(Boolean).join("\n");
  }

  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, item]) => `${key}: ${flattenText(item)}`)
      .join("\n");
  }

  return String(value);
}

function normalizeResult(value, fallback = QA_RESULTS.UNDETERMINED) {
  const normalized = asText(value).toUpperCase();

  if (normalized === "YES" || normalized === "PASS") {
    return QA_RESULTS.YES;
  }

  if (normalized === "NO" || normalized === "FAIL") {
    return QA_RESULTS.NO;
  }

  if (["N/A", "NA", "NOT_APPLICABLE"].includes(normalized)) {
    return QA_RESULTS.NA;
  }

  if (
    ["UNABLE_TO_DETERMINE", "UNKNOWN", "UNCERTAIN"].includes(normalized)
  ) {
    return QA_RESULTS.UNDETERMINED;
  }

  return fallback;
}

function normalizeConfidence(value) {
  const normalized = asText(value).toUpperCase();

  return ["HIGH", "MEDIUM", "LOW"].includes(normalized)
    ? normalized
    : "MEDIUM";
}

function getIncidentValue(incident = {}, ...keys) {
  for (const key of keys) {
    if (
      incident[key] !== null &&
      incident[key] !== undefined &&
      String(incident[key]).trim()
    ) {
      return incident[key];
    }

    const field = asArray(incident.fields).find((item) => {
      const name = asText(item?.name || item?.id).toLowerCase();
      return name === key.toLowerCase();
    });

    if (
      field?.value !== undefined &&
      String(field.value).trim()
    ) {
      return field.value;
    }
  }

  return "";
}

function hasKB(incident = {}) {
  const candidates = [
    incident.attachments,
    incident.attachmentIntelligence,
    incident.knowledge,
    incident.kb,
  ];

  return candidates.some((items) =>
    asArray(items).some((item) => {
      const value = flattenText(item).toLowerCase();

      return (
        /\bkb\d{3,}\b/i.test(value) ||
        value.includes("knowledge article") ||
        value.includes("knowledge base") ||
        value.includes("kb article")
      );
    })
  );
}

function hasTag(incident = {}) {
  if (Array.isArray(incident.tags)) {
    return incident.tags.length > 0;
  }

  if (typeof incident.tags === "string") {
    return incident.tags.trim().length > 0;
  }

  return asArray(incident.fields).some((field) => {
    const name = asText(field?.name || field?.id).toLowerCase();

    return name === "tags" || name.includes("tag");
  });
}

function isServiceDeskIncident(incident = {}) {
  return flattenText([
    incident.assignmentGroup,
    incident.assignment_group,
    incident.fields,
  ])
    .toLowerCase()
    .includes("service desk");
}

function detectVideoVerificationRequirement(
  incident = {},
  transcript = ""
) {
  const combined = `${flattenText(incident)}\n${asText(transcript)}`;

  const matches = [];

  for (const trigger of VIDEO_VERIFICATION_TRIGGERS) {
    if (
      trigger.patterns.some((pattern) =>
        pattern.test(combined)
      )
    ) {
      matches.push({
        id: trigger.id,
        label: trigger.label,
      });
    }
  }

  return {
    applicable: matches.length > 0,
    triggers: matches,
  };
}

function inferCallReference(audio = {}, transcript = "") {
  const direct = [
    audio.referenceNumber,
    audio.callReference,
    audio.reference,
    audio.filename,
    audio.name,
  ]
    .map(asText)
    .find(Boolean);

  if (direct) {
    return direct;
  }

  const match = asText(transcript).match(
    /\b(?:call\s*(?:reference|ref|number|no)|reference|ref)\s*[:#-]?\s*([A-Z0-9][A-Z0-9_-]{2,})\b/i
  );

  return match?.[1] || "N/A";
}

export function buildQAMetadata({
  incident = {},
  audio = {},
  transcript = "",
} = {}) {
  return {
    evaluationType:
      getIncidentValue(
        incident,
        "evaluationType",
        "type",
        "interactionType"
      ) || "Call",

    agentName:
      getIncidentValue(
        incident,
        "agentName",
        "assignedTo",
        "assigned_to"
      ) || "Not available",

    region:
      getIncidentValue(incident, "region") ||
      "Not available",

    callReference:
      inferCallReference(audio, transcript),

    ticketNumber:
      getIncidentValue(
        incident,
        "number",
        "incidentNumber",
        "ticketNumber",
        "interactionNumber"
      ) || "N/A",
  };
}

export function buildQAContext({
  incident = {},
  transcript = "",
  audio = {},
  kb = [],
  knowledge = [],
} = {}) {

  /*
   * "knowledge" is the name used by the ServiceNow/sidepanel
   * evidence collector.
   *
   * "kb" is the historical QA-engine name.
   *
   * Accept both so KB evidence cannot disappear between
   * the sidepanel and the QA prompt.
   */
  const effectiveKB =
    Array.isArray(kb) && kb.length
      ? kb
      : Array.isArray(knowledge)
        ? knowledge
        : [];
  const metadata = buildQAMetadata({
    incident,
    audio,
    transcript,
  });

  const videoRequirement =
    detectVideoVerificationRequirement(
      incident,
      transcript
    );

  return {
    metadata,

    incident,

    transcript: asText(transcript),

    audio,

    kb: asArray(effectiveKB),

    /*
     * Keep the original naming available to downstream code.
     */
    knowledge: asArray(effectiveKB),

    rules: {
      serviceDeskAssignmentGroup:
        isServiceDeskIncident(incident)
          ? QA_RESULTS.NA
          : QA_RESULTS.YES,

      kbAttached:
        hasKB(incident)
          ? QA_RESULTS.YES
          : QA_RESULTS.NO,

      tagAttached:
        hasTag(incident)
          ? QA_RESULTS.YES
          : QA_RESULTS.NO,

      videoVerification:
        videoRequirement,
    },
  };
}

export function buildQAEvaluationPrompt(context = {}) {
  const safe = {
    metadata: context.metadata || {},
    incident: context.incident || {},
    transcript: context.transcript || "",
    kb: context.kb || [],
    rules: context.rules || {},
  };

  return `
You are an experienced customer-service QA analyst evaluating a closed Service Desk interaction.

Use ONLY the supplied incident evidence, transcript/audio-derived evidence, and supplied KB content.

Never invent evidence.

HUMAN BEHAVIOR RULE:

Do NOT classify an agent as rude or unprofessional based only on:

- loudness
- pitch
- accent
- speaking speed
- vocal intensity

Judge the actual behavior:

- wording
- intent
- respect
- interruptions
- dismissiveness
- hostility
- professionalism

Q8 RESOLUTION:

The agent does NOT have to personally fix every technical issue.

Correct troubleshooting followed by correct escalation/routing to another team can be a correct resolution when supported by the incident evidence and relevant KB content.

Q12:

Only verify whether a KB article is attached.

Do NOT judge whether it is the best KB for Q12.

Q13:

Only verify whether a tag is attached.

Do NOT judge whether it is the perfect tag for Q13.

Q14:

Service Desk = N/A.

Non-Service Desk = YES.

Q15:

Video verification is mandatory only for:

1. AD password reset
2. MFA reset through Azure portal
3. Providing a sysadmin password

Otherwise Q15 = N/A.

Q16:

Use a 1-10 recommendation score.

A normal good interaction should generally be around 7.

Use 8-9 for very good/excellent interactions.

Use 10 only when the evidence supports an exceptional interaction.

Q17:

Provide concise evidence-based:

- strengths
- coaching
- OTIs
- remarks

Return ONLY valid JSON.

Expected structure:

{
  "metadata": {
    "evaluationType": "",
    "agentName": "",
    "region": "",
    "callReference": "",
    "ticketNumber": ""
  },

  "results": {
    "q6": {
      "result": "YES|NO|N/A|UNABLE_TO_DETERMINE",
      "confidence": "HIGH|MEDIUM|LOW",
      "evidence": "",
      "reason": ""
    },

    "q7": {
      "result": "YES|NO|UNABLE_TO_DETERMINE",
      "confidence": "HIGH|MEDIUM|LOW",
      "evidence": "",
      "reason": ""
    },

    "q8": {
      "result": "YES|NO|UNABLE_TO_DETERMINE",
      "confidence": "HIGH|MEDIUM|LOW",
      "evidence": "",
      "reason": ""
    },

    "q9": {
      "result": "YES|NO|UNABLE_TO_DETERMINE",
      "confidence": "HIGH|MEDIUM|LOW",
      "evidence": "",
      "reason": ""
    },

    "q10": {
      "result": "YES|NO|N/A|UNABLE_TO_DETERMINE",
      "confidence": "HIGH|MEDIUM|LOW",
      "evidence": "",
      "reason": ""
    },

    "q11": {
      "result": "YES|NO|N/A|UNABLE_TO_DETERMINE",
      "confidence": "HIGH|MEDIUM|LOW",
      "evidence": "",
      "reason": ""
    },

    "q12": {
      "result": "YES|NO",
      "confidence": "HIGH",
      "evidence": "",
      "reason": ""
    },

    "q13": {
      "result": "YES|NO",
      "confidence": "HIGH",
      "evidence": "",
      "reason": ""
    },

    "q14": {
      "result": "YES|N/A",
      "confidence": "HIGH",
      "evidence": "",
      "reason": ""
    },

    "q15": {
      "result": "YES|NO|N/A|UNABLE_TO_DETERMINE",
      "confidence": "HIGH|MEDIUM|LOW",
      "evidence": "",
      "reason": ""
    },

    "q16": {
      "score": 7,
      "confidence": "HIGH|MEDIUM|LOW",
      "reason": ""
    }
  },

  "q17": {
    "strengths": [],
    "coaching": [],
    "otis": [],
    "remarks": ""
  }
}

SOURCE CONTEXT:

${JSON.stringify(safe, null, 2)}
`.trim();
}

function normalizeItem(item) {
  const source =
    item && typeof item === "object"
      ? item
      : {};

  /*
   * Gemini may return the QA decision using either:
   *
   *   result: "YES"
   *
   * or:
   *
   *   answer: "YES"
   *
   * Accept both formats.
   */
  const rawResult =
    source.result ??
    source.answer ??
    "";

  return {
    result:
      normalizeResult(
        rawResult,
        QA_RESULTS.UNDETERMINED
      ),

    confidence:
      normalizeConfidence(
        source.confidence
      ),

    evidence:
      asText(
        source.evidence
      ),

    reason:
      asText(
        source.reason
      ),
  };
}

function clampScore(value) {
  const numeric = Number(value);

  if (!Number.isFinite(numeric)) {
    return 7;
  }

  return Math.min(
    10,
    Math.max(1, Math.round(numeric))
  );
}

export function calculateQAScore(result = {}) {
  /*
   * =========================================================
   * QA SCORE MODEL
   * =========================================================
   *
   * Q6-Q15 are the actual QA compliance criteria.
   *
   * YES                  -> Passed
   * NO                   -> Failed
   * N/A                  -> Excluded
   * UNABLE_TO_DETERMINE  -> Excluded from score, reported
   *
   * Q16 is the customer recommendation score and is kept
   * completely separate from the 100-point QA compliance score.
   *
   * This prevents a missing/invalid QA result from becoming
   * a misleading score such as 7/100 simply because Q16=7.
   * =========================================================
   */

  const results =
    result &&
    typeof result.results === "object" &&
    result.results !== null
      ? result.results
      : {};

  const applicableCriteria = [];
  const passedCriteria = [];
  const failedCriteria = [];
  const undeterminedCriteria = [];
  const notApplicableCriteria = [];
  const missingCriteria = [];

  for (let id = 6; id <= 15; id += 1) {
    const key = `q${id}`;
    const item = results[key];

    /*
     * Missing criterion is NOT silently treated as N/A.
     * It is tracked separately so an incomplete AI response
     * cannot accidentally produce an inflated score.
     */
    if (!item || typeof item !== "object") {
      missingCriteria.push(key);
      continue;
    }

    /*
     * The normalized QA engine stores the actual decision in
     * item.result.
     *
     * Also accept item.answer defensively in case another
     * evaluator path supplies that property.
     */
    const rawResult =
      item.result ??
      item.answer ??
      "";

    const normalized =
      normalizeResult(
        rawResult,
        QA_RESULTS.UNDETERMINED
      );

    if (normalized === QA_RESULTS.YES) {
      applicableCriteria.push(key);
      passedCriteria.push(key);
      continue;
    }

    if (normalized === QA_RESULTS.NO) {
      applicableCriteria.push(key);
      failedCriteria.push(key);
      continue;
    }

    if (normalized === QA_RESULTS.NA) {
      notApplicableCriteria.push(key);
      continue;
    }

    /*
     * UNABLE_TO_DETERMINE is deliberately excluded from the
     * denominator. It should not be treated as either a pass
     * or a failure.
     */
    undeterminedCriteria.push(key);
  }

  /*
   * QA compliance percentage.
   *
   * Only explicitly applicable YES/NO criteria participate.
   */
  const applicable =
    applicableCriteria.length;

  const passed =
    passedCriteria.length;

  const failed =
    failedCriteria.length;

  const score =
    applicable > 0
      ? Math.round(
          (passed / applicable) * 100
        )
      : 0;

  let rating = "Not Evaluated";

  if (applicable > 0) {
    if (score >= 90) {
      rating = "Excellent";
    } else if (score >= 80) {
      rating = "Very Good";
    } else if (score >= 70) {
      rating = "Good";
    } else if (score >= 60) {
      rating = "Below Average";
    } else {
      rating = "Needs Improvement";
    }
  }

  /*
   * Q16 is deliberately independent.
   */
  const q16 =
    clampScore(
      result.q16?.score ??
      result.q16?.answer
    );

  return {
    score,
    maxScore: 100,
    rating,

    passed,
    failed,
    applicable,

    passedCriteria,
    failedCriteria,
    notApplicableCriteria,
    undeterminedCriteria,
    missingCriteria,

    customerRecommendation: q16,

    summary:
      applicable > 0
        ? `Final QA score ${score}/100 (${rating}). ` +
          `${passed} of ${applicable} applicable QA criteria passed. ` +
          `${failed} failed.` +
          (notApplicableCriteria.length
            ? ` ${notApplicableCriteria.length} marked N/A.`
            : "") +
          (undeterminedCriteria.length
            ? ` ${undeterminedCriteria.length} could not be determined.`
            : "") +
          (missingCriteria.length
            ? ` ${missingCriteria.length} criteria were missing from the AI response.`
            : "") +
          ` Customer recommendation score: ${q16}/10.`
        : `QA evaluation could not be scored because no applicable ` +
          `Q6-Q15 criteria were returned. ` +
          `Customer recommendation score: ${q16}/10.`,

    /*
     * Machine-readable status is useful for the UI/export layer.
     */
    evaluationStatus:
      applicable > 0
        ? "EVALUATED"
        : "INCOMPLETE",

    /*
     * Keep the detailed criterion lists available for the
     * future Word/PDF/Excel export layer.
     */
    details: {
      applicableCriteria,
      passedCriteria,
      failedCriteria,
      notApplicableCriteria,
      undeterminedCriteria,
      missingCriteria,
    },
  };
}

export function normalizeQAResult(
  raw = {},
  context = {}
) {
  const source =
    raw && typeof raw === "object"
      ? raw
      : {};

  /*
   * Gemini can return QA criteria in either structure:
   *
   * A:
   * {
   *   results: {
   *     q6: {...}
   *   }
   * }
   *
   * B:
   * {
   *   q6: {...},
   *   q7: {...}
   * }
   *
   * Support both.
   */
  /*
   * Gemini can return QA criteria in either structure:
   *
   * A:
   * {
   *   results: {
   *     q6: {...}
   *   }
   * }
   *
   * B:
   * {
   *   q6: {...},
   *   q7: {...}
   * }
   *
   * Support both.
   */
  const rawResults =
    source.results &&
    typeof source.results === "object"
      ? source.results
      : source;

  const results = {};

  /*
   * Q16 compatibility:
   * Gemini may return q16.answer or q16.score.
   */
  const rawQ16 =
    (
      source.q16 &&
      typeof source.q16 === "object"
    )
      ? source.q16
      : (
          rawResults.q16 &&
          typeof rawResults.q16 === "object"
        )
        ? rawResults.q16
        : null;

  if (rawQ16) {
    rawResults.q16 = {
      ...rawQ16,

      answer:
        rawQ16.answer ??
        rawQ16.score ??
        7,

      score:
        rawQ16.score ??
        rawQ16.answer ??
        7,
    };
  }


  for (let id = 6; id <= 15; id += 1) {
    results[`q${id}`] =
      normalizeItem(
        rawResults[`q${id}`]
      );
  }

  if (
    context.rules?.serviceDeskAssignmentGroup ===
    QA_RESULTS.NA
  ) {
    results.q14 = {
      result: QA_RESULTS.NA,
      confidence: "HIGH",
      evidence:
        "Incident is classified as Service Desk.",
      reason:
        "Q14 is not applicable to Service Desk incidents.",
    };
  } else if (
    context.rules?.serviceDeskAssignmentGroup ===
    QA_RESULTS.YES
  ) {
    results.q14 = {
      result: QA_RESULTS.YES,
      confidence: "HIGH",
      evidence:
        "Incident is not classified as Service Desk.",
      reason:
        "Current QA rule marks Q14 as YES for non-Service Desk incidents.",
    };
  }

  if (context.rules?.kbAttached) {
    results.q12 = {
      result:
        context.rules.kbAttached,

      confidence:
        "HIGH",

      evidence:
        context.rules.kbAttached === QA_RESULTS.YES
          ? "A KB attachment was detected."
          : "No KB attachment was detected.",

      reason:
        "Q12 checks attachment presence only.",
    };
  }

  if (context.rules?.tagAttached) {
    results.q13 = {
      result:
        context.rules.tagAttached,

      confidence:
        "HIGH",

      evidence:
        context.rules.tagAttached === QA_RESULTS.YES
          ? "A tag was detected."
          : "No tag was detected.",

      reason:
        "Q13 checks tag presence only.",
    };
  }

  if (
    context.rules?.videoVerification?.applicable === false
  ) {
    results.q15 = {
      result: QA_RESULTS.NA,

      confidence: "HIGH",

      evidence:
        "No video-verification trigger was detected.",

      reason:
        "Q15 is not applicable.",
    };
  }

  const normalized = {
    version: QA_VERSION,

    metadata: {
      ...(context.metadata || {}),
      ...(source.metadata || {}),
    },

    results,

    q16: {
      score:
        clampScore(
          source.results?.q16?.score ??
          source.q16?.score
        ),

      confidence:
        normalizeConfidence(
          source.results?.q16?.confidence ||
          source.q16?.confidence
        ),

      reason:
        asText(
          source.results?.q16?.reason ||
          source.q16?.reason
        ),
    },

    q17: {
      strengths:
        asArray(
          source.q17?.strengths
        )
          .map(asText)
          .filter(Boolean),

      coaching:
        asArray(
          source.q17?.coaching
        )
          .map(asText)
          .filter(Boolean),

      otis:
        asArray(
          source.q17?.otis
        )
          .map(asText)
          .filter(Boolean),

      remarks:
        asText(
          source.q17?.remarks
        ),
    },
  };

  normalized.overall =
    calculateQAScore(normalized);

  return normalized;
}

export function getQACriteria() {
  return QA_CRITERIA.map(
    (criterion) => ({ ...criterion })
  );
}

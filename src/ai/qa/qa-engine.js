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

function q13Flatten(value) {
  return flattenText(value)
    .replace(/\s+/g, " ")
    .trim();
}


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

function q13TagsText(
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

function q13ShortDescription(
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


function qaHasKBArticle(incident = {}, context = {}) { return q13HasKBArticle(incident, context); }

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


function normalizeAgentIdentity(value = "") {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.,]+$/g, "");
}

export function validateQAAgentIdentity({
  expectedAgent = "",
  recordingAgent = "",
} = {}) {
  const expected = normalizeAgentIdentity(expectedAgent);
  const recording = normalizeAgentIdentity(recordingAgent);

  if (!expected || !recording) {
    return {
      status: "UNKNOWN",
      expectedAgent: expectedAgent || "",
      recordingAgent: recordingAgent || "",
      reason:
        !expected && !recording
          ? "Neither the ServiceNow assigned agent nor the recording agent could be determined."
          : !expected
            ? "ServiceNow Assigned To could not be determined."
            : "The recording did not reliably identify the agent.",
    };
  }

  if (expected === recording) {
    return {
      status: "MATCH",
      expectedAgent,
      recordingAgent,
      reason:
        "The ServiceNow Assigned To agent matches the agent identified in the recording.",
    };
  }

  return {
    status: "MISMATCH",
    expectedAgent,
    recordingAgent,
    reason:
      "The ServiceNow Assigned To agent does not match the agent identified in the recording.",
  };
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

    expectedAgent:
      getIncidentValue(
        incident,
        "assignedTo",
        "assigned_to"
      ) || "",

    // Keep legacy agentName for existing UI compatibility.
    // It represents the expected ServiceNow agent only.
    agentName:
      getIncidentValue(
        incident,
        "assignedTo",
        "assigned_to"
      ) || "Not available",

    recordingAgent:
      String(
        audio?.agentIdentity?.name ||
        ""
      ).trim(),

    agentIdentity:
      validateQAAgentIdentity({
        expectedAgent:
          getIncidentValue(
            incident,
            "assignedTo",
            "assigned_to"
          ) || "",

        recordingAgent:
          audio?.agentIdentity?.name ||
          "",
      }),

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
  fields = {},
  transcript = "",
  audio = {},
  kb = [],
  knowledge = [],
  workNotes = [],
  metadata = {},
  attachments = [],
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

  /*
   * =======================================================
   * QA_EVIDENCE_PIPELINE_FIX
   * =======================================================
   *
   * qa-evaluator.js supplies ServiceNow fields separately
   * through buildQAContext({ fields: ... }).
   *
   * Previously buildQAContext ignored that argument.
   *
   * Therefore:
   *   Configuration Item
   *   Short Description
   *   Caller
   *   Tags
   *   Category
   *   etc.
   *
   * could disappear before QA evaluation.
   *
   * Merge the separately collected fields into the incident
   * evidence before any QA extraction occurs.
   * =======================================================
   */

  const safeFields =
    fields &&
    typeof fields === "object"
      ? fields
      : {};

  const mergedIncident = {
    ...safeIncident,

    fields:
      Array.isArray(safeIncident.fields)
        ? safeIncident.fields
        : safeFields,

    fieldValues:
      safeIncident.fieldValues ||
      safeFields,

    formFields:
      safeIncident.formFields ||
      safeFields,

    incidentFields:
      safeIncident.incidentFields ||
      safeFields,

    data:
      safeIncident.data ||
      safeFields,
  };

  const shortDescription =
    qaExtractShortDescription(
      mergedIncident,
      {
        ...safeIncident,
        fields: safeFields,
      }
    );

  const tags =
    qaExtractTags(
      mergedIncident,
      {
        ...safeIncident,
        fields: safeFields,
      }
    );

  const configurationItem =
    getIncidentValue(
      mergedIncident,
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
      mergedIncident,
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
      mergedIncident,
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
      mergedIncident,
      transcript
    );

  /*
   * =======================================================
   * Q7 — NOTARYCAM DOCUMENTATION RULE
   * =======================================================
   *
   * NotaryCam incidents are a special QA scenario.
   *
   * If Configuration Item identifies NotaryCam:
   *
   *   Q7 = YES
   *   Work Notes are NOT mandatory
   *   Close Notes are the applicable documentation
   *
   * Do NOT allow the generic AI Q7 evaluator to fail this
   * scenario simply because Work Notes are empty.
   * =======================================================
   */

  const normalizedCI =
    asText(
      getIncidentValue(
        mergedIncident,
        "configurationItem",
        "configuration_item",
        "configItem",
        "cmdb_ci",
        "cmdbCi",
        "configurationitem",
        "ci"
      )
    ).toLowerCase();

  const isNotaryCamDuplicate =
    normalizedCI.includes("notarycam") ||
    normalizedCI.includes("notary cam");

  const q7NotaryCam =
    isNotaryCam
      ? {
          result: QA_RESULTS.YES,
          confidence: "HIGH",
          evidence:
            "Configuration Item is NotaryCam. " +
            "For NotaryCam calls, Work Notes are not mandatory; " +
            "Close Notes are the applicable incident documentation.",
          reason:
            "Q7 NotaryCam-specific documentation rule.",
        }
      : null;

  /*
   * Explicit KB evidence is authoritative.
   */
  const kbAttached =
    effectiveKB.length > 0 ||
    hasKB(safeIncident);

  const tagAttached =
    tags.length > 0 ||
    hasTag(safeIncident);

  console.log("========================================");
  console.log("QA EVIDENCE CONTEXT V5");
  console.log("Configuration Item:", normalizedCI);
  console.log("IS NOTARYCAM:", isNotaryCam);
  console.log(
    "Q7 DETERMINISTIC RESULT:",
    q7NotaryCam?.result || "NORMAL AI EVALUATION"
  );
  console.log(
    "Q7 WORK NOTES REQUIRED:",
    isNotaryCam ? false : true
  );
  console.log(
    "Q7 CLOSE NOTES APPLICABLE:",
    true
  );
  console.log("========================================");

  return {
    metadata:
      buildQAMetadata({
        incident: mergedIncident,
        audio,
        transcript,
      }),

    incident:
      mergedIncident,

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

    /*
     * Keep the original collected fields available to
     * downstream QA/export code.
     */
    fields:
      safeFields,

    /*
     * Deterministic NotaryCam Q7 result.
     *
     * null means normal AI Q7 evaluation remains active.
     */
    q7NotaryCam,

    rules: {
      q7NotaryCam:
        q7NotaryCam,

      isNotaryCam:
        isNotaryCam
          ? QA_RESULTS.YES
          : QA_RESULTS.NO,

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

export function buildQAEvaluationPrompt(context = {}) {
  const safe = {
    metadata: context.metadata || {},
    incident: context.incident || {},
    incidentEvidence:
      context.incidentEvidence || {},
    transcript: context.transcript || "",
    kb: context.kb || [],
    knowledge: context.knowledge || [],
    rules: context.rules || {},
    q7NotaryCam:
      context.q7NotaryCam || null,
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

Q7:

Evaluate ALL supplied incident evidence.

IMPORTANT DETERMINISTIC NOTARYCAM RULE:

If the supplied Configuration Item identifies NotaryCam,
Q7 MUST be YES.

For a NotaryCam incident:

- Work Notes are NOT mandatory.
- Close Notes are the applicable documentation.
- Do NOT fail Q7 because Work Notes are empty.
- Do NOT require a separate Work Notes entry.
- Do NOT override this rule based on generic documentation
  completeness logic.

For non-NotaryCam incidents, evaluate Q7 normally using
the supplied incident evidence.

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
use N/A rather than inventing a failure.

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

  /*
   * =========================================================
   * BUSINESS PENALTY SCORING
   * =========================================================
   *
   * Start at 100.
   *
   * Failed criteria deduct their defined business penalty.
   * YES      -> 0 penalty
   * N/A      -> 0 penalty
   * UNDETERMINED -> 0 penalty
   * NO       -> defined penalty
   *
   * Q15 is special:
   * NO = FATAL
   * YES / N/A / UNDETERMINED = no penalty
   *
   * Q16 remains completely independent.
   * =========================================================
   */

  const QA_PENALTIES = {
    q6: 5,   // Used call opening script?
    q7: 20,  // Created tickets and correctly documented?
    q8: 20,  // Correct resolution?
    q9: 20,  // Professional / efficient handling?
    q10: 5,  // Offered further assistance?
    q11: 5,  // Used call closing script?
    q12: 15, // Attached KB article?
    q13: 10, // Tags added?
    q14: 25, // Correct assignment group?
  };

  let score = 100;
  let fatal = false;

  const appliedPenalties = {};

  for (let id = 6; id <= 14; id += 1) {
    const key = `q${id}`;
    const item = results[key];

    if (!item || typeof item !== "object") {
      continue;
    }

    const normalized =
      normalizeResult(
        item.result ??
        item.answer ??
        "",
        QA_RESULTS.UNDETERMINED
      );

    if (normalized === QA_RESULTS.NO) {
      const penalty =
        QA_PENALTIES[key] || 0;

      score -= penalty;

      appliedPenalties[key] = penalty;
    }
  }

  /*
   * Q15 — VIDEO VERIFICATION
   *
   * If video verification is applicable and the
   * evaluator returns NO, the entire QA evaluation
   * becomes FATAL.
   */
  const q15Item = results.q15;

  if (
    q15Item &&
    typeof q15Item === "object"
  ) {
    const q15Result =
      normalizeResult(
        q15Item.result ??
        q15Item.answer ??
        "",
        QA_RESULTS.UNDETERMINED
      );

    if (q15Result === QA_RESULTS.NO) {
      fatal = true;
      score = 0;
      appliedPenalties.q15 = "FATAL";
    }
  }

  /*
   * Keep score safely inside the 0-100 range.
   */
  score =
    Math.max(
      0,
      Math.min(
        100,
        Math.round(score)
      )
    );

  let rating = "Not Evaluated";

  if (applicable > 0 || fatal) {
    if (fatal) {
      rating = "Fatal";
    } else if (score >= 90) {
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

    fatal,
    appliedPenalties,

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

  /*
   * =========================================================
   * Q7 — FINAL NOTARYCAM DETERMINISTIC ENFORCEMENT
   * =========================================================
   *
   * If the normalized Configuration Item is NotaryCam,
   * Gemini cannot override the company business rule.
   *
   * NotaryCam:
   *   Q7 = YES
   *   Work Notes are NOT mandatory
   *   Close Notes are applicable
   *
   * Other incidents remain AI evaluated.
   * =========================================================
   */

  const finalQ7IsNotaryCam =
    context?.rules?.isNotaryCam ===
      QA_RESULTS.YES ||
    context?.incidentEvidence?.isNotaryCam ===
      true ||
    context?.q7NotaryCam?.result ===
      QA_RESULTS.YES ||
    context?.rules?.q7NotaryCam?.result ===
      QA_RESULTS.YES;

  if (finalQ7IsNotaryCam) {

    results.q7 = {

      result:
        QA_RESULTS.YES,

      confidence:
        "HIGH",

      evidence:
        "Configuration Item is NotaryCam. " +
        "Work Notes are not mandatory for NotaryCam calls. " +
        "Close Notes are the applicable incident documentation.",

      reason:
        "Final Q7 result enforced by the deterministic NotaryCam business rule.",
    };

    console.log(
      "Q7 FINAL DETERMINISTIC OVERRIDE: YES"
    );
  }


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


  /*
   * Q13 must use normalized incident evidence.
   *
   * The raw ServiceNow object may expose:
   * - short description in fields[]
   * - configuration item under cmdb_ci
   * - tags in fields[] / labels / tags
   * - KB/knowledge in separate evidence collections
   *
   * Build a normalized Q13 incident object so the deterministic
   * scenario engine receives the evidence we already discovered.
   */
  const q13Evidence =
    context.incidentEvidence ||
    {};

  const q13Incident = {
    ...(context.incident || {}),

    shortDescription:
      q13Evidence.shortDescription ||
      context.incident?.shortDescription ||
      context.incident?.short_description ||
      "",

    short_description:
      q13Evidence.shortDescription ||
      context.incident?.short_description ||
      context.incident?.shortDescription ||
      "",

    configurationItem:
      q13Evidence.configurationItem ||
      context.incident?.configurationItem ||
      context.incident?.configuration_item ||
      context.incident?.cmdb_ci ||
      "",

    configuration_item:
      q13Evidence.configurationItem ||
      context.incident?.configuration_item ||
      context.incident?.configurationItem ||
      context.incident?.cmdb_ci ||
      "",

    cmdb_ci:
      q13Evidence.configurationItem ||
      context.incident?.cmdb_ci ||
      context.incident?.configurationItem ||
      "",

    caller:
      q13Evidence.caller ||
      context.incident?.caller ||
      context.incident?.callerName ||
      context.incident?.user ||
      "",

    tags:
      Array.isArray(q13Evidence.tags)
        ? q13Evidence.tags
        : context.incident?.tags || [],

    knowledge:
      Array.isArray(q13Evidence.knowledge)
        ? q13Evidence.knowledge
        : context.knowledge || context.kb || [],

    kb:
      Array.isArray(q13Evidence.kb)
        ? q13Evidence.kb
        : context.kb || context.knowledge || [],
  };

  console.log("========================================");
  console.log("Q13 FINAL NORMALIZED EVIDENCE");
  console.log("Q13 Short Description:", q13Incident.shortDescription);
  console.log("Q13 Configuration Item:", q13Incident.configurationItem);
  console.log("Q13 Tags:", q13Incident.tags);
  console.log("Q13 KB:", q13Incident.kb);
  console.log("Q13 Knowledge:", q13Incident.knowledge);
  console.log("Q13 Transcript:", context.transcript || "");
  console.log("========================================");

  const q13Scenario =
    evaluateQ13Scenario({
      incident:
        q13Incident,

      context: {
        ...context,

        incident:
          q13Incident,

        incidentEvidence:
          q13Evidence,
      },

      audioAnalysis:
        context.audioAnalysis ||
        {},
    });

  results.q13 =
    q13Scenario;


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

  // =========================================================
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
    (
      Array.isArray(context.incidentEvidence?.kb) &&
      context.incidentEvidence.kb.length > 0
    ) ||
    (
      Array.isArray(context.incidentEvidence?.knowledge) &&
      context.incidentEvidence.knowledge.length > 0
    ) ||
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

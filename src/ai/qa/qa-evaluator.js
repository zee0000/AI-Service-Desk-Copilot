// =========================================================
// AI CALL QA — EVALUATION ENGINE
// =========================================================
// Step 3
//
// Audio analysis
//      +
// Incident evidence
//      +
// KB / Tags / Assignment Group
//      +
// QA rules
//      ↓
// Gemini 2.5 Flash Lite
//      ↓
// Q1-Q17 structured evaluation
//
// This module is intentionally separate from the existing
// Incident AI and Chatbot engines.
// =========================================================

"use strict";

import {
  QA_RESULTS,
  QA_CRITERIA,
  VIDEO_VERIFICATION_TRIGGERS,
  buildQAContext,
  buildQAEvaluationPrompt,
  normalizeQAResult,
  calculateQAScore,
} from "./qa-engine.js";

const QA_MODEL =
  "google/gemini-2.5-flash-lite";

const OPENROUTER_URL =
  "https://openrouter.ai/api/v1/chat/completions";

// =========================================================
// OPENROUTER SETTINGS
// =========================================================

async function getSettings() {
  const settings =
    await chrome.storage.local.get([
      "openRouterApiKey",
    ]);

  if (!settings?.openRouterApiKey) {
    throw new Error(
      "OpenRouter API Key is missing. Configure it in Settings."
    );
  }

  return {
    apiKey: settings.openRouterApiKey,
  };
}

// =========================================================
// SAFE JSON CLEANUP
// =========================================================

function cleanJSON(value) {
  let result = String(value || "").trim();

  result = result
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const start =
    result.indexOf("{");

  const end =
    result.lastIndexOf("}");

  if (start >= 0 && end >= start) {
    result =
      result.substring(
        start,
        end + 1
      );
  }

  return result;
}

// =========================================================
// EXTRA QA RULES
// =========================================================

const QA_BUSINESS_RULES = `
=========================================================
QA BUSINESS RULES
=========================================================

Q1 — EVALUATION TYPE

Determine the interaction type from the incident/context
when available.

Possible values:

Call
Email Ticket
Chat

Do not invent the type.

---------------------------------------------------------

Q2 — AGENT NAME

Use the agent/assigned-to information from the incident.

Do not infer an agent name from unrelated text.

---------------------------------------------------------

Q3 — REGION

Use the region supplied by the incident/context.

Expected values may include:

PK
IN
CR

Do not invent a region.

---------------------------------------------------------

Q4 — CALL REFERENCE

For a call evaluation, use the supplied audio/file reference
when available.

If a reliable reference cannot be identified, return
UNDETERMINED.

Do not invent a reference number.

---------------------------------------------------------

Q5 — TICKET NUMBER

Use the incident number.

If no ticket/interaction number exists, return N/A according
to the QA form rule.

---------------------------------------------------------

Q6 — CALL OPENING

Determine whether the agent used an appropriate opening.

The expected opening is based on the QA form:

"Thank you for contacting/calling customer care."

Do not require exact word-for-word matching if the wording
is clearly equivalent and professionally appropriate.

---------------------------------------------------------

Q7 — DOCUMENTATION

Evaluate the incident together with the call.

Check whether the ticket contains appropriate:

- user/caller
- short description
- detailed description
- category
- category type/subcategory where available
- configuration item
- work notes
- relevant documentation

Do not mark NO merely because an optional field is absent.

Judge against the evidence available for the incident.

---------------------------------------------------------

Q8 — CORRECT RESOLUTION

This is a critical rule.

A correct resolution does NOT always mean that the first agent
personally fixed the issue.

A YES may be appropriate when the agent:

- correctly resolved the issue;
- correctly diagnosed the issue;
- correctly performed the required troubleshooting;
- correctly transferred/escalated the issue;
- routed the issue to the appropriate next team;
- provided the appropriate next action;
- correctly followed a relevant KB procedure.

If escalation/transfer was necessary and the agent correctly
handled it, that can constitute a correct resolution.

Use the attached KB when available.

Evaluate whether the KB actually supports the action taken.

Do NOT reject a resolution merely because the KB title differs
from the incident wording.

Compare:

- customer's actual problem;
- actions performed;
- technical outcome;
- escalation/transfer;
- KB instructions;
- incident notes.

A KB is relevant when its actual instructions/content support
the action or resolution performed during the interaction.

---------------------------------------------------------

Q9 — PROFESSIONAL HANDLING

Evaluate actual conversational behavior.

Check:

- politeness;
- listening;
- interruptions;
- clarity;
- respect;
- customer handling;
- appropriate hold procedure;
- remote-session privacy instruction;
- professional communication.

IMPORTANT:

Do NOT classify the agent as rude merely because:

- voice pitch is high;
- voice is loud;
- voice is energetic;
- voice is fast;
- accent is strong;
- speaking style is expressive.

Voice characteristics alone are NOT evidence of poor
professionalism.

Use actual words and interaction behavior.

---------------------------------------------------------

Q10 — FURTHER ASSISTANCE

Determine whether the agent offered further assistance.

Equivalent professional wording is acceptable.

---------------------------------------------------------

Q11 — CALL CLOSING

Determine whether the agent used an appropriate closing.

Expected QA wording:

"Thank you for contacting customer care."

Equivalent professional closing wording may be accepted
when it clearly satisfies the intent.

---------------------------------------------------------

Q12 — KB ATTACHED

This question primarily asks whether a KB article was attached
to the incident.

YES = KB is attached.

NO = no KB is attached.

N/A only when the interaction type/rules make this question
not applicable.

IMPORTANT:

Do not mark Q12 NO merely because the attached KB appears
irrelevant.

KB relevance is separately considered when evaluating Q8
and feedback.

---------------------------------------------------------

Q13 — TAGS

Tags are conditional.

Possible tags from the QA form include:

- SS Resolved
- AD Resolved
- No CI Available
- Unable To Transfer NC L2

Do NOT assume every incident requires a tag.

If the incident type/process does not require a tag,
return N/A.

If a tag is required, verify whether the appropriate tag
was actually attached.

Do not invent a tag requirement.

---------------------------------------------------------

Q14 — ASSIGNMENT GROUP

If the assignment group is Service Desk:

N/A

For non-Service Desk handling:

verify whether the incident was routed to the correct
assignment group based on the issue and available evidence.

Do not mark YES/NO without evidence.

---------------------------------------------------------

Q15 — VIDEO VERIFICATION

Video verification is mandatory before:

1. AD password reset
2. MFA reset through Azure portal
3. Providing sysadmin password

First determine whether one of these actions actually occurred
or was requested.

If none occurred:

N/A

If one occurred:

YES only when evidence shows video verification was performed.

NO when the required verification was not performed.

Do not infer video verification simply because a password reset
occurred.

---------------------------------------------------------

Q16 — CUSTOMER RECOMMENDATION SCORE

Use a 1-10 score.

Use professional judgment based on the complete interaction.

Guidance:

1-3 = very poor experience
4-5 = poor/below expectations
6 = acceptable but with notable weaknesses
7 = good/average positive experience
8 = very good
9 = excellent
10 = exceptional

Do not automatically give 10 to a technically correct call.

Consider the complete customer experience.

---------------------------------------------------------

Q17 — FEEDBACK

Provide useful human-readable feedback.

Separate:

- strengths
- coaching opportunities
- OTIs
- remarks

Feedback must be evidence-based.

Do not criticize voice pitch, accent, volume, or speaking style
unless actual behavior supports a customer-service concern.

=========================================================
EVIDENCE RULE
=========================================================

Every YES/NO decision must include concise evidence.

If evidence is insufficient:

use UNABLE_TO_DETERMINE instead of inventing facts.

=========================================================
`;


// =========================================================
// BUILD FINAL PROMPT
// =========================================================

function buildFinalQAPrompt({
  context,
  audioAnalysis,
}) {
  const basePrompt =
    buildQAEvaluationPrompt(
      context
    );

  return `
You are the final QA evaluator for an enterprise IT Service Desk.

You must evaluate the supplied interaction according to the
company QA Evaluation Form and the business rules below.

${QA_BUSINESS_RULES}

=========================================================
INCIDENT / QA CONTEXT
=========================================================

${JSON.stringify(
  context,
  null,
  2
)}

=========================================================
CALL AUDIO ANALYSIS
=========================================================

${JSON.stringify(
  audioAnalysis || {},
  null,
  2
)}

=========================================================
EXISTING QA ENGINE INSTRUCTIONS
=========================================================

${basePrompt}

=========================================================
OUTPUT REQUIREMENT
=========================================================

Return ONLY valid JSON.

Use this structure:

{
  "q1": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q2": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q3": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q4": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q5": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q6": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q7": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q8": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q9": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q10": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q11": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q12": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q13": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q14": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q15": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q16": {
    "answer": 0,
    "evidence": "",
    "confidence": ""
  },

  "q17": {
    "strengths": [],
    "coaching": [],
    "otis": [],
    "remarks": ""
  },

  "overall": {
    "score": 0,
    "maxScore": 0,
    "percentage": 0,
    "rating": "",
    "summary": ""
  }
}

Allowed binary answers:

YES
NO
N/A
UNABLE_TO_DETERMINE

Do not use other values for binary questions.

For Q16 use an integer from 1 to 10.

Do not include Markdown.
Do not include commentary outside JSON.
`;
}

// =========================================================
// NORMALIZE ANSWERS
// =========================================================

function normalizeAnswer(value) {
  const answer =
    String(value || "")
      .trim()
      .toUpperCase();

  if (
    answer === "YES" ||
    answer === "NO" ||
    answer === "N/A" ||
    answer === "UNABLE_TO_DETERMINE"
  ) {
    return answer;
  }

  return QA_RESULTS.UNDETERMINED;
}

// =========================================================
// EVALUATE QA
// =========================================================

export async function evaluateQA({
  incidentContext = {},
  audioAnalysis = {},
} = {}) {
  if (!audioAnalysis) {
    throw new Error(
      "Audio analysis is required before QA evaluation."
    );
  }

  console.log(
    "========================================"
  );

  console.log(
    "QA STEP 3 — FINAL EVALUATION"
  );

  console.log(
    "Incident Context:",
    incidentContext
  );

  console.log(
    "Audio Analysis:",
    audioAnalysis
  );

  console.log(
    "========================================"
  );

  // =========================================================
  // QA INCIDENT EVIDENCE HANDOFF
  // =========================================================
  //
  // ServiceNow evidence can be split between:
  //   incidentContext
  //   incidentContext.incident
  //   incidentContext.fields
  //   incidentContext.metadata
  //   incidentContext.attachments
  //
  // The QA engine needs one normalized incident object so
  // short description, configuration item, caller, tags and
  // other evidence are not lost during the handoff.
  //
  // Do NOT change QA scoring rules here.
  // =========================================================

  const rawIncident =
    incidentContext?.incident &&
    typeof incidentContext.incident === "object"
      ? incidentContext.incident
      : {};

  const qaIncident = {
    ...(incidentContext || {}),
    ...rawIncident,

    fields:
      rawIncident?.fields ||
      incidentContext?.fields ||
      [],

    fieldValues:
      rawIncident?.fieldValues ||
      incidentContext?.fieldValues ||
      [],

    metadata:
      rawIncident?.metadata ||
      incidentContext?.metadata ||
      {},

    attachments:
      rawIncident?.attachments ||
      incidentContext?.attachments ||
      [],

    knowledge:
      rawIncident?.knowledge ||
      incidentContext?.knowledge ||
      [],

    kb:
      rawIncident?.kb ||
      incidentContext?.kb ||
      incidentContext?.knowledge ||
      [],
  };

  console.log("========================================");
  console.log("QA INCIDENT HANDOFF");
  console.log("Short Description:", qaIncident.shortDescription);
  console.log("Short Description (SN):", qaIncident.short_description);
  console.log("Configuration Item:", qaIncident.configurationItem);
  console.log("Configuration Item (SN):", qaIncident.configuration_item);
  console.log("CMDB CI:", qaIncident.cmdb_ci);
  console.log("Caller:", qaIncident.caller);
  console.log("Tags:", qaIncident.tags);
  console.log("Knowledge:", qaIncident.knowledge);
  console.log("KB:", qaIncident.kb);
  console.log("Fields:", qaIncident.fields);
  console.log("========================================");

  // Use the existing QA engine's context builder.
  const qaContext =
    buildQAContext({
      incident:
        qaIncident,

      fields:
        incidentContext?.fields ||
        {},

      metadata:
        incidentContext?.metadata ||
        {},

      timeline:
        incidentContext?.timeline ||
        [],

      workNotes:
        incidentContext?.workNotes ||
        [],

      communications:
        incidentContext?.communications ||
        [],

      fieldChanges:
        incidentContext?.fieldChanges ||
        [],

      /*
       * QA engine expects the KB evidence under "kb".
       * The sidepanel collects it as "knowledge".
       *
       * Preserve both representations so existing code remains
       * compatible while the QA prompt receives the actual KB.
       */
      kb:
        incidentContext?.kb ||
        incidentContext?.knowledge ||
        [],

      knowledge:
        incidentContext?.knowledge ||
        incidentContext?.kb ||
        [],

      attachments:
        incidentContext?.attachments ||
        [],

      audio: {
        fileName:
          audioAnalysis?.fileName ||
          "",

        referenceNumber:
          audioAnalysis?.callReference ||
          "",

        callReference:
          audioAnalysis?.callReference ||
          "",

        agentIdentity:
          audioAnalysis?.agentIdentity &&
          typeof audioAnalysis.agentIdentity === "object"
            ? {
                name:
                  audioAnalysis.agentIdentity.name ||
                  "",

                confidence:
                  audioAnalysis.agentIdentity.confidence ||
                  "UNDETERMINED",

                evidence:
                  audioAnalysis.agentIdentity.evidence ||
                  "",

                source:
                  audioAnalysis.agentIdentity.source ||
                  "not_identified",
              }
            : {
                name: "",
                confidence: "UNDETERMINED",
                evidence: "",
                source: "not_identified",
              },
      },

      transcript:
        audioAnalysis?.transcript ||
        "",
    });

  console.log("========================================");
  console.log("QA AGENT IDENTITY HANDOFF");
  console.log(
    "Expected Agent:",
    qaContext?.incident?.assignedTo ||
    qaContext?.incident?.assigned_to ||
    ""
  );
  console.log(
    "Recording Agent:",
    qaContext?.audio?.agentIdentity?.name ||
    ""
  );
  console.log(
    "Recording Agent Confidence:",
    qaContext?.audio?.agentIdentity?.confidence ||
    "UNDETERMINED"
  );
  console.log(
    "Recording Agent Evidence:",
    qaContext?.audio?.agentIdentity?.evidence ||
    ""
  );
  console.log("========================================");

  // =========================================================
  // QA CONTEXT HANDOFF DIAGNOSTIC
  // =========================================================

  console.log("========================================");
  console.log("QA CONTEXT BEFORE AI EVALUATION");
  console.log("qaContext.incident:", qaContext?.incident);
  console.log("qaContext.incidentEvidence:", qaContext?.incidentEvidence);
  console.log("qaContext.shortDescription:", qaContext?.incidentEvidence?.shortDescription);
  console.log("qaContext.configurationItem:", qaContext?.incidentEvidence?.configurationItem);
  console.log("qaContext.caller:", qaContext?.incidentEvidence?.caller);
  console.log("qaContext.tags:", qaContext?.incidentEvidence?.tags);
  console.log("qaContext.knowledge:", qaContext?.knowledge);
  console.log("qaContext.kb:", qaContext?.kb);
  console.log("qaContext.transcript:", qaContext?.transcript);
  console.log("audioAnalysis.transcript:", audioAnalysis?.transcript);
  console.log("qaContext.rules:", qaContext?.rules);
  console.log("========================================");

  const prompt =
    buildFinalQAPrompt({
      context: qaContext,
      audioAnalysis,
    });

  const {
    apiKey,
  } = await getSettings();

  const response =
    await fetch(
      OPENROUTER_URL,
      {
        method: "POST",

        headers: {
          Authorization:
            `Bearer ${apiKey}`,

          "Content-Type":
            "application/json",

          "HTTP-Referer":
            "https://github.com",

          "X-Title":
            "AI Service Desk Copilot - QA",
        },

        body: JSON.stringify({
          model:
            QA_MODEL,

          temperature:
            0.1,

          max_tokens:
            10000,

          messages: [
            {
              role: "system",
              content:
                "You are an enterprise IT Service Desk QA evaluator. Use only supplied evidence. Never fabricate evidence."
            },

            {
              role: "user",
              content:
                prompt,
            },
          ],
        }),
      }
    );

  const json =
    await response.json();

  if (!response.ok) {
    throw new Error(
      json?.error?.message ||
      json?.message ||
      `QA evaluation failed (${response.status}).`
    );
  }

  const raw =
    json?.choices?.[0]?.message?.content ||
    "";

  if (!raw) {
    throw new Error(
      "QA evaluation returned an empty response."
    );
  }

  let parsed;

  try {
    parsed =
      JSON.parse(
        cleanJSON(raw)
      );
  } catch (error) {
    console.error(
      "QA JSON parsing failed:",
      raw
    );

    throw new Error(
      "Gemini returned an invalid QA JSON response."
    );
  }

  // =========================================================
  // QA NORMALIZATION DIAGNOSTICS
  // =========================================================

  console.log("========================================");
  console.log("QA DIAGNOSTIC — RAW GEMINI RESULT");
  console.log("Raw parsed object:", parsed);
  console.log(
    "Raw result keys:",
    parsed?.results
      ? Object.keys(parsed.results)
      : []
  );

  for (const id of Array.from(
    { length: 10 },
    (_, index) => index + 6
  )) {
    const key = `q${id}`;

    console.log(
      `RAW ${key}:`,
      parsed?.results?.[key]
    );
  }

  console.log(
    "RAW Q16:",
    parsed?.results?.q16 ||
    parsed?.q16
  );

  console.log("========================================");

  // Normalize through the existing QA engine.
  const normalized =
    normalizeQAResult(
      parsed,
      {
        ...qaContext,
        audioAnalysis,
      }
    );

  // =========================================================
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

  // =========================================================
  // QA NORMALIZATION RESULT DIAGNOSTICS
  // =========================================================

  console.log("========================================");
  console.log("QA DIAGNOSTIC — NORMALIZED RESULT");

  for (const id of Array.from(
    { length: 10 },
    (_, index) => index + 6
  )) {
    const key = `q${id}`;

    console.log(
      `NORMALIZED ${key}:`,
      normalized?.results?.[key]
    );
  }

  console.log(
    "NORMALIZED Q16:",
    normalized?.q16
  );

  console.log("========================================");

  // Safety normalization for Q1-Q16.
  for (
    let i = 1;
    i <= 15;
    i++
  ) {
    const key =
      `q${i}`;

    if (
      normalized[key] &&
      typeof normalized[key] === "object"
    ) {
      normalized[key].answer =
        normalizeAnswer(
          normalized[key].answer
        );
    }
  }

  // Q16 is always 1-10.
  if (normalized.q16) {
    let score =
      Number(
        normalized.q16.answer
      );

    if (!Number.isFinite(score)) {
      score = 7;
    }

    score =
      Math.max(
        1,
        Math.min(
          10,
          Math.round(score)
        )
      );

    normalized.q16.answer =
      score;
  }

  normalized.overall =
    calculateQAScore(
      normalized
    );

  normalized.meta = {
    model:
      QA_MODEL,

    version:
      "3.0",

    evaluatedAt:
      new Date().toISOString(),

    evidenceSources: [
      "incident",
      "audio",
      "workNotes",
      "timeline",
      "communications",
      "knowledge",
      "attachments",
      "fieldChanges",
    ],
  };

  console.log(
    "========================================"
  );

  console.log(
    "QA FINAL RESULT"
  );

  console.log(
    normalized
  );

  console.log(
    "========================================"
  );

  return normalized;
}

export function getQAEvaluatorModel() {
  return QA_MODEL;
}

export function getQACriteriaForEvaluation() {
  return QA_CRITERIA.map(
    criterion => ({
      ...criterion,
    })
  );
}

export function getVideoVerificationTriggers() {
  return VIDEO_VERIFICATION_TRIGGERS.map(
    trigger => ({
      ...trigger,
      patterns: [],
    })
  );
}

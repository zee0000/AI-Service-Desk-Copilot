// =========================================
// AI INCIDENT REPORT ENGINE
// =========================================

import { buildIncidentReportPrompt } from "./report-prompt.js";

// =========================================
// REPORT STATUS VALUES
// =========================================

const VALID_CONFIDENCE = new Set([
  "HIGH",
  "MEDIUM",
  "LOW",
  "NOT_ESTABLISHED",
]);

// =========================================
// SAFE JSON PARSER
// =========================================

function parseReportJSON(response) {
  if (!response) {
    throw new Error(
      "AI returned an empty incident report."
    );
  }

  let text = String(response).trim();

  // Remove accidental Markdown fences.
  text = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  // First attempt: direct JSON.
  try {
    return JSON.parse(text);
  } catch {
    // Continue with recovery below.
  }

  // Try to locate the JSON object.
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");

  if (
    firstBrace !== -1 &&
    lastBrace > firstBrace
  ) {
    const possibleJSON =
      text.substring(
        firstBrace,
        lastBrace + 1
      );

    try {
      return JSON.parse(possibleJSON);
    } catch {
      // Continue to final error.
    }
  }

  throw new Error(
    "AI returned an invalid incident report format."
  );
}

// =========================================
// SAFE ARRAY
// =========================================

function safeArray(value) {
  return Array.isArray(value)
    ? value
    : [];
}

// =========================================
// SAFE STRING
// =========================================

function safeString(value) {
  if (
    value === null ||
    value === undefined
  ) {
    return "";
  }

  return String(value).trim();
}

// =========================================
// NORMALIZE CONFIDENCE
// =========================================

function normalizeConfidence(value) {
  const confidence =
    safeString(value).toUpperCase();

  return VALID_CONFIDENCE.has(confidence)
    ? confidence
    : "NOT_ESTABLISHED";
}

// =========================================
// NORMALIZE REPORT
// =========================================

function normalizeReport(report) {
  const metadata =
    report?.metadata || {};

  const incidentOverview =
    report?.incidentOverview || {};

  const statusAssessment =
    report?.statusAssessment || {};

  const investigation =
    report?.investigation || {};

  const customerCommunication =
    report?.customerCommunication || {};

  const rootCause =
    report?.rootCause || {};

  const resolutionAnalysis =
    report?.resolutionAnalysis || {};

  return {

    // =====================================
    // METADATA
    // =====================================

    metadata: {

      incidentNumber:
        safeString(
          metadata.incidentNumber
        ),

      shortDescription:
        safeString(
          metadata.shortDescription
        ),

      status:
        safeString(
          metadata.status
        ),

      priority:
        safeString(
          metadata.priority
        ),

      impact:
        safeString(
          metadata.impact
        ),

      urgency:
        safeString(
          metadata.urgency
        ),

      category:
        safeString(
          metadata.category
        ),

      subcategory:
        safeString(
          metadata.subcategory
        ),

      assignmentGroup:
        safeString(
          metadata.assignmentGroup
        ),

      assignedTo:
        safeString(
          metadata.assignedTo
        ),

      caller:
        safeString(
          metadata.caller
        ),

      affectedService:
        safeString(
          metadata.affectedService
        ),

      configurationItem:
        safeString(
          metadata.configurationItem
        ),

    },

    // =====================================
    // EXECUTIVE SUMMARY
    // =====================================

    executiveSummary:
      safeString(
        report?.executiveSummary
      ),

    // =====================================
    // INCIDENT OVERVIEW
    // =====================================

    incidentOverview: {

      reportedProblem:
        safeString(
          incidentOverview.reportedProblem
        ),

      businessImpact:
        safeString(
          incidentOverview.businessImpact
        ),

      affectedUsers:
        safeArray(
          incidentOverview.affectedUsers
        ),

      affectedServices:
        safeArray(
          incidentOverview.affectedServices
        ),

      currentSituation:
        safeString(
          incidentOverview.currentSituation
        ),

    },

    // =====================================
    // STATUS ASSESSMENT
    // =====================================

    statusAssessment: {

      status:
        safeString(
          statusAssessment.status
        ),

      reason:
        safeString(
          statusAssessment.reason
        ),

      confidence:
        normalizeConfidence(
          statusAssessment.confidence
        ),

    },

    // =====================================
    // INVESTIGATION
    // =====================================

    investigation: {

      symptoms:
        safeArray(
          investigation.symptoms
        ),

      troubleshootingPerformed:
        safeArray(
          investigation.troubleshootingPerformed
        ),

      technicalFindings:
        safeArray(
          investigation.technicalFindings
        ),

      importantEvents:
        safeArray(
          investigation.importantEvents
        ),

      analysis:
        safeString(
          investigation.analysis
        ),

    },

    // =====================================
    // TIMELINE
    // =====================================

    timeline:
      safeArray(
        report?.timeline
      ).map((item) => ({

        date:
          safeString(
            item?.date
          ),

        event:
          safeString(
            item?.event
          ),

        source:
          safeString(
            item?.source
          ),

        confidence:
          normalizeConfidence(
            item?.confidence
          ),

      })),

    // =====================================
    // CUSTOMER COMMUNICATION
    // =====================================

    customerCommunication: {

      summary:
        safeString(
          customerCommunication.summary
        ),

      keyCommunications:
        safeArray(
          customerCommunication.keyCommunications
        ),

      customerImpact:
        safeString(
          customerCommunication.customerImpact
        ),

      outstandingRequests:
        safeArray(
          customerCommunication.outstandingRequests
        ),

    },

    // =====================================
    // ATTACHMENT INTELLIGENCE
    // =====================================

    attachmentIntelligence:
      safeArray(
        report?.attachmentIntelligence
      ).map((item) => ({

        fileName:
          safeString(
            item?.fileName
          ),

        type:
          safeString(
            item?.type
          ),

        summary:
          safeString(
            item?.summary
          ),

        importantFindings:
          safeArray(
            item?.importantFindings
          ),

        incidentRelevance:
          safeString(
            item?.incidentRelevance
          ),

        confidence:
          normalizeConfidence(
            item?.confidence
          ),

      })),

    // =====================================
    // ROOT CAUSE
    // =====================================

    rootCause: {

      confirmed:
        safeArray(
          rootCause.confirmed
        ),

      likely:
        safeArray(
          rootCause.likely
        ),

      contributingFactors:
        safeArray(
          rootCause.contributingFactors
        ),

      unknowns:
        safeArray(
          rootCause.unknowns
        ),

      overallAssessment:
        safeString(
          rootCause.overallAssessment
        ),

      confidence:
        normalizeConfidence(
          rootCause.confidence
        ),

    },

    // =====================================
    // RESOLUTION
    // =====================================

    resolutionAnalysis: {

      summary:
        safeString(
          resolutionAnalysis.summary
        ),

      actionsPerformed:
        safeArray(
          resolutionAnalysis.actionsPerformed
        ),

      verification:
        safeString(
          resolutionAnalysis.verification
        ),

      customerConfirmation:
        safeString(
          resolutionAnalysis.customerConfirmation
        ),

      remainingRisk:
        safeString(
          resolutionAnalysis.remainingRisk
        ),

      confidence:
        normalizeConfidence(
          resolutionAnalysis.confidence
        ),

    },

    // =====================================
    // OUTSTANDING ACTIONS
    // =====================================

    outstandingActions:
      safeArray(
        report?.outstandingActions
      ).map((item) => ({

        action:
          safeString(
            item?.action
          ),

        reason:
          safeString(
            item?.reason
          ),

        priority:
          safeString(
            item?.priority
          ),

      })),

    // =====================================
    // RECOMMENDATIONS
    // =====================================

    recommendations:
      safeArray(
        report?.recommendations
      ).map((item) => ({

        recommendation:
          safeString(
            item?.recommendation
          ),

        reason:
          safeString(
            item?.reason
          ),

        priority:
          safeString(
            item?.priority
          ),

      })),

    // =====================================
    // EVIDENCE MATRIX
    // =====================================

    evidenceMatrix:
      safeArray(
        report?.evidenceMatrix
      ).map((item) => ({

        finding:
          safeString(
            item?.finding
          ),

        evidenceSources:
          safeArray(
            item?.evidenceSources
          ),

        evidence:
          safeString(
            item?.evidence
          ),

        confidence:
          normalizeConfidence(
            item?.confidence
          ),

      })),

  };
}

// =========================================
// OPENROUTER REQUEST
// =========================================

async function requestReportFromAI(
  prompt
) {

  const settings =
    await chrome.storage.local.get([
      "openRouterApiKey",
      "openRouterModel",
    ]);

  const apiKey =
    settings.openRouterApiKey;

  if (!apiKey) {
    throw new Error(
      "OpenRouter API Key is missing."
    );
  }

  const model =
    settings.openRouterModel ||
    "openai/gpt-oss-20b:free";

  const response =
    await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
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
            "AI Service Desk Copilot",
        },

        body: JSON.stringify({

          model,

          temperature: 0.15,

          max_tokens: 7000,

          messages: [

            {
              role: "system",

              content:
                "You are an enterprise incident investigation and reporting AI. Return only valid JSON when requested. Never fabricate evidence.",
            },

            {
              role: "user",

              content: prompt,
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
      "OpenRouter report request failed."
    );
  }

  return (
    json?.choices?.[0]?.message?.content ||
    ""
  );
}

// =========================================
// GENERATE INCIDENT REPORT
// =========================================

export async function generateIncidentReportAI(
  incidentContext = {}
) {

  console.log(
    "========================================="
  );

  console.log(
    "AI INCIDENT REPORT ENGINE"
  );

  console.log(
    "INCIDENT CONTEXT:",
    incidentContext
  );

  const prompt =
    buildIncidentReportPrompt(
      incidentContext
    );

  console.log(
    "REPORT PROMPT GENERATED"
  );

  const response =
    await requestReportFromAI(
      prompt
    );

  console.log(
    "REPORT AI RAW RESPONSE:",
    response
  );

  const parsed =
    parseReportJSON(
      response
    );

  const report =
    normalizeReport(
      parsed
    );

  console.log(
    "NORMALIZED INCIDENT REPORT:",
    report
  );

  console.log(
    "========================================="
  );

  return report;
}
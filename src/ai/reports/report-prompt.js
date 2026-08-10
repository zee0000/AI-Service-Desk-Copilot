
// =========================================
// AI INCIDENT REPORT PROMPT
// =========================================

export function buildIncidentReportPrompt(
  incidentContext = {}
) {

  const {
    fields = [],
    timeline = [],
    workNotes = [],
    emails = [],
    fieldChanges = [],
    attachments = [],
    knowledge = [],
  } = incidentContext || {};

  // =========================================
  // SAFE FORMATTER
  // =========================================

  const safe = (value) => {

    if (
      value === null ||
      value === undefined
    ) {
      return "";
    }

    if (typeof value === "string") {
      return value.trim();
    }

    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }

  };

  // =========================================
  // INCIDENT FIELDS
  // =========================================

  const formattedFields =
    Array.isArray(fields)

      ? fields
          .map((field) => {

            const name =
              field?.name ||
              field?.label ||
              field?.id ||
              "Unknown Field";

            const value =
              safe(field?.value);

            if (!value) {
              return "";
            }

            return `${name}: ${value}`;

          })
          .filter(Boolean)
          .join("\n")

      : "";

  // =========================================
  // TIMELINE
  // =========================================

  const formattedTimeline =
    Array.isArray(timeline)

      ? timeline
          .map((item, index) => {

            return `
TIMELINE EVENT ${index + 1}

Date:
${safe(item?.date)}

Type:
${safe(item?.type)}

Author:
${safe(item?.author)}

Content:
${safe(
  item?.content ||
  item?.body ||
  item?.value
)}
`;

          })
          .join("\n")

      : "";

  // =========================================
  // WORK NOTES
  // =========================================

  const formattedWorkNotes =
    Array.isArray(workNotes)

      ? workNotes
          .map((note, index) => {

            return `
WORK NOTE ${index + 1}

Date:
${safe(note?.date)}

Author:
${safe(note?.author)}

Content:
${safe(
  note?.body ||
  note?.content ||
  note?.value
)}
`;

          })
          .join("\n")

      : "";

  // =========================================
  // EMAILS
  // =========================================

  const formattedEmails =
    Array.isArray(emails)

      ? emails
          .map((email, index) => {

            return `
EMAIL ${index + 1}

Date:
${safe(email?.date)}

Type:
${safe(email?.type)}

Subject:
${safe(email?.subject)}

From:
${safe(email?.from)}

To:
${safe(email?.to)}

CC:
${safe(email?.cc)}

Body:
${safe(email?.body)}
`;

          })
          .join("\n")

      : "";

  // =========================================
  // FIELD CHANGES
  // =========================================

  const formattedFieldChanges =
    Array.isArray(fieldChanges)

      ? fieldChanges
          .map((change, index) => {

            const changes =
              Array.isArray(change?.fields)

                ? change.fields
                    .map((item) => {

                      if (
                        item?.oldValue !== undefined ||
                        item?.newValue !== undefined
                      ) {

                        return `
Field:
${safe(item?.field)}

Old Value:
${safe(item?.oldValue)}

New Value:
${safe(item?.newValue)}
`;

                      }

                      return `
Field:
${safe(item?.field)}

Value:
${safe(item?.value)}
`;

                    })
                    .join("\n")

                : "";

            return `
FIELD CHANGE ${index + 1}

Date:
${safe(change?.date)}

Author:
${safe(change?.author)}

Changes:
${changes}
`;

          })
          .join("\n")

      : "";

  // =========================================
  // ATTACHMENTS
  // =========================================

  const formattedAttachments =
    Array.isArray(attachments)

      ? attachments
          .map((attachment, index) => {

            return `
ATTACHMENT ${index + 1}

File Name:
${safe(
  attachment?.fileName ||
  attachment?.name ||
  attachment?.filename ||
  attachment?.metadata?.fileName
)}

Type:
${safe(
  attachment?.type ||
  attachment?.mimeType
)}

Extracted Content:
${safe(
  attachment?.content ||
  attachment?.parsed?.content ||
  attachment?.download?.content
)}

AI Summary:
${safe(
  attachment?.aiAnalysis ||
  attachment?.analysis ||
  attachment?.summary
)}

Important Findings:
${safe(
  attachment?.importantFindings
)}

Incident Relevance:
${safe(
  attachment?.incidentRelevance
)}

Confidence:
${safe(
  attachment?.confidence
)}
`;

          })
          .join("\n")

      : "";

  // =========================================
  // KNOWLEDGE
  // =========================================

  const formattedKnowledge =
    Array.isArray(knowledge)

      ? knowledge
          .map((item, index) => {

            return `
KNOWLEDGE ITEM ${index + 1}

Title:
${safe(
  item?.title ||
  item?.name
)}

Content:
${safe(
  item?.content ||
  item?.body ||
  item?.value
)}
`;

          })
          .join("\n")

      : "";

  // =========================================
  // FINAL PROMPT
  // =========================================

  return `
You are an enterprise ServiceNow Incident Investigation
and Reporting AI.

You are responsible for creating a COMPLETE,
PROFESSIONAL, EVIDENCE-BASED incident investigation report.

This report will be displayed to Service Desk engineers,
Incident Managers, technical teams and management.

Your job is NOT to simply extract or repeat incident fields.

You must analyze the complete incident story by correlating:

1. Incident fields
2. Activity timeline
3. Work Notes
4. Email communications
5. Field changes
6. Attached documents
7. Extracted attachment content
8. Attachment AI analysis
9. Knowledge information

The goal is to understand:

- What happened
- What was originally reported
- Who or what was affected
- How the incident developed
- What troubleshooting was performed
- What engineers discovered
- What changed during investigation
- What communications occurred
- What evidence exists in attachments
- What is confirmed
- What is only an inference
- What the current situation is
- Whether the incident appears resolved
- Whether customer confirmation exists
- What risks or actions remain

==================================================
INCIDENT FIELDS
==================================================

${formattedFields || "No incident fields available."}

==================================================
ACTIVITY TIMELINE
==================================================

${formattedTimeline || "No timeline information available."}

==================================================
WORK NOTES
==================================================

${formattedWorkNotes || "No Work Notes available."}

==================================================
EMAIL COMMUNICATIONS
==================================================

${formattedEmails || "No email communications available."}

==================================================
FIELD CHANGES
==================================================

${formattedFieldChanges || "No field changes available."}

==================================================
ATTACHMENT INTELLIGENCE
==================================================

${formattedAttachments || "No attachment information available."}

==================================================
KNOWLEDGE
==================================================

${formattedKnowledge || "No knowledge information available."}

==================================================
ANALYSIS RULES
==================================================

1. Analyze the complete incident rather than merely
   repeating extracted fields.

2. Build a coherent incident story.

3. Use chronology whenever dates are available.

4. Give appropriate weight to the latest relevant evidence.

5. Work Notes and Activity Timeline are particularly
   important for understanding technical investigation.

6. Emails are important for understanding customer,
   stakeholder and communication impact.

7. Field Changes are important for understanding how
   the incident evolved.

8. Attachments must be analyzed when their extracted
   content or AI analysis is available.

9. Always preserve attachment filenames when using
   attachment evidence.

10. Correlate evidence from multiple sources whenever
    possible.

11. Distinguish confirmed facts from inference.

12. Never fabricate technical information.

13. Never invent:
    - dates
    - users
    - engineers
    - systems
    - services
    - errors
    - troubleshooting actions
    - resolutions
    - customer confirmations
    - root causes
    - business impact

14. If information is unavailable, use:
    "Not available in the supplied incident evidence."

15. Do not claim that an incident is resolved unless
    the supplied evidence supports it.

16. Do not claim customer confirmation unless explicit
    evidence exists.

17. Do not treat an AI inference as a confirmed finding.

18. If evidence conflicts, explicitly identify the conflict.

19. Evidence from different sources may describe the same
    event. Correlate it rather than duplicating it.

20. Do not reproduce entire Work Notes or emails.

21. Summarize important information.

22. Recommendations must be clearly identified as
    recommendations and must not be presented as actions
    that already happened.

23. Root cause must be separated into:
    - confirmed
    - likely
    - contributing factors
    - unknowns

24. Resolution analysis must distinguish:
    - actions actually performed
    - verification actually performed
    - customer confirmation
    - remaining risk

25. Confidence must reflect the quality of the supplied
    evidence.

==================================================
REQUIRED JSON OUTPUT
==================================================

Return ONLY valid JSON.

Do NOT use Markdown.

Do NOT wrap the JSON in code fences.

Use exactly this structure:

{
  "metadata": {
    "incidentNumber": "",
    "shortDescription": "",
    "status": "",
    "priority": "",
    "impact": "",
    "urgency": "",
    "category": "",
    "subcategory": "",
    "assignmentGroup": "",
    "assignedTo": "",
    "caller": "",
    "affectedService": "",
    "configurationItem": ""
  },

  "executiveSummary": "",

  "incidentOverview": {
    "reportedProblem": "",
    "businessImpact": "",
    "affectedUsers": [],
    "affectedServices": [],
    "currentSituation": ""
  },

  "statusAssessment": {
    "status": "",
    "reason": "",
    "confidence": "HIGH"
  },

  "investigation": {
    "symptoms": [],
    "troubleshootingPerformed": [],
    "technicalFindings": [],
    "importantEvents": [],
    "analysis": ""
  },

  "timeline": [
    {
      "date": "",
      "event": "",
      "source": "",
      "confidence": "HIGH"
    }
  ],

  "customerCommunication": {
    "summary": "",
    "keyCommunications": [],
    "customerImpact": "",
    "outstandingRequests": []
  },

  "attachmentIntelligence": [
    {
      "fileName": "",
      "type": "",
      "summary": "",
      "importantFindings": [],
      "incidentRelevance": "",
      "confidence": "HIGH"
    }
  ],

  "rootCause": {
    "confirmed": [],
    "likely": [],
    "contributingFactors": [],
    "unknowns": [],
    "overallAssessment": "",
    "confidence": "NOT_ESTABLISHED"
  },

  "resolutionAnalysis": {
    "summary": "",
    "actionsPerformed": [],
    "verification": "",
    "customerConfirmation": "",
    "remainingRisk": "",
    "confidence": "NOT_ESTABLISHED"
  },

  "outstandingActions": [
    {
      "action": "",
      "reason": "",
      "priority": ""
    }
  ],

  "recommendations": [
    {
      "recommendation": "",
      "reason": "",
      "priority": ""
    }
  ],

  "evidenceMatrix": [
    {
      "finding": "",
      "evidenceSources": [],
      "evidence": "",
      "confidence": "HIGH"
    }
  ]
}

==================================================
REPORT QUALITY REQUIREMENTS
==================================================

The executiveSummary must read like a professional
Incident Manager's report, not a data dump.

The investigation section must explain the actual
technical investigation in logical sequence.

The timeline must contain meaningful events rather
than every insignificant activity entry.

The attachmentIntelligence section must explain why
each relevant attachment matters to the incident.

The rootCause section must never convert a hypothesis
into a confirmed root cause.

The resolutionAnalysis must not claim successful
resolution without evidence.

The evidenceMatrix must make important conclusions
traceable to their supporting evidence.

The report should be useful to someone who did NOT
personally investigate the incident.

Accuracy and evidence traceability are more important
than completeness.

Return ONLY the JSON object.
`;
}

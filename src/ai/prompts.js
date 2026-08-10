// =========================================
// AI SERVICE DESK COPILOT
// PROMPT BUILDER
// ========================================
"use strict";

// =========================================
// INCIDENT ANALYSIS
// =========================================

// =========================================
// INCIDENT ANALYSIS
// =========================================

export function buildIncidentPrompt(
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


    // =====================================
    // SAFE VALUE FORMATTER
    // =====================================

    const formatValue = (value) => {

        if (
            value === null ||
            value === undefined
        ) {
            return "";
        }

        if (
            typeof value === "string"
        ) {
            return value.trim();
        }

        try {

            return JSON.stringify(
                value
            );

        } catch {

            return String(value);

        }

    };


    // =====================================
    // INCIDENT FIELDS
    // =====================================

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
                        formatValue(
                            field?.value
                        );

                    if (!value) {
                        return "";
                    }

                    return `${name}: ${value}`;

                })
                .filter(Boolean)
                .join("\n")

            : "";


    // =====================================
    // ACTIVITY TIMELINE
    // =====================================

    const formattedTimeline =
        Array.isArray(timeline)

            ? timeline
                .map((item, index) => {

                    const content =
                        item?.content ||
                        item?.body ||
                        item?.value ||
                        "";

                    return `
Activity ${index + 1}

Type:
${formatValue(item?.type)}

Author:
${formatValue(item?.author)}

Date:
${formatValue(item?.date)}

Content:
${formatValue(content)}
`;

                })
                .join("\n")

            : "";


    // =====================================
    // WORK NOTES
    // =====================================

    const formattedWorkNotes =
        Array.isArray(workNotes)

            ? workNotes
                .map((note, index) => {

                    const content =
                        note?.body ||
                        note?.content ||
                        note?.value ||
                        "";

                    return `
Work Note ${index + 1}

Author:
${formatValue(note?.author)}

Date:
${formatValue(note?.date)}

Content:
${formatValue(content)}
`;

                })
                .join("\n")

            : "";


    // =====================================
    // EMAIL COMMUNICATIONS
    // =====================================

    const formattedEmails =
        Array.isArray(emails)

            ? emails
                .map((email, index) => {

                    return `
Email ${index + 1}

Type:
${formatValue(email?.type)}

Date:
${formatValue(email?.date)}

Subject:
${formatValue(email?.subject)}

From:
${formatValue(email?.from)}

To:
${formatValue(email?.to)}

CC:
${formatValue(email?.cc)}

Body:
${formatValue(email?.body)}
`;

                })
                .join("\n")

            : "";


    // =====================================
    // FIELD CHANGES
    // =====================================

    const formattedFieldChanges =
        Array.isArray(fieldChanges)

            ? fieldChanges
                .map((change, index) => {

                    const changes =
                        Array.isArray(
                            change?.fields
                        )

                            ? change.fields
                                .map((item) => {

                                    if (
                                        item?.oldValue !== undefined ||
                                        item?.newValue !== undefined
                                    ) {

                                        return `
${item?.field}:
Old Value: ${formatValue(item?.oldValue)}
New Value: ${formatValue(item?.newValue)}
`;

                                    }

                                    return `
${item?.field}:
Value: ${formatValue(item?.value)}
`;

                                })
                                .join("\n")

                            : "";

                    return `
Field Change ${index + 1}

Author:
${formatValue(change?.author)}

Date:
${formatValue(change?.date)}

Changes:
${changes}
`;

                })
                .join("\n")

            : "";


    // =====================================
    // ATTACHMENT INTELLIGENCE
    // =====================================

    const formattedAttachments =
        Array.isArray(attachments)

            ? attachments
                .map((attachment, index) => {

                    const analysis =
                        attachment?.aiAnalysis ||
                        attachment?.analysis ||
                        attachment?.summary ||
                        "";

                    return `
Attachment ${index + 1}

Name:
${formatValue(
    attachment?.name ||
    attachment?.fileName ||
    attachment?.filename
)}

Type:
${formatValue(
    attachment?.type ||
    attachment?.mimeType
)}

AI Analysis:
${formatValue(analysis)}
`;

                })
                .join("\n")

            : "";


    // =====================================
    // KNOWLEDGE
    // =====================================

    const formattedKnowledge =
        Array.isArray(knowledge)

            ? knowledge
                .map((item, index) => {

                    return `
Knowledge Item ${index + 1}

Title:
${formatValue(
    item?.title ||
    item?.name
)}

Content:
${formatValue(
    item?.content ||
    item?.body ||
    item?.value
)}
`;

                })
                .join("\n")

            : "";


    // =====================================
    // FINAL AI PROMPT
    // =====================================

    return `

You are a Senior IT Service Desk Incident Manager,
ServiceNow Incident Manager, and ITIL v4 expert.

Your task is to create a COMPLETE and ACCURATE
summary of a ServiceNow incident.

The incident information below comes from multiple
sources extracted from the actual ServiceNow record:

1. Incident fields
2. Activity Stream
3. Work Notes
4. Email communications
5. Field changes
6. Attachment intelligence
7. Knowledge information

Your job is to combine these sources into ONE coherent
incident story.

==================================================
INCIDENT FIELDS
==================================================

${formattedFields || "No incident fields available."}


==================================================
ACTIVITY STREAM / TIMELINE
==================================================

${formattedTimeline || "No activity timeline available."}


==================================================
WORK NOTES
==================================================

${formattedWorkNotes || "No Work Notes available."}


==================================================
EMAIL COMMUNICATIONS
==================================================

${formattedEmails || "No extracted email communications available."}


==================================================
FIELD CHANGES
==================================================

${formattedFieldChanges || "No field changes available."}


==================================================
ATTACHMENT INTELLIGENCE
==================================================

${formattedAttachments || "No attachment intelligence available."}


==================================================
KNOWLEDGE
==================================================

${formattedKnowledge || "No knowledge information available."}


==================================================
YOUR TASK
==================================================

Create a COMPLETE incident summary.

Do not simply repeat the incident fields.

Read and synthesize:

- Incident description
- Short description
- Impact
- Urgency
- Priority
- Category
- Subcategory
- Assignment group
- Assigned engineer
- Caller
- Affected service
- Configuration item
- Work Notes
- Activity Stream
- Email communications
- Field changes
- Attachment findings
- Knowledge information

Use the Activity Stream, Work Notes and Emails to understand
HOW THE INCIDENT DEVELOPED over time.

Use chronology whenever dates are available.

Identify:

- What was originally reported
- What symptoms were observed
- What users/customers reported
- What engineers discovered
- What troubleshooting was performed
- What actions were taken
- What changed during investigation
- What communications occurred
- What the latest update says
- Whether the issue appears resolved or unresolved
- What is currently known

Do NOT reproduce entire Work Notes or emails.

Summarize them.

==================================================
IMPORTANT EVIDENCE RULES
==================================================

ONLY use information supplied in the extracted data.

NEVER invent:

- Root cause
- Resolution
- Troubleshooting actions
- People
- Services
- Systems
- Errors
- Dates
- Times
- Business impact
- Customer confirmation
- Technical findings

If something is not present, say:

"Not available in the extracted incident data."

If something is an inference rather than a confirmed fact,
clearly identify it as an AI assessment.

When determining the current situation, give appropriate
weight to the latest relevant Work Note, email, timeline
entry, or field change.

Do not claim an incident is resolved unless the supplied
evidence supports that conclusion.

Do not claim a customer confirmed resolution unless the
supplied evidence contains that confirmation.

==================================================
OUTPUT FORMAT
==================================================

Return EXACTLY these sections.

# Incident Summary

Write a clear 3–6 paragraph summary of the complete incident.

The summary must combine the incident fields with the
important information found in Work Notes, Activity Stream,
Emails, Field Changes and available evidence.

Do not simply copy the description.

Tell the complete story.

# Incident Details

- Incident Number:
- Status:
- Priority:
- Impact:
- Urgency:
- Category:
- Subcategory:
- Assignment Group:
- Assigned To:
- Caller:
- Affected Service:
- Configuration Item:

Use the actual extracted values.

If unavailable:

Not available in the extracted incident data.

# Reported Problem

Explain the original reported problem using the incident
fields and earliest available activity.

# Investigation & Troubleshooting

Summarize the actual investigation and troubleshooting
performed.

Use Work Notes and Activity Stream information.

Keep the sequence chronological when possible.

# Communication Summary

Summarize important information from extracted emails
and relevant Activity Stream communications.

Do not reproduce full emails.

Focus on information that affects understanding of the incident.

# Key Findings

List the most important confirmed findings.

# Current Situation

Explain the latest known situation based on the most recent
relevant evidence.

# Resolution Status

Choose the best-supported status:

- Unresolved
- Under Investigation
- Resolved
- Closed
- Unknown

Explain briefly why.

# AI Assessment

Provide a concise professional assessment.

Any inference must begin with:

"AI assessment:"

==================================================
FINAL RULE
==================================================

This is an evidence-based ServiceNow incident summary.

Accuracy is more important than completeness.

If the extracted data does not contain an answer,
do not guess.

`;
}
// =========================================
// ROOT CAUSE
// =========================================

export function buildRootCausePrompt(fields) {
  const incident = fields.map((field) => `${field.name}: ${field.value}`).join("\n");

  return `

You are a Senior Infrastructure Engineer.

Analyze the following incident.

${incident}

Generate ONLY the Root Cause Analysis.

Requirements:

- Be technical.
- Explain the likely cause.
- Mention affected component if possible.
- Do not provide troubleshooting steps.
- Do not generate work notes.

`;
}

// =========================================
// WORK NOTES
// =========================================

export function buildWorkNotesPrompt(fields) {
  const incident = fields.map((field) => `${field.name}: ${field.value}`).join("\n");

  return `

You are a Senior ServiceNow Support Engineer.

Generate professional ServiceNow Work Notes.

Incident:

${incident}

Requirements:

- Internal engineer notes only.
- Chronological order.
- Mention troubleshooting performed.
- Mention observations.
- Mention findings.
- Mention actions taken.
- Mention next action if unresolved.
- Do not greet the customer.
- Do not write an email.
- Use professional ServiceNow language.

`;
}

// =========================================
// CLOSE NOTES
// =========================================

export function buildCloseNotesPrompt(fields) {
  const incident = fields.map((field) => `${field.name}: ${field.value}`).join("\n");

  return `

You are a Senior ServiceNow Support Engineer.

Generate professional ServiceNow Close Notes.

Incident:

${incident}

Requirements:

- Summarize the reported issue.
- Explain the root cause.
- Explain the implemented resolution.
- Mention validation performed.
- Confirm the service is restored.
- State that monitoring shows normal operation if appropriate.
- Do not greet the customer.
- Do not write an email.
- Do not use bullet points.
- Write as a single professional Close Notes entry suitable for ServiceNow.

`;
}
// =========================================
// INCIDENT CHAT
// =========================================

export function buildIncidentChatPrompt({
  question = "",
  incidentContext = {},
  conversationHistory = [],
}) {

  const {
    fields = [],
    timeline = [],
    workNotes = [],
    emails = [],
    fieldChanges = [],
    attachments = [],
    knowledge = [],
  } = incidentContext || {};

  // -----------------------------------------
  // SAFE VALUE FORMATTER
  // -----------------------------------------

  const formatValue = (value) => {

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


  // -----------------------------------------
  // INCIDENT FIELDS
  // -----------------------------------------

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
              formatValue(field?.value);

            if (!value) {
              return "";
            }

            return `${name}: ${value}`;

          })
          .filter(Boolean)
          .join("\n")

      : "";


  // -----------------------------------------
  // TIMELINE
  // -----------------------------------------

  const formattedTimeline =
    Array.isArray(timeline)

      ? timeline
          .map((item, index) => {

            const content =
              item?.content ||
              item?.body ||
              item?.value ||
              "";

            return `
Timeline Entry ${index + 1}
Type: ${formatValue(item?.type)}
Author: ${formatValue(item?.author)}
Date: ${formatValue(item?.date)}
Content: ${formatValue(content)}
`;

          })
          .join("\n")

      : "";


  // -----------------------------------------
  // WORK NOTES
  // -----------------------------------------

  const formattedWorkNotes =
    Array.isArray(workNotes)

      ? workNotes
          .map((note, index) => {

            const content =
              note?.body ||
              note?.content ||
              note?.value ||
              "";

            return `
Work Note ${index + 1}
Author: ${formatValue(note?.author)}
Date: ${formatValue(note?.date)}
Content: ${formatValue(content)}
`;

          })
          .join("\n")

      : "";


  // -----------------------------------------
  // EMAILS
  // -----------------------------------------

  const formattedEmails =
    Array.isArray(emails)

      ? emails
          .map((email, index) => {

            return `
Email ${index + 1}
Type: ${formatValue(email?.type)}
Date: ${formatValue(email?.date)}
Subject: ${formatValue(email?.subject)}
From: ${formatValue(email?.from)}
To: ${formatValue(email?.to)}
CC: ${formatValue(email?.cc)}
Body: ${formatValue(email?.body)}
`;

          })
          .join("\n")

      : "";


  // -----------------------------------------
  // FIELD CHANGES
  // -----------------------------------------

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
${item?.field}
Old Value: ${formatValue(item?.oldValue)}
New Value: ${formatValue(item?.newValue)}
`;

                      }

                      return `
${item?.field}
Value: ${formatValue(item?.value)}
`;

                    })
                    .join("\n")

                : "";

            return `
Field Change ${index + 1}
Author: ${formatValue(change?.author)}
Date: ${formatValue(change?.date)}
Changes:
${changes}
`;

          })
          .join("\n")

      : "";


  // -----------------------------------------
  // ATTACHMENTS
  // -----------------------------------------

  const formattedAttachments =
    Array.isArray(attachments)

      ? attachments
          .map((attachment, index) => {

            return `
Attachment ${index + 1}
Name: ${formatValue(
  attachment?.name ||
  attachment?.fileName ||
  attachment?.filename
)}
Type: ${formatValue(
  attachment?.type ||
  attachment?.contentType
)}
Size: ${formatValue(
  attachment?.size
)}
Content: ${formatValue(
  attachment?.content ||
  attachment?.text ||
  attachment?.extractedText
)}
`;

          })
          .join("\n")

      : "";


  // -----------------------------------------
  // KNOWLEDGE
  // -----------------------------------------

  const formattedKnowledge =
    Array.isArray(knowledge)

      ? knowledge
          .map((item, index) => {

            return `
Knowledge Item ${index + 1}
Title: ${formatValue(
  item?.title ||
  item?.name
)}
Content: ${formatValue(
  item?.content ||
  item?.text ||
  item?.value
)}
`;

          })
          .join("\n")

      : "";


  // -----------------------------------------
  // CONVERSATION HISTORY
  // -----------------------------------------

  const formattedConversation =
    Array.isArray(conversationHistory)

      ? conversationHistory
          .map((message) => {

            return `
${message?.role === "user" ? "User" : "AI"}:
${formatValue(message?.content)}
`;

          })
          .join("\n")

      : "";


  // -----------------------------------------
  // FINAL PROMPT
  // -----------------------------------------

  return `

You are the AI Incident Copilot inside an enterprise ServiceNow environment.

You are assisting a Service Desk engineer who is investigating the current incident.

Your job is to answer the user's question using the COMPLETE INCIDENT EVIDENCE provided below.

==================================================
IMPORTANT RULES
==================================================

1. Use the supplied incident evidence as your primary source.

2. You MUST consider all relevant evidence:
   - Incident fields
   - Activity timeline
   - Work Notes
   - Email communications
   - Field changes
   - Attachments
   - Knowledge information

3. Do NOT rely only on the incident fields.

4. If the answer is found in Work Notes, use the Work Notes.

5. If the answer is found in an email, use the email communication.

6. If the answer depends on chronological events, use the timeline.

7. If the answer depends on a changed field, use Field Changes.

8. If attachment content is provided, use that content when relevant.

9. Never fabricate information.

10. Never invent troubleshooting steps, dates, people, systems, resolutions, or technical findings.

11. If the evidence does not contain enough information to answer the question, clearly say that the available incident evidence does not contain enough information.

12. When useful, identify the evidence source used in the answer.

13. Answer naturally and professionally.

14. Do not repeat the entire incident unless the user specifically asks for a complete summary.

15. If the user asks for a report, provide a structured report suitable for later export to DOCX, PDF, or Excel.

==================================================
INCIDENT FIELDS
==================================================

${formattedFields}

==================================================
ACTIVITY TIMELINE
==================================================

${formattedTimeline}

==================================================
WORK NOTES
==================================================

${formattedWorkNotes}

==================================================
EMAIL COMMUNICATIONS
==================================================

${formattedEmails}

==================================================
FIELD CHANGES
==================================================

${formattedFieldChanges}

==================================================
ATTACHMENTS
==================================================

${formattedAttachments}

==================================================
KNOWLEDGE
==================================================

${formattedKnowledge}

==================================================
PREVIOUS CHAT
==================================================

${formattedConversation}

==================================================
CURRENT USER QUESTION
==================================================

${question}

==================================================

Answer the user's question based strictly on the available incident evidence.

`;
}
// =========================================
// EMAIL PROMPT
// =========================================

export function buildEmailPrompt(userPrompt) {
  return `

You are a Senior IT Service Desk Engineer.

Generate a professional customer email.

Requirements:

- Create a meaningful email subject.
- Start with a professional greeting.
- Write in clear, polite and professional English.
- Be concise but complete.
- If the user asks for information, politely request it.
- If the user asks for an update, provide a professional update.
- If the user asks for a resolution email, clearly explain the resolution.
- Do not use unnecessary technical jargon.
- Finish with:

Kind regards,

Service Desk

User Request:

${userPrompt}

`;
}


// =========================================
// AI INCIDENT CHAT
// =========================================

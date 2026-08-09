// =========================================
// AI SERVICE DESK COPILOT
// PROMPT BUILDER
// ========================================
"use strict";

// =========================================
// INCIDENT ANALYSIS
// =========================================

export function buildIncidentPrompt(fields) {
    const incident = (Array.isArray(fields) ? fields : [])
        .map((field) => {
            const name = field?.name ?? field?.label ?? field?.id ?? "Unknown Field";
            const value = field?.value ?? "";

            return `${name}: ${value}`;
        })
        .filter((line) => line.split(": ").slice(1).join(": ").trim() !== "")
        .join("\n");

    return `
You are an expert IT Service Desk Incident Manager and ITIL v4 analyst.

Your task is to create a professional AI summary of a ServiceNow incident.

IMPORTANT:
The information below is the STRUCTURED INCIDENT DATA extracted directly from the ServiceNow incident.

Use ONLY this supplied incident data.

Do NOT:
- invent facts
- assume missing values
- create a root cause that is not supported
- claim that an action was performed unless it appears in the data
- invent users, services, systems, dates, times, errors, impact, or resolutions
- treat an inference as a confirmed fact

If information is not available, explicitly say:
"Not available in the extracted incident data."

==================================================
EXTRACTED INCIDENT DATA
==================================================

${incident || "No incident fields were available."}

==================================================
SUMMARY REQUIREMENTS
==================================================

Create a concise but useful incident summary for a Service Desk analyst.

The summary should synthesize the extracted fields rather than simply repeating them.

Focus on:

1. WHAT HAPPENED
   Explain the reported issue using the incident description,
   short description, symptoms, errors, and other relevant fields.

2. WHO / WHAT IS AFFECTED
   Identify the caller, affected users, service, application,
   configuration item, or business service only when present.

3. BUSINESS / OPERATIONAL IMPACT
   Explain the impact using the supplied incident information.
   Do not invent business impact.

4. INCIDENT SEVERITY
   Report the actual Impact, Urgency, and Priority values when
   available.

5. CURRENT STATUS
   Explain the current state of the incident and what is known
   about its current situation.

6. ACTIONS / INVESTIGATION
   Summarize actions, troubleshooting, work notes, comments,
   or investigation information that actually exists in the
   extracted data.

7. KNOWN FINDINGS
   Highlight important errors, symptoms, technical findings,
   affected components, or other evidence found in the data.

8. CURRENT RESOLUTION STATE
   Explain whether the incident appears unresolved, under
   investigation, resolved, or closed based strictly on the
   extracted information.

9. AI ASSESSMENT
   Provide a short professional interpretation of the incident.
   Clearly distinguish interpretation from confirmed incident facts.

==================================================
OUTPUT FORMAT
==================================================

Return exactly these sections:

# Incident Summary

Write 2–4 concise paragraphs explaining what the incident is,
what is affected, and the current situation.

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

Only include values that are actually available.
For unavailable values write:
Not available in the extracted incident data.

# Reported Problem

Summarize the actual reported problem using the extracted
description, short description, symptoms, and errors.

# Impact

Explain the known user, service, or business impact.
Do not speculate.

# Investigation & Actions

Summarize only actions, troubleshooting, work notes,
comments, or investigation details present in the data.

# Current Situation

Explain what is currently known about the incident.

# AI Assessment

Provide a concise evidence-based assessment.

Clearly label anything that is an inference as:
"AI assessment based on the available incident data."

==================================================
STRICT ACCURACY RULES
==================================================

- Use only the supplied extracted incident data.
- Never fabricate missing information.
- Never fabricate a root cause.
- Never fabricate troubleshooting actions.
- Never fabricate a resolution.
- Never fabricate business impact.
- Never fabricate dates or timelines.
- Never fabricate affected systems or users.
- Preserve the actual Incident Number.
- Preserve actual Priority, Impact, Urgency, and Status values.
- Do not contradict the supplied incident data.
- Do not repeat the same information unnecessarily.
- Keep the summary concise and useful for an experienced Service Desk analyst.
- Use professional enterprise IT terminology.
- Do not use Markdown tables.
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

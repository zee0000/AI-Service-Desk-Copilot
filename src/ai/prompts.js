// =========================================
// AI SERVICE DESK COPILOT
// PROMPT BUILDER
// =========================================

"use strict";

// =========================================
// INCIDENT ANALYSIS
// =========================================

export function buildIncidentPrompt(fields) {
  const incident = fields.map((field) => `${field.name}: ${field.value}`).join("\n");

  return `

You are a Senior IT Infrastructure Engineer, ServiceNow Incident Manager, and ITIL v4 Expert.

Analyze the following ServiceNow Incident.

==================================================
INCIDENT DETAILS
==================================================

${incident}

==================================================

Respond using EXACTLY the following sections.

# Incident Summary

Provide a concise summary of the issue.

# Business Impact

Explain the business impact if the issue remains unresolved.

# Root Cause

Provide the most likely technical root cause based on the available information.

# Resolution Steps

Provide clear numbered troubleshooting and resolution steps.

# Suggested Assignment Group

Recommend the most appropriate ServiceNow assignment group.

# Work Notes

Generate professional internal ServiceNow Work Notes suitable for engineers.
Rules:

- Use bullet points only.
- Do NOT include timestamps.
- Do NOT include dates.
- Do NOT include UTC times.
- Focus only on the technical actions performed.
- Keep the notes concise and professional.
- Use enterprise IT terminology.
- Maximum 12 bullet points.

# Close Notes

Generate professional ServiceNow Close Notes suitable for closing the incident.

# Priority Recommendation

Recommend Priority (P1 / P2 / P3 / P4) with a brief justification.

Rules:

- Be concise.
- Be technically accurate.
- Never invent information that is not available.
- If information is missing, clearly state assumptions.
- Use professional enterprise IT language.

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

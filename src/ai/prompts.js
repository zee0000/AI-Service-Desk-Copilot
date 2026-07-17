// =========================================
// AI SERVICE DESK COPILOT
// PROMPT BUILDER
// =========================================

"use strict";

export function buildIncidentPrompt(fields) {

    const incident = fields
        .map(field => `${field.name}: ${field.value}`)
        .join("\n");

    return `

You are an expert ITIL v4 ServiceNow Incident Manager.

Your task is to analyze the following ServiceNow Incident.

---------------------------------------
INCIDENT
---------------------------------------

${incident}

---------------------------------------

Provide your answer using EXACTLY these sections.

# Incident Summary

Explain the issue in simple professional language.

# Business Impact

Explain how this issue affects the business.

# Root Cause

Provide the most likely technical cause.

# Resolution Steps

Provide numbered troubleshooting steps.

# Suggested Assignment Group

Recommend which support team should own this incident.

# Work Notes

Generate professional ServiceNow work notes.

# Customer Update

Generate a customer-friendly update.

# Priority Recommendation

Recommend P1 / P2 / P3 / P4 with explanation.

Keep responses concise.

`;

}

export function buildRootCausePrompt(fields){

    const incident = fields
        .map(field=>`${field.name}: ${field.value}`)
        .join("\n");

    return `

You are a Senior Infrastructure Engineer.

Analyze the following ServiceNow Incident.

${incident}

Explain ONLY the root cause.

`;

}

export function buildWorkNotesPrompt(fields){

    const incident = fields
        .map(field=>`${field.name}: ${field.value}`)
        .join("\n");

    return `

Generate professional ServiceNow Work Notes.

${incident}

`;

}

export function buildCustomerReplyPrompt(fields){

    const incident = fields
        .map(field=>`${field.name}: ${field.value}`)
        .join("\n");

    return `

Generate a professional customer update.

${incident}

`;

}
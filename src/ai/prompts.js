// =========================================
// OpenRouter Prompt Builder
// =========================================

export function buildIncidentPrompt(fields) {

    const incident = fields
        .map(field => `${field.name}: ${field.value}`)
        .join("\n");

    return `You are a senior ServiceNow Incident Manager.

Analyze the following ServiceNow incident.

${incident}

Return your answer using EXACTLY this format.

## Incident Summary

## Root Cause

## Recommended Resolution

## Suggested Work Notes

## Recommended Priority

## Estimated Resolution Time

Keep the response professional and concise.
`;

}
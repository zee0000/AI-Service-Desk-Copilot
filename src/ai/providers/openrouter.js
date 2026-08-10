// =========================================
// OPENROUTER CLIENT
// =========================================

"use strict";

import {
  buildCloseNotesPrompt,
  buildEmailPrompt,
  buildIncidentChatPrompt,
  buildIncidentPrompt,
  buildRootCausePrompt,
  buildWorkNotesPrompt,
} from "../prompts.js";
// =========================================
// SEND PROMPT TO OPENROUTER
// =========================================

async function sendPrompt(prompt, options = {}) {

    const settings =
        await chrome.storage.local.get([
            "openRouterApiKey",
            "openRouterModel"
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

    const response = await fetch(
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
                    "AI Service Desk Copilot"
            },

            body: JSON.stringify({

                model,

                temperature:
                    options.temperature ?? 0.2,

                max_tokens:
                    options.maxTokens ?? 4000,

                messages: [
                    {
                        role: "system",

                        content:
                            options.systemPrompt ||
                            "You are an ITIL v4 ServiceNow Incident Management expert."
                    },

                    {
                        role: "user",

                        content: prompt
                    }
                ]

            })
        }
    );


    const json =
        await response.json();


    console.log(
        "======================================"
    );

    console.log(
        "OPENROUTER RESPONSE"
    );

    console.log(
        "Status:",
        response.status
    );

    console.log(
        json
    );

    console.log(
        "======================================"
    );


    if (!response.ok) {

        throw new Error(
            json?.error?.message ||
            json?.message ||
            "OpenRouter request failed."
        );

    }


    return (
        json?.choices?.[0]?.message?.content ||
        ""
    );
}




// =========================================
// INCIDENT AI
// =========================================
// =========================================
// INCIDENT AI
// =========================================

export async function analyzeIncidentWithAI(
  incidentContext
) {
  console.log(
    "========== AI INCIDENT DEBUG =========="
  );

  console.log(
    "COMPLETE INCIDENT CONTEXT:",
    incidentContext
  );

  console.log(
    "FIELDS:",
    incidentContext?.fields
  );

  console.log(
    "TIMELINE:",
    incidentContext?.timeline
  );

  console.log(
    "WORK NOTES:",
    incidentContext?.workNotes
  );

  console.log(
    "EMAILS:",
    incidentContext?.emails
  );

  console.log(
    "FIELD CHANGES:",
    incidentContext?.fieldChanges
  );

  console.log(
    "ATTACHMENTS:",
    incidentContext?.attachments
  );

  console.log(
    "KNOWLEDGE:",
    incidentContext?.knowledge
  );

  console.log(
    "======================================="
  );

  const prompt =
    buildIncidentPrompt(
      incidentContext
    );

  console.log(
    "PROMPT SENT TO OPENROUTER:"
  );

  console.log(prompt);

  console.log(
    "======================================="
  );

  return await sendPrompt(prompt);
}
// =========================================
// INCIDENT CHAT AI
// =========================================

export async function askIncidentChatAI({
  question = "",
  incidentContext = {},
  conversationHistory = [],
}) {

  if (!question?.trim()) {
    throw new Error(
      "Please enter a question."
    );
  }

  console.log(
    "========== INCIDENT CHAT AI =========="
  );

  console.log(
    "QUESTION:",
    question
  );

  console.log(
    "CONVERSATION HISTORY:",
    conversationHistory
  );

  console.log(
    "INCIDENT CONTEXT:",
    incidentContext
  );

  const prompt =
    buildIncidentChatPrompt({
      question,
      incidentContext,
      conversationHistory,
    });

  console.log(
    "CHAT PROMPT:",
    prompt
  );

  const response =
    await sendPrompt(
      prompt,
      {
        temperature: 0.2,
        maxTokens: 3000,

        systemPrompt:
          "You are an enterprise AI Service Desk Incident Copilot. Answer questions using only the supplied incident evidence. Never fabricate information."
      }
    );

  console.log(
    "CHAT RESPONSE:",
    response
  );

  return response;
}
// =========================================
// ROOT CAUSE
// =========================================

export async function generateRootCauseAI(fields) {

    return await sendPrompt(
        buildRootCausePrompt(fields)
    );

}


// =========================================
// WORK NOTES
// =========================================

export async function generateWorkNotesAI(fields) {

    return await sendPrompt(
        buildWorkNotesPrompt(fields)
    );

}


// =========================================
// CLOSE NOTES
// =========================================

export async function generateCloseNotesAI(fields) {

    return await sendPrompt(
        buildCloseNotesPrompt(fields)
    );

}


// =========================================
// EMAIL
// =========================================

export async function generateEmailAI(prompt) {

    return await sendPrompt(
        buildEmailPrompt(prompt)
    );

}


// =========================================
// DOCUMENT INTELLIGENCE
// =========================================

export async function analyzeDocumentWithAI(document) {

    const fileName =
        document?.fileName ||
        document?.name ||
        document?.metadata?.fileName ||
        "Unknown document";


    const fileType =
        document?.type ||
        "unknown";


    const content =
        document?.content ||
        "";


    const data =
        document?.data ||
        {};


    console.log(
        "======================================"
    );

    console.log(
        "AI DOCUMENT INTELLIGENCE"
    );

    console.log(
        "File:",
        fileName
    );

    console.log(
        "Type:",
        fileType
    );

    console.log(
        "Content Length:",
        content.length
    );

    console.log(
        "======================================"
    );


    const prompt = `

You are an expert IT Service Desk and
ServiceNow incident analyst.

Analyze this attachment as evidence
related to an IT service desk incident.

DOCUMENT NAME:
${fileName}

DOCUMENT TYPE:
${fileType}

EXTRACTED CONTENT:
${content.substring(0, 12000)}

STRUCTURED DATA:
${JSON.stringify(data, null, 2)}

Return ONLY valid JSON.

Use exactly this structure:

{
    "documentName": "",
    "documentType": "",
    "summary": "",
    "purpose": "",
    "people": [],
    "serviceDeskInformation": [],
    "technicalInformation": [],
    "errors": [],
    "emails": [],
    "servers": [],
    "applications": [],
    "ticketNumbers": [],
    "urls": [],
    "importantFindings": [],
    "imageDescription": "",
    "relevantEvidence": [],
    "incidentRelevance": "",
    "confidence": 0
}

Rules:

1. Do not invent information.

2. Only report information supported
   by the supplied document.

3. If information is unavailable,
   use an empty array or empty string.

4. For images, explain what the image
   appears to show based on the supplied
   image analysis.

5. Identify ServiceNow information
   when present.

6. Identify emails, ticket numbers,
   servers, applications, URLs and
   errors when present.

7. The summary must explain what the
   document is about.

8. The purpose must explain why the
   document may be relevant.

9. Important findings must contain
   meaningful information, not generic
   keywords.

10. Incident relevance must explain
    how this attachment may help an
    IT support engineer.

11. Do not use Markdown.

12. Return valid JSON only.

`;


    const response =
        await sendPrompt(
            prompt,
            {
                temperature: 0.1,
                maxTokens: 4000,

                systemPrompt:
                    "You are an expert ITIL v4 ServiceNow Incident Management analyst. Return strictly valid JSON."
            }
        );


    console.log(
        "AI DOCUMENT RAW RESPONSE:",
        response
    );


    let cleaned =
        response
            .replace(
                /^```json/i,
                ""
            )
            .replace(
                /^```/i,
                ""
            )
            .replace(
                /```$/i,
                ""
            )
            .trim();


    const start =
        cleaned.indexOf("{");


    const end =
        cleaned.lastIndexOf("}");


    if (
        start >= 0 &&
        end >= start
    ) {

        cleaned =
            cleaned.substring(
                start,
                end + 1
            );

    }


    try {

        const result =
            JSON.parse(cleaned);


        return {

            documentName:
                result.documentName ||
                fileName,

            documentType:
                result.documentType ||
                fileType,

            summary:
                result.summary ||
                "",

            purpose:
                result.purpose ||
                "",

            people:
                Array.isArray(
                    result.people
                )
                    ? result.people
                    : [],

            serviceDeskInformation:
                Array.isArray(
                    result.serviceDeskInformation
                )
                    ? result.serviceDeskInformation
                    : [],

            technicalInformation:
                Array.isArray(
                    result.technicalInformation
                )
                    ? result.technicalInformation
                    : [],

            errors:
                Array.isArray(
                    result.errors
                )
                    ? result.errors
                    : [],

            emails:
                Array.isArray(
                    result.emails
                )
                    ? result.emails
                    : [],

            servers:
                Array.isArray(
                    result.servers
                )
                    ? result.servers
                    : [],

            applications:
                Array.isArray(
                    result.applications
                )
                    ? result.applications
                    : [],

            ticketNumbers:
                Array.isArray(
                    result.ticketNumbers
                )
                    ? result.ticketNumbers
                    : [],

            urls:
                Array.isArray(
                    result.urls
                )
                    ? result.urls
                    : [],

            importantFindings:
                Array.isArray(
                    result.importantFindings
                )
                    ? result.importantFindings
                    : [],

            imageDescription:
                result.imageDescription ||
                "",

            relevantEvidence:
                Array.isArray(
                    result.relevantEvidence
                )
                    ? result.relevantEvidence
                    : [],

            incidentRelevance:
                result.incidentRelevance ||
                "",

            confidence:
                Number(
                    result.confidence
                ) || 0

        };

    } catch (error) {

        console.error(
            "DOCUMENT AI JSON PARSE ERROR:",
            error
        );


        return {

            documentName:
                fileName,

            documentType:
                fileType,

            summary:
                response,

            purpose: "",

            people: [],

            serviceDeskInformation: [],

            technicalInformation: [],

            errors: [],

            emails: [],

            servers: [],

            applications: [],

            ticketNumbers: [],

            urls: [],

            importantFindings: [],

            imageDescription: "",

            relevantEvidence: [],

            incidentRelevance: "",

            confidence: 0

        };

    }

}

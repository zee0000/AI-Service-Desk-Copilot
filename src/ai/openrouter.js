// =========================================
// OPENROUTER CLIENT
// =========================================

export class OpenRouterClient {

    constructor(apiKey, model, options = {}) {

        this.apiKey = apiKey;

        this.model = model;

        this.temperature =
            options.temperature ?? 0.2;

        this.maxTokens =
            options.maxTokens ?? 4000;

    }


    // =========================================
    // BASIC CHAT
    // =========================================

    async chat(messages) {

        console.log("======================================");
        console.log("OPENROUTER REQUEST");
        console.log("Model:", this.model);

        console.log(
            "API Key:",
            this.apiKey
                ? this.apiKey.substring(0, 12) + "..."
                : "NOT SET"
        );

        console.log(
            "Temperature:",
            this.temperature
        );

        console.log(
            "Max Tokens:",
            this.maxTokens
        );

        console.log(
            "Messages:",
            messages
        );

        console.log("======================================");


        const response = await fetch(
            "https://openrouter.ai/api/v1/chat/completions",
            {
                method: "POST",

                headers: {
                    Authorization:
                        `Bearer ${this.apiKey}`,

                    "Content-Type":
                        "application/json",

                    "HTTP-Referer":
                        "https://github.com",

                    "X-Title":
                        "AI Service Desk Copilot"
                },

                body: JSON.stringify({

                    model: this.model,

                    messages,

                    temperature:
                        this.temperature,

                    max_tokens:
                        this.maxTokens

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


        return json;

    }


    // =========================================
    // DOCUMENT INTELLIGENCE
    // =========================================

    async analyzeDocument(document) {

        const fileName =
            document?.name ||
            document?.fileName ||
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
            "DOCUMENT INTELLIGENCE"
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

You are an expert IT Service Desk
and ServiceNow incident analyst.

Analyze the following attachment as
evidence related to an IT service desk
incident.

DOCUMENT NAME:
${fileName}

DOCUMENT TYPE:
${fileType}

EXTRACTED CONTENT:
${content.substring(0, 12000)}

STRUCTURED DATA:
${JSON.stringify(data, null, 2)}

Return ONLY valid JSON.

Use this exact structure:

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
   return an empty array or empty string.

4. For images, explain what the image
   appears to show based only on the
   supplied image analysis.

5. Identify ServiceNow information
   when present.

6. Identify emails, ticket numbers,
   servers, applications, URLs and
   errors when present.

7. "summary" should explain what the
   document is about.

8. "purpose" should explain why the
   document may be relevant to the
   incident.

9. "importantFindings" should contain
   meaningful findings, not generic
   keywords.

10. "incidentRelevance" should explain
    how this attachment may help an
    IT support engineer.

11. Do not include Markdown.

12. Return valid JSON only.

`;


        const response =
            await this.chat([

                {
                    role: "system",

                    content:
                        "You are an expert ITIL v4 ServiceNow Incident Management analyst."
                },

                {
                    role: "user",

                    content: prompt
                }

            ]);


        let contentResponse =
            response?.choices?.[0]?.message?.content ||
            "";


        console.log(
            "AI DOCUMENT RESPONSE:",
            contentResponse
        );


        // =========================================
        // CLEAN AI RESPONSE
        // =========================================

        contentResponse =
            contentResponse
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


        // =========================================
        // EXTRACT JSON
        // =========================================

        const start =
            contentResponse.indexOf("{");


        const end =
            contentResponse.lastIndexOf("}");


        if (
            start >= 0 &&
            end >= start
        ) {

            contentResponse =
                contentResponse.substring(
                    start,
                    end + 1
                );

        }


        // =========================================
        // PARSE JSON
        // =========================================

        try {

            const result =
                JSON.parse(
                    contentResponse
                );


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
                    Array.isArray(result.people)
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
                    Array.isArray(result.errors)
                        ? result.errors
                        : [],

                emails:
                    Array.isArray(result.emails)
                        ? result.emails
                        : [],

                servers:
                    Array.isArray(result.servers)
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
                    Array.isArray(result.urls)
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
                    contentResponse,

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

}
// =========================================
// DOCUMENT INTELLIGENCE
// =========================================

export async function analyzeDocumentWithAI(document) {

    const settings = await chrome.storage.local.get([
        "openRouterApiKey",
        "openRouterModel"
    ]);

    const apiKey = settings.openRouterApiKey;

    if (!apiKey) {
        throw new Error("OpenRouter API Key is missing.");
    }

    const model =
        settings.openRouterModel ||
        "openai/gpt-oss-20b:free";

    const client = new OpenRouterClient(
        apiKey,
        model,
        {
            temperature: 0.2,
            maxTokens: 4000
        }
    );

    return await client.analyzeDocument(document);
}
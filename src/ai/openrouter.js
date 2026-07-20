// =========================================
// OPENROUTER CLIENT
// =========================================

"use strict";

import {

    buildIncidentPrompt,
    buildRootCausePrompt,
    buildWorkNotesPrompt,
    buildCustomerReplyPrompt

} from "./prompts.js";
// =========================================
// Send Prompt To OpenRouter
// =========================================

async function sendPrompt(prompt){

    const settings = await chrome.storage.local.get([

        "openRouterApiKey",

        "openRouterModel"

    ]);

    const apiKey = settings.openRouterApiKey;

    if(!apiKey){

        throw new Error(

            "OpenRouter API Key is missing."

        );

    }

    const model = settings.openRouterModel ||

        "openai/gpt-oss-20b:free";

    const response = await fetch(

        "https://openrouter.ai/api/v1/chat/completions",

        {

            method:"POST",

            headers:{

                "Authorization":`Bearer ${apiKey}`,

                "Content-Type":"application/json",

                "HTTP-Referer":"https://github.com",

                "X-Title":"AI Service Desk Copilot"

            },

            body:JSON.stringify({

                model,

                temperature:0.2,

                max_tokens:1500,

                messages:[

                    {

                        role:"system",

                        content:"You are an ITIL v4 ServiceNow Incident Management expert."

                    },

                    {

                        role:"user",

                        content:prompt

                    }

                ]

            })

        }

    );

    if(!response.ok){

        throw new Error(

            await response.text()

        );

    }

    const json = await response.json();

    return json.choices[0].message.content;

}

export async function analyzeIncidentWithAI(fields) {

    console.log("========== AI DEBUG ==========");
    console.log("FIELDS RECEIVED:", fields);
    console.log("FIELD COUNT:", fields?.length);

    const prompt = buildIncidentPrompt(fields);

    console.log("PROMPT SENT TO OPENROUTER:");
    console.log(prompt);
    console.log("==============================");

    return await sendPrompt(prompt);

}
export async function generateRootCauseAI(fields){

    return await sendPrompt(

        buildRootCausePrompt(fields)

    );

}

export async function generateWorkNotesAI(fields){

    return await sendPrompt(

        buildWorkNotesPrompt(fields)

    );

}

export async function generateCustomerReplyAI(fields){

    return await sendPrompt(

        buildCustomerReplyPrompt(fields)

    );

}
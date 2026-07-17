// =========================================
// OPENROUTER CLIENT
// =========================================

"use strict";

import {

    buildIncidentPrompt

} from "./prompts.js";

export async function analyzeIncidentWithAI(fields){

    const settings=await chrome.storage.local.get([

        "openRouterApiKey",

        "openRouterModel"

    ]);

    const apiKey=settings.openRouterApiKey;

    if(!apiKey){

        throw new Error(

            "OpenRouter API Key is missing."

        );

    }

    const model=settings.openRouterModel ||

        "openai/gpt-oss-20b:free";

    const prompt=buildIncidentPrompt(fields);

    const response=await fetch(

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

                model:model,

                temperature:0.2,

                max_tokens:1500,

                messages:[

                    {

                        role:"system",

                        content:

                        "You are an ITIL v4 ServiceNow Incident Management expert."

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

        const error=await response.text();

        throw new Error(error);

    }

    const json=await response.json();

    return json.choices[0].message.content;

}
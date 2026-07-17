// =========================================
// OpenRouter Client
// =========================================

import { buildIncidentPrompt } from "./prompts.js";

export async function analyzeIncidentWithAI(fields) {

    const storage = await chrome.storage.local.get([
        "openRouterApiKey"
    ]);

    const apiKey = storage.openRouterApiKey;

    if (!apiKey) {

        throw new Error(
            "OpenRouter API Key is not configured."
        );

    }

    const prompt = buildIncidentPrompt(fields);

    const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {

            method: "POST",

            headers: {

                Authorization: `Bearer ${apiKey}`,

                "Content-Type": "application/json"

            },

            body: JSON.stringify({

                model: "openai/gpt-5-mini",

                messages: [

                    {
                        role: "user",
                        content: prompt
                    }

                ]

            })

        }
    );

    if (!response.ok) {

        throw new Error(
            "OpenRouter request failed."
        );

    }

    const json = await response.json();

    return json.choices[0].message.content;

}
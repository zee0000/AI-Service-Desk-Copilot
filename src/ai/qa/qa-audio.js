// =========================================================
// AI CALL QA — AUDIO ENGINE
// =========================================================
// Step 1:
// Uploaded call recording
//        ↓
// Base64 audio
//        ↓
// OpenRouter
//        ↓
// google/gemini-2.5-flash-lite
//        ↓
// Audio analysis / transcript
//
// This module intentionally does NOT perform Q1-Q17 QA scoring yet.
// =========================================================

"use strict";

const QA_AUDIO_MODEL = "google/gemini-2.5-flash-lite";

const OPENROUTER_URL =
  "https://openrouter.ai/api/v1/chat/completions";

// ---------------------------------------------------------
// FORMAT DETECTION
// ---------------------------------------------------------

function getAudioFormat(file) {
  const name = String(file?.name || "").toLowerCase();
  const type = String(file?.type || "").toLowerCase();

  if (type.includes("wav") || name.endsWith(".wav")) {
    return "wav";
  }

  if (
    type.includes("mpeg") ||
    type.includes("mp3") ||
    name.endsWith(".mp3")
  ) {
    return "mp3";
  }

  if (
    type.includes("aac") ||
    name.endsWith(".aac")
  ) {
    return "aac";
  }

  if (
    type.includes("ogg") ||
    name.endsWith(".ogg")
  ) {
    return "ogg";
  }

  if (
    type.includes("webm") ||
    name.endsWith(".webm")
  ) {
    return "webm";
  }

  if (
    type.includes("flac") ||
    name.endsWith(".flac")
  ) {
    return "flac";
  }

  if (
    type.includes("mp4") ||
    name.endsWith(".mp4")
  ) {
    return "mp4";
  }

  if (
    type.includes("m4a") ||
    name.endsWith(".m4a")
  ) {
    return "m4a";
  }

  return "";
}

// ---------------------------------------------------------
// FILE → BASE64
// ---------------------------------------------------------

async function fileToBase64(file) {
  if (!file) {
    throw new Error("No audio file was supplied.");
  }

  const buffer = await file.arrayBuffer();

  if (!buffer || buffer.byteLength === 0) {
    throw new Error("The selected audio file is empty.");
  }

  let binary = "";

  const bytes = new Uint8Array(buffer);

  const chunkSize = 0x8000;

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(
      i,
      Math.min(i + chunkSize, bytes.length)
    );

    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}

// ---------------------------------------------------------
// OPENROUTER SETTINGS
// ---------------------------------------------------------

async function getOpenRouterSettings() {
  if (
    typeof chrome === "undefined" ||
    !chrome.storage?.local
  ) {
    throw new Error(
      "Chrome storage is not available."
    );
  }

  const settings =
    await chrome.storage.local.get([
      "openRouterApiKey",
      "openRouterModel",
    ]);

  const apiKey =
    settings?.openRouterApiKey;

  if (!apiKey) {
    throw new Error(
      "OpenRouter API Key is missing. Configure it in Settings."
    );
  }

  return {
    apiKey,
    model: QA_AUDIO_MODEL,
  };
}

// ---------------------------------------------------------
// AUDIO ANALYSIS
// ---------------------------------------------------------

export async function analyzeQAAudio(
  file,
  options = {}
) {
  if (!file) {
    throw new Error(
      "Please provide an agent call recording."
    );
  }

  const format = getAudioFormat(file);

  if (!format) {
    throw new Error(
      "Unsupported audio format. Please use WAV, MP3, AAC, OGG, WebM, FLAC, M4A, or MP4."
    );
  }

  console.log(
    "========================================"
  );

  console.log(
    "QA AUDIO ANALYSIS — START"
  );

  console.log(
    "File:",
    file.name
  );

  console.log(
    "Type:",
    file.type
  );

  console.log(
    "Size:",
    file.size
  );

  console.log(
    "Format:",
    format
  );

  console.log(
    "Model:",
    QA_AUDIO_MODEL
  );

  console.log(
    "========================================"
  );

  const {
    apiKey,
    model,
  } =
    await getOpenRouterSettings();

  const audioBase64 =
    await fileToBase64(file);

  const instruction =
    options.instruction ||
    `
You are an expert IT Service Desk quality analyst.

Analyze the supplied customer-service call recording.

At this stage, DO NOT score the QA form.

Your job is only to understand the audio and produce
a reliable call transcript and audio observations.

Pay particular attention to:

1. What the customer says.
2. What the agent says.
3. The sequence of the conversation.
4. Whether the agent appears to listen.
5. Whether the agent interrupts the customer.
6. Whether the agent asks relevant questions.
7. Whether the agent explains actions clearly.
8. Whether the agent offers further assistance.
9. How the agent closes the call.
10. Professionalism and customer-service behavior.

IMPORTANT HUMAN-BEHAVIOR RULE:

Do NOT classify an agent as rude merely because their
voice is loud, energetic, deep, high-pitched, fast, or
emotionally expressive.

Evaluate professionalism from the agent's actual words,
behavior, interaction pattern, respect, interruptions,
language, and treatment of the customer.

Return ONLY valid JSON using this structure:

{
  "transcript": "",
  "speakers": [
    {
      "speaker": "",
      "content": ""
    }
  ],
  "callReference": "",
  "agentIdentity": {
    "name": "",
    "confidence": "",
    "evidence": "",
    "source": ""
  },
  "opening": {
    "detected": "",
    "evidence": ""
  },
  "closing": {
    "detected": "",
    "evidence": ""
  },
  "furtherAssistance": {
    "detected": "",
    "evidence": ""
  },
  "professionalHandling": {
    "assessment": "",
    "evidence": []
  },
  "customerIssue": "",
  "agentActions": [],
  "customerRequests": [],
  "technicalDetails": [],
  "importantEvents": [],
  "audioObservations": [],
  "confidence": ""
}

Rules:

- Do not invent information.
- Use only information supported by the recording.
- If something cannot be determined, use an empty string,
  empty array, or "UNDETERMINED".

AGENT IDENTITY EXTRACTION:

Try to identify the actual agent speaking in the recording.

Only identify the agent by name when the recording itself
provides reliable evidence, such as:

- The agent introduces themselves by name.
- The customer addresses the agent by name.
- Another speaker explicitly identifies the agent.
- The recording contains another reliable agent-identification statement.

Do NOT infer the agent's identity from:

- Voice characteristics.
- Accent.
- Voice similarity.
- Filename.
- ServiceNow ticket information.
- Assigned To information.
- External context.
- Previous recordings.

Never guess an agent's name.

If the recording does not reliably identify the agent, return:

"agentIdentity": {
  "name": "",
  "confidence": "UNDETERMINED",
  "evidence": "",
  "source": "not_identified"
}

If the recording reliably identifies the agent, return:

"agentIdentity": {
  "name": "Actual Agent Name",
  "confidence": "HIGH",
  "evidence": "Exact or concise evidence from the recording.",
  "source": "recording"
}

Do not score the agent.
- Do not make the final QA decision.
- Do not judge voice pitch, volume, accent, or speaking style
  as rude unless the actual conversational behavior supports
  that conclusion.
- Preserve important wording from the call when useful.
- Return valid JSON only.
`.trim();

  const messages = [
    {
      role: "system",
      content:
        "You are an enterprise IT Service Desk call-analysis specialist. Analyze only the supplied audio evidence."
    },
    {
      role: "user",
      content: [
        {
          type: "text",
          text: instruction,
        },
        {
          type: "input_audio",
          input_audio: {
            data: audioBase64,
            format,
          },
        },
      ],
    },
  ];

  console.log(
    "Sending QA audio request to OpenRouter..."
  );

  const response =
    await fetch(
      OPENROUTER_URL,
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
            "AI Service Desk Copilot - QA",
        },

        body: JSON.stringify({
          model,

          temperature:
            options.temperature ?? 0.1,

          max_tokens:
            options.maxTokens ?? 8000,

          messages,
        }),
      }
    );

  const json =
    await response.json();

  console.log(
    "========================================"
  );

  console.log(
    "QA AUDIO OPENROUTER RESPONSE"
  );

  console.log(
    "Status:",
    response.status
  );

  console.log(json);

  console.log(
    "========================================"
  );

  if (!response.ok) {
    throw new Error(
      json?.error?.message ||
      json?.message ||
      `OpenRouter audio request failed (${response.status}).`
    );
  }

  const raw =
    json?.choices?.[0]?.message?.content ||
    "";

  if (!raw) {
    throw new Error(
      "Gemini returned an empty audio analysis response."
    );
  }

  const cleaned =
    String(raw)
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

  let parsed;

  try {
    parsed = JSON.parse(cleaned);
  } catch (error) {
    console.warn(
      "QA audio response was not valid JSON."
    );

    parsed = {
      transcript: cleaned,
      speakers: [],
      callReference: "",
      agentIdentity: {
        name: "",
        confidence: "UNDETERMINED",
        evidence: "",
        source: "not_identified",
      },
      opening: {
        detected: "",
        evidence: "",
      },
      closing: {
        detected: "",
        evidence: "",
      },
      furtherAssistance: {
        detected: "",
        evidence: "",
      },
      professionalHandling: {
        assessment: "",
        evidence: [],
      },
      customerIssue: "",
      agentActions: [],
      customerRequests: [],
      technicalDetails: [],
      importantEvents: [],
      audioObservations: [],
      confidence: "UNDETERMINED",
    };
  }

  const result = {
    model,

    fileName:
      file.name || "",

    fileType:
      file.type || "",

    fileSize:
      Number(file.size) || 0,

    format,

    rawResponse: raw,

    transcript:
      String(parsed?.transcript || ""),

    speakers:
      Array.isArray(parsed?.speakers)
        ? parsed.speakers
        : [],

    callReference:
      String(parsed?.callReference || ""),

    agentIdentity:
      parsed?.agentIdentity &&
      typeof parsed.agentIdentity === "object"
        ? {
            name:
              String(
                parsed.agentIdentity.name || ""
              ).trim(),

            confidence:
              String(
                parsed.agentIdentity.confidence ||
                "UNDETERMINED"
              ).trim(),

            evidence:
              String(
                parsed.agentIdentity.evidence || ""
              ).trim(),

            source:
              String(
                parsed.agentIdentity.source ||
                "not_identified"
              ).trim(),
          }
        : {
            name: "",
            confidence: "UNDETERMINED",
            evidence: "",
            source: "not_identified",
          },

    opening:
      parsed?.opening || {
        detected: "",
        evidence: "",
      },

    closing:
      parsed?.closing || {
        detected: "",
        evidence: "",
      },

    furtherAssistance:
      parsed?.furtherAssistance || {
        detected: "",
        evidence: "",
      },

    professionalHandling:
      parsed?.professionalHandling || {
        assessment: "",
        evidence: [],
      },

    customerIssue:
      String(parsed?.customerIssue || ""),

    agentActions:
      Array.isArray(parsed?.agentActions)
        ? parsed.agentActions
        : [],

    customerRequests:
      Array.isArray(parsed?.customerRequests)
        ? parsed.customerRequests
        : [],

    technicalDetails:
      Array.isArray(parsed?.technicalDetails)
        ? parsed.technicalDetails
        : [],

    importantEvents:
      Array.isArray(parsed?.importantEvents)
        ? parsed.importantEvents
        : [],

    audioObservations:
      Array.isArray(parsed?.audioObservations)
        ? parsed.audioObservations
        : [],

    confidence:
      String(
        parsed?.confidence ||
        "UNDETERMINED"
      ),
  };

  console.log(
    "QA AUDIO ANALYSIS RESULT:",
    result
  );

  return result;
}

// ---------------------------------------------------------
// SIMPLE MODEL CHECK
// ---------------------------------------------------------

export function getQAAudioModel() {
  return QA_AUDIO_MODEL;
}

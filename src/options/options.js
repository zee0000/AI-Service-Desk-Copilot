// =========================================
// OPTIONS PAGE
// =========================================

import {
  getAISettings,
  saveAISettings,
} from "../storage/storage.js";

const apiKey = document.getElementById("apiKey");
const model = document.getElementById("model");
const temperature = document.getElementById("temperature");
const maxTokens = document.getElementById("maxTokens");
const vision = document.getElementById("vision");

const saveBtn = document.getElementById("saveBtn");
const testBtn = document.getElementById("testBtn");

const status = document.getElementById("status");

// =========================================
// LOAD SETTINGS
// =========================================

async function loadSettings() {
  const settings = await getAISettings();

  apiKey.value = settings.apiKey;

  model.value = settings.model;

  temperature.value = settings.temperature;

  maxTokens.value = settings.maxTokens;

  vision.checked = settings.visionEnabled;
}

// =========================================
// SAVE SETTINGS
// =========================================

saveBtn.onclick = async () => {
  await saveAISettings({
    apiKey: apiKey.value.trim(),

    model: model.value,

    temperature: Number(temperature.value),

    maxTokens: Number(maxTokens.value),

    visionEnabled: vision.checked,
  });

  status.innerText = "✅ Settings Saved Successfully";

  setTimeout(() => {
    status.innerText = "";
  }, 3000);
};

// =========================================
// TEST CONNECTION
// =========================================

testBtn.onclick = async () => {
  status.innerText = "Testing OpenRouter...";

  try {
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",

        headers: {
          Authorization: `Bearer ${apiKey.value.trim()}`,
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          model: model.value,

          messages: [
            {
              role: "user",
              content: "Reply with only the word OK.",
            },
          ],

          temperature: Number(temperature.value),

          max_tokens: 10,
        }),
      }
    );

    if (!response.ok) {
      throw new Error(await response.text());
    }

    const result = await response.json();

    console.log("OpenRouter Test Result:", result);

    status.innerText = "✅ OpenRouter Connection Successful";
  } catch (error) {
    console.error(error);

    status.innerText = "❌ Connection Failed";
  }

  setTimeout(() => {
    status.innerText = "";
  }, 5000);
};

// =========================================

loadSettings();
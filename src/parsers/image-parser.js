// =========================================
// IMAGE PARSER
// Uses OpenRouter Vision
// =========================================

import { ImageAI } from "../ai/image-ai.js";
import { getAISettings } from "../storage/storage.js";

export async function parseImageFile(file) {
  console.log("=================================");
  console.log("IMAGE AI STARTED");
  console.log(file.name);
  console.log("=================================");

  try {
    // Read your saved settings
    const settings = await getAISettings();

    if (!settings?.apiKey) {
      throw new Error("OpenRouter API Key not configured.");
    }

    if (!settings?.model) {
      throw new Error("OpenRouter model not configured.");
    }

    const imageAI = new ImageAI(
      settings.apiKey,
      settings.model
    );

    const result = await imageAI.analyze(file);

    return {
      success: true,

      type: "image",

      content: result.text || "",

      data: result,

      metadata: {
        fileName: file.name,
        mime: file.type,
        size: file.size,
      },
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,

      type: "image",

      content: "",

      error: error.message,
    };
  }
}
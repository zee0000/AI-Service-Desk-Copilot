// =========================================
// IMAGE INTELLIGENCE ENGINE
// =========================================

import { OpenRouterClient } from "./openrouter.js";

export class ImageAI {
  constructor(apiKey, model) {
    this.client = new OpenRouterClient(apiKey, model);
  }

  async analyze(file) {
    const image = await this.fileToBase64(file);

    const response = await this.client.chat([
      {
        role: "system",
        content: `
You are an expert IT Service Desk engineer.

Analyze the uploaded image.

Extract ALL useful technical information.

If text exists, perform OCR.

Return ONLY valid JSON.

{
  "text":"",
  "summary":"",
  "applications":[],
  "servers":[],
  "hostnames":[],
  "ipAddresses":[],
  "urls":[],
  "emails":[],
  "ticketNumbers":[],
  "errorMessages":[],
  "tables":[]
}
`,
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Analyze this image.",
          },
          {
            type: "image_url",
            image_url: {
              url: image,
            },
          },
        ],
      },
    ]);

    let content = response.choices[0].message.content.trim();

    // Remove Markdown code fences if present
    content = content
      .replace(/^```json/i, "")
      .replace(/^```/i, "")
      .replace(/```$/i, "")
      .trim();

    // Extract JSON if surrounded by extra text
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");

    if (start >= 0 && end >= start) {
      content = content.substring(start, end + 1);
    }

    return JSON.parse(content);
  }

  fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);

      reader.onerror = reject;

      reader.readAsDataURL(file);
    });
  }
}

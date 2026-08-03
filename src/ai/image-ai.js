// =========================================
// IMAGE INTELLIGENCE ENGINE
// =========================================

import { OpenRouterClient } from "./openrouter.js";

export class ImageAI {
  constructor(apiKey, model) {
    this.client = new OpenRouterClient(apiKey, model);
  }

  async analyze(file) {
    const base64 = await this.fileToBase64(file);

    const response = await this.client.chat([
      {
        role: "system",
        content: `
You are an expert IT Service Desk engineer.

Analyze screenshots and images.

Extract ALL visible information.

Return ONLY valid JSON.

JSON format:

{
  "text":"",
  "servers":[],
  "ipAddresses":[],
  "hostnames":[],
  "urls":[],
  "emails":[],
  "ticketNumbers":[],
  "errorMessages":[],
  "applications":[],
  "services":[],
  "tables":[],
  "summary":""
}
`
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Analyze this technical image."
          },
          {
            type: "image_url",
            image_url: {
              url: base64
            }
          }
        ]
      }
    ]);

    return JSON.parse(
      response.choices[0].message.content
    );
  }

  async fileToBase64(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);

      reader.readAsDataURL(file);
    });
  }
}
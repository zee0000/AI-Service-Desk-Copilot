// =========================================
// OPENROUTER CLIENT
// =========================================

export class OpenRouterClient {
  constructor(apiKey, model, options = {}) {
    this.apiKey = apiKey;
    this.model = model;

    this.temperature = options.temperature ?? 0.2;
    this.maxTokens = options.maxTokens ?? 4000;
  }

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
    console.log("Temperature:", this.temperature);
    console.log("Max Tokens:", this.maxTokens);
    console.log("Messages:", messages);
    console.log("======================================");

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",

        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          model: this.model,
          messages,
          temperature: this.temperature,
          max_tokens: this.maxTokens,
        }),
      }
    );

    const json = await response.json();

    console.log("======================================");
    console.log("OPENROUTER RESPONSE");
    console.log("Status:", response.status);
    console.log(json);
    console.log("======================================");

    if (!response.ok) {
      throw new Error(
        json?.error?.message ||
        json?.message ||
        "OpenRouter request failed."
      );
    }

    return json;
  }
}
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
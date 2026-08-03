// =========================================
// STORAGE HELPER
// =========================================

const DEFAULT_FIELDS = [
  "Number",
  "Short Description",
  "Priority",
  "State",
  "Assignment Group",
  "Assigned To",
  "Caller",
  "Category",
  "Subcategory",
  "Configuration Item",
  "Business Service",
  "Impact",
  "Urgency",
];

// =========================================
// FIELD SETTINGS
// =========================================

export async function loadSelectedFields() {
  return new Promise((resolve) => {
    chrome.storage.local.get(["selectedFields"], (result) => {
      if (!result.selectedFields || result.selectedFields.length === 0) {
        resolve(DEFAULT_FIELDS);
        return;
      }

      resolve(result.selectedFields);
    });
  });
}

export async function saveSelectedFields(fields) {
  return new Promise((resolve) => {
    chrome.storage.local.set(
      {
        selectedFields: fields,
      },
      () => resolve(true)
    );
  });
}

// =========================================
// AI SETTINGS
// =========================================

export async function getAISettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(
      [
        "openrouterApiKey",
        "openrouterModel",
        "temperature",
        "maxTokens",
        "visionEnabled",
      ],
      (result) => {
        resolve({
          apiKey: result.openrouterApiKey || "",

          model:
            result.openrouterModel ||
            "google/gemini-2.5-flash",

          temperature:
            result.temperature ?? 0.2,

          maxTokens:
            result.maxTokens ?? 4000,

          visionEnabled:
            result.visionEnabled ?? true,
        });
      }
    );
  });
}

export async function saveAISettings(settings) {
  return new Promise((resolve) => {
    chrome.storage.local.set(
      {
        openrouterApiKey: settings.apiKey,
        openrouterModel: settings.model,
        temperature: settings.temperature,
        maxTokens: settings.maxTokens,
        visionEnabled: settings.visionEnabled,
      },
      () => resolve(true)
    );
  });
}
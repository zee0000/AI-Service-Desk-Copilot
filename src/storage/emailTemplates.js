// =========================================
// EMAIL TEMPLATE STORAGE
// =========================================

"use strict";

const STORAGE_KEY = "emailTemplates";

// =========================================
// GET ALL TEMPLATES
// =========================================

export async function getEmailTemplates() {
  const data = await chrome.storage.local.get(STORAGE_KEY);

  return data[STORAGE_KEY] || [];
}

// =========================================
// SAVE TEMPLATE
// =========================================

export async function saveEmailTemplate(template) {
  const templates = await getEmailTemplates();

  templates.unshift(template);

  await chrome.storage.local.set({
    [STORAGE_KEY]: templates,
  });
}

// =========================================
// DELETE TEMPLATE
// =========================================

export async function deleteEmailTemplate(id) {
  let templates = await getEmailTemplates();

  templates = templates.filter((item) => item.id !== id);

  await chrome.storage.local.set({
    [STORAGE_KEY]: templates,
  });
}

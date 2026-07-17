// ==========================================
// AI Service Desk Copilot
// sidepanel.js
// ==========================================

"use strict";

import { analyzeIncidentWithAI } from "../ai/openrouter.js";
import { parseAIResponse } from "../ai/parser.js";

// ==========================================
// Global State
// ==========================================

let currentIncident = null;

// ==========================================
// Elements
// ==========================================

const currentPage = document.getElementById("currentPage");

const dashboardSection = document.getElementById("dashboardSection");
const incidentSection = document.getElementById("incidentSection");
const aiSection = document.getElementById("aiSection");
const settingsSection = document.getElementById("settingsSection");

const navDashboard = document.getElementById("navDashboard");
const navIncident = document.getElementById("navIncident");
const navAI = document.getElementById("navAI");
const navSettings = document.getElementById("navSettings");

const incidentContainer =
    document.getElementById("incidentContainer");

const aiLoading =
    document.getElementById("aiLoading");

const aiResponse =
    document.getElementById("aiResponse");

const apiKeyInput =
    document.getElementById("apiKey");

const modelInput =
    document.getElementById("modelName");

const btnSaveSettings =
    document.getElementById("btnSaveSettings");

const btnAnalyzeIncident =
    document.getElementById("btnAnalyzeIncident");

const btnSummarize =
    document.getElementById("btnSummarize");

const btnRootCause =
    document.getElementById("btnRootCause");

const btnWorkNotes =
    document.getElementById("btnWorkNotes");

const btnCustomerReply =
    document.getElementById("btnCustomerReply");

// ==========================================
// Init
// ==========================================

document.addEventListener(
    "DOMContentLoaded",
    initialize
);

// ==========================================

async function initialize() {

    await loadCurrentTab();

    await loadSettings();

    registerEvents();

}

// ==========================================
// Register Events
// ==========================================

function registerEvents() {

    navDashboard.addEventListener("click", () => {

        showSection("dashboard");

    });

    navIncident.addEventListener("click", () => {

        showSection("incident");

    });

    navAI.addEventListener("click", () => {

        showSection("ai");

    });

    navSettings.addEventListener("click", () => {

        showSection("settings");

    });

    btnSaveSettings.addEventListener(

        "click",

        saveSettings

    );

    btnAnalyzeIncident.addEventListener(

        "click",

        analyzeIncident

    );

    btnSummarize.addEventListener(

        "click",

        summarizeIncident

    );

    btnRootCause.addEventListener(

        "click",

        generateRootCause

    );

    btnWorkNotes.addEventListener(

        "click",

        generateWorkNotes

    );

    btnCustomerReply.addEventListener(

        "click",

        generateCustomerReply

    );

}

// ==========================================
// Navigation
// ==========================================

function showSection(section) {

    dashboardSection.classList.add("hidden");
    incidentSection.classList.add("hidden");
    aiSection.classList.add("hidden");
    settingsSection.classList.add("hidden");

    navDashboard.classList.remove("active");
    navIncident.classList.remove("active");
    navAI.classList.remove("active");
    navSettings.classList.remove("active");

    switch (section) {

        case "dashboard":

            dashboardSection.classList.remove("hidden");
            navDashboard.classList.add("active");

            break;

        case "incident":

            incidentSection.classList.remove("hidden");
            navIncident.classList.add("active");

            break;

        case "ai":

            aiSection.classList.remove("hidden");
            navAI.classList.add("active");

            break;

        case "settings":

            settingsSection.classList.remove("hidden");
            navSettings.classList.add("active");

            break;

    }

}

// ==========================================
// Current Browser Tab
// ==========================================

async function loadCurrentTab() {

    try {

        const tabs = await chrome.tabs.query({

            active: true,
            currentWindow: true

        });

        if (!tabs.length) {

            currentPage.textContent = "No active tab.";

            return;

        }

        currentPage.textContent = tabs[0].url;

    }

    catch (error) {

        console.error(error);

        currentPage.textContent = "Unable to detect current page.";

    }

}

// ==========================================
// Settings
// ==========================================

async function saveSettings() {

    try {

        await chrome.storage.local.set({

            openRouterApiKey:
                apiKeyInput.value.trim(),

            openRouterModel:
                modelInput.value.trim()

        });

        alert("Settings saved successfully.");

    }

    catch (error) {

        console.error(error);

        alert(error.message);

    }

}

async function loadSettings() {

    try {

        const data = await chrome.storage.local.get([

            "openRouterApiKey",

            "openRouterModel"

        ]);

        apiKeyInput.value =

            data.openRouterApiKey || "";

        modelInput.value =

            data.openRouterModel ||

            "openai/gpt-oss-20b:free";

    }

    catch (error) {

        console.error(error);

    }

}


// ==========================================
// Analyze ServiceNow Incident
// ==========================================

async function analyzeIncident() {

    try {

        const tabs = await chrome.tabs.query({

            active: true,
            currentWindow: true

        });

        if (!tabs.length) {

            alert("No active tab found.");

            return;

        }

        const response = await chrome.tabs.sendMessage(

            tabs[0].id,

            {

                type: "GET_INCIDENT_DATA"

            }

        );

        if (!response.success) {

            alert("Unable to retrieve incident.");

            return;

        }

        if (!response.incident) {

            alert("This page is not a ServiceNow Incident.");

            return;

        }

        currentIncident = response.incident;

        renderIncident(

            currentIncident.fields

        );

        showSection("incident");

    }

    catch (error) {

        console.error(error);

        alert(error.message);

    }

}
// ==========================================
// Render Incident
// ==========================================

function renderIncident(fields) {

    incidentContainer.innerHTML = "";

    fields.forEach(field => {

        const card = document.createElement("div");

        card.className = "incident-card";

        card.innerHTML = `

            <div class="incident-card-header">

                <span class="incident-icon">

                    ${getFieldIcon(field.name)}

                </span>

                <span class="incident-title">

                    ${escapeHtml(field.name)}

                </span>

            </div>

            <div class="incident-card-value">

                ${escapeHtml(field.value || "-")}

            </div>

        `;

        incidentContainer.appendChild(card);

    });

}
// ==========================================
// Loading
// ==========================================

function showLoading() {

    aiLoading.classList.remove("hidden");

    aiResponse.innerHTML = "";

}

function hideLoading() {

    aiLoading.classList.add("hidden");

}
// ==========================================
// AI Summary
// ==========================================

async function summarizeIncident() {

    try {

        if (!currentIncident) {

            await analyzeIncident();

        }

        if (!currentIncident) {

            return;

        }

        showSection("ai");

        showLoading();

        const result = await analyzeIncidentWithAI(

            currentIncident.fields

        );

        hideLoading();

        renderAIResponse(result);

    }

    catch (error) {

        console.error(error);

        hideLoading();

        aiResponse.innerHTML = `

            <div class="ai-card">

                <h3>Error</h3>

                <p>${escapeHtml(error.message)}</p>

            </div>

        `;

    }

}
// ==========================================
// Render AI Response
// ==========================================

function renderAIResponse(text) {

    aiResponse.innerHTML = "";

    const sections = parseAIResponse(text);

    sections.forEach(section => {

        const card = document.createElement("div");

        card.className = "ai-card";

        card.innerHTML = `

            <h3>

                ${escapeHtml(section.title)}

            </h3>

            <p>

                ${escapeHtml(section.content)}

            </p>

        `;

        aiResponse.appendChild(card);

    });

}
// ==========================================
// Escape HTML
// ==========================================

function escapeHtml(value) {

    return String(value)

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#39;");

}
// ==========================================
// Root Cause Analysis
// ==========================================

async function generateRootCause() {

    try {

        if (!currentIncident) {

            await analyzeIncident();

        }

        if (!currentIncident) return;

        showSection("ai");

        showLoading();

        const prompt = `
You are an ITSM expert.

Analyze this ServiceNow incident and provide:

1. Probable Root Cause
2. Technical Explanation
3. Confidence Level (High/Medium/Low)
4. Recommended Permanent Fix

${JSON.stringify(currentIncident.fields, null, 2)}
`;

        const result = await analyzeIncidentWithAI(prompt);

        hideLoading();

        renderAIResponse(result);

    }

    catch (error) {

        console.error(error);

        hideLoading();

    }

}
// ==========================================
// Root Cause Analysis
// ==========================================

async function generateRootCause() {

    try {

        if (!currentIncident) {

            await analyzeIncident();

        }

        if (!currentIncident) return;

        showSection("ai");

        showLoading();

        const prompt = `
You are an ITSM expert.

Analyze this ServiceNow incident and provide:

1. Probable Root Cause
2. Technical Explanation
3. Confidence Level (High/Medium/Low)
4. Recommended Permanent Fix

${JSON.stringify(currentIncident.fields, null, 2)}
`;

        const result = await analyzeIncidentWithAI(prompt);

        hideLoading();

        renderAIResponse(result);

    }

    catch (error) {

        console.error(error);

        hideLoading();

    }

}
// ==========================================
// Generate Work Notes
// ==========================================

async function generateWorkNotes() {

    try {

        if (!currentIncident) {

            await analyzeIncident();

        }

        if (!currentIncident) return;

        showSection("ai");

        showLoading();

        const prompt = `
Generate professional ServiceNow work notes.

Include:

• Investigation
• Troubleshooting
• Findings
• Resolution
• Next Action

${JSON.stringify(currentIncident.fields, null, 2)}
`;

        const result = await analyzeIncidentWithAI(prompt);

        hideLoading();

        renderAIResponse(result);

    }

    catch (error) {

        console.error(error);

        hideLoading();

    }

}
// ==========================================
// Customer Reply
// ==========================================

async function generateCustomerReply() {

    try {

        if (!currentIncident) {

            await analyzeIncident();

        }

        if (!currentIncident) return;

        showSection("ai");

        showLoading();

        const prompt = `
Write a professional customer update.

Requirements:

- Friendly
- Professional
- No technical jargon
- Explain current status
- Mention next steps

${JSON.stringify(currentIncident.fields, null, 2)}
`;

        const result = await analyzeIncidentWithAI(prompt);

        hideLoading();

        renderAIResponse(result);

    }

    catch (error) {

        console.error(error);

        hideLoading();

    }

}
// ==========================================
// Copy to Clipboard
// ==========================================

async function copyToClipboard(text) {

    try {

        await navigator.clipboard.writeText(text);

        alert("Copied to clipboard.");

    }

    catch (error) {

        console.error(error);

    }

}
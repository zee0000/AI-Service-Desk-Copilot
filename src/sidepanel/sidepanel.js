// ==========================================
// AI Service Desk Copilot
// sidepanel.js
// ==========================================

"use strict";

import {

    analyzeIncidentWithAI,
    generateRootCauseAI,
    generateWorkNotesAI,
    generateCustomerReplyAI

} from "../ai/openrouter.js";
import { parseAIResponse } from "../ai/parser.js";

// ==========================================
// Global State
// ==========================================

let currentIncident = null;
let lastAIAction = "summary";
let lastResponse = "";
let requestStartTime = 0;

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

    requestStartTime = Date.now();

    aiLoading.classList.remove("hidden");

    aiResponse.innerHTML = `
        <div class="ai-card loading-card">

            <h3>🤖 AI is thinking...</h3>

            <p>Please wait while OpenRouter analyzes your incident.</p>

        </div>
    `;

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

lastAIAction = "summary";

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

function renderAIResponse(response) {

    lastResponse = response;

    aiResponse.innerHTML = "";

    const elapsed = (

        (Date.now() - requestStartTime) / 1000

    ).toFixed(1);

    const sections = parseAIResponse(response);

    const header = document.createElement("div");

    header.className = "ai-card";

    header.innerHTML = `

        <div style="display:flex;justify-content:space-between;align-items:center;">

            <div>

                <h3>🤖 AI Response</h3>

                <small>

                    Generated in ${elapsed}s

                </small>

            </div>

            <div>

                <button id="copyAIResponse">

                    📋 Copy

                </button>

                <button id="regenerateAI">

                    🔄 Regenerate

                </button>

            </div>

        </div>

    `;

    aiResponse.appendChild(header);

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

    document

        .getElementById("copyAIResponse")

        .addEventListener(

            "click",

            () => copyToClipboard(lastResponse)

        );

    document

        .getElementById("regenerateAI")

        .addEventListener(

            "click",

            regenerateLastAction

        );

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

        if (!currentIncident) {

            return;

        }

        showSection("ai");

lastAIAction = "root";

showLoading();

const result = await generateRootCauseAI(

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
// Generate Work Notes
// ==========================================

async function generateWorkNotes() {

    try {

        if (!currentIncident) {

            await analyzeIncident();

        }

        if (!currentIncident) {

            return;

        }

        showSection("ai");

lastAIAction = "worknotes";

showLoading();

const result = await generateWorkNotesAI(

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
// Customer Reply
// ==========================================

async function generateCustomerReply() {

    try {

        if (!currentIncident) {

            await analyzeIncident();

        }

        if (!currentIncident) {

            return;

        }

        showSection("ai");

lastAIAction = "customer";

showLoading();

const result = await generateCustomerReplyAI(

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
async function regenerateLastAction() {

    switch(lastAIAction){

        case "summary":

            await summarizeIncident();

            break;

        case "root":

            await generateRootCause();

            break;

        case "worknotes":

            await generateWorkNotes();

            break;

        case "customer":

            await generateCustomerReply();

            break;

    }

}
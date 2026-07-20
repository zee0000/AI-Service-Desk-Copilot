// =========================================
// AI SERVICE DESK COPILOT V2
// SIDEPANEL
// =========================================

"use strict";

import {

    analyzeIncidentWithAI,
    generateRootCauseAI,
    generateWorkNotesAI,
    generateCustomerReplyAI

} from "../ai/openrouter.js";

// =========================================
// GLOBALS
// =========================================

let currentIncident = null;

let currentAIResponse = "";

let lastAIAction = "summary";

// =========================================
// DOM
// =========================================

const dashboardSection =
document.getElementById("dashboardSection");

const incidentSection =
document.getElementById("incidentSection");

const aiSection =
document.getElementById("aiSection");

const settingsSection =
document.getElementById("settingsSection");

const incidentContainer =
document.getElementById("incidentContainer");

const aiResponse =
document.getElementById("aiResponse");

const currentPage =
document.getElementById("currentPage");

// =========================================
// INIT
// =========================================

window.addEventListener(

    "DOMContentLoaded",

    initialize

);

async function initialize(){

    registerEvents();

    await loadCurrentTab();

    console.log("Sidepanel V2 Ready");

}
// =========================================
// REGISTER EVENTS
// =========================================

function registerEvents(){

    document

    .getElementById("btnDashboard")

    ?.addEventListener(

        "click",

        ()=>showSection("dashboard")

    );

    document

    .getElementById("btnIncident")

    ?.addEventListener(

        "click",

        ()=>showSection("incident")

    );

    document

    .getElementById("btnAI")

    ?.addEventListener(

        "click",

        ()=>showSection("ai")

    );

    document

    .getElementById("btnSettings")

    ?.addEventListener(

        "click",

        ()=>showSection("settings")

    );

    document

    .getElementById("btnAnalyze")

    ?.addEventListener(

        "click",

        analyzeIncident

    );

    document

    .getElementById("btnSummary")

    ?.addEventListener(

        "click",

        summarizeIncident

    );

    document

    .getElementById("btnRootCause")

    ?.addEventListener(

        "click",

        generateRootCause

    );

    document

    .getElementById("btnWorkNotes")

    ?.addEventListener(

        "click",

        generateWorkNotes

    );

    document

    .getElementById("btnCustomerReply")

    ?.addEventListener(

        "click",

        generateCustomerReply

    );

}
// =========================================
// LOAD CURRENT TAB
// =========================================

async function loadCurrentTab() {

    const [tab] = await chrome.tabs.query({

        active: true,

        currentWindow: true

    });

    if (!tab) return;

    currentPage.textContent = tab.url;

}

// =========================================
// SHOW SECTION
// =========================================

function showSection(section) {

    dashboardSection?.classList.add("hidden");
    incidentSection?.classList.add("hidden");
    aiSection?.classList.add("hidden");
    settingsSection?.classList.add("hidden");

    switch (section) {

        case "dashboard":

            dashboardSection?.classList.remove("hidden");

            break;

        case "incident":

            incidentSection?.classList.remove("hidden");

            break;

        case "ai":

            aiSection?.classList.remove("hidden");

            break;

        case "settings":

            settingsSection?.classList.remove("hidden");

            break;

    }

}

// =========================================
// ANALYZE INCIDENT
// =========================================

async function analyzeIncident() {

    try {

        const [tab] = await chrome.tabs.query({

            active: true,

            currentWindow: true

        });

        const response = await chrome.tabs.sendMessage(

            tab.id,

            {

                type: "ANALYZE_PAGE"

            }

        );

        console.log(response);

        if (

            !response ||

            !response.success ||

            !response.incident

        ) {

            alert("Unable to read ServiceNow incident.");

            return;

        }

        currentIncident = response.incident;

        renderIncident();

        showSection("incident");

    }

    catch (e) {

        console.error(e);

        alert(e.message);

    }

}

// =========================================
// RENDER INCIDENT
// =========================================

function renderIncident() {

    incidentContainer.innerHTML = "";

    if (

        !currentIncident ||

        !currentIncident.fields

    ) {

        incidentContainer.innerHTML =

            "<p>No incident loaded.</p>";

        return;

    }

    currentIncident.fields.forEach(field => {

        const row = document.createElement("div");

        row.className = "incident-row";

        row.innerHTML = `

            <div class="field-name">

                ${escapeHtml(field.name)}

            </div>

            <div class="field-value">

                ${escapeHtml(field.value)}

            </div>

        `;

        incidentContainer.appendChild(row);

    });

}
// =========================================
// SUMMARY
// =========================================

async function summarizeIncident() {

    if (!currentIncident) {

        await analyzeIncident();

    }

    if (!currentIncident) return;

    lastAIAction = "summary";

    showSection("ai");

    showLoading();

    try {

        const result = await analyzeIncidentWithAI(

            currentIncident.fields

        );

        currentAIResponse = result;

        hideLoading();

        renderAIResponse(result);

    }

    catch (error) {

        hideLoading();

        console.error(error);

        aiResponse.innerHTML = `

            <div class="ai-card error">

                <h3>AI Error</h3>

                <p>${escapeHtml(error.message)}</p>

            </div>

        `;

    }

}

// =========================================
// ROOT CAUSE
// =========================================

async function generateRootCause() {

    if (!currentIncident) {

        await analyzeIncident();

    }

    if (!currentIncident) return;

    lastAIAction = "root";

    showSection("ai");

    showLoading();

    try {

        const result = await generateRootCauseAI(

            currentIncident.fields

        );

        currentAIResponse = result;

        hideLoading();

        renderAIResponse(result);

    }

    catch (error) {

        hideLoading();

        console.error(error);

    }

}

// =========================================
// WORK NOTES
// =========================================

async function generateWorkNotes() {

    if (!currentIncident) {

        await analyzeIncident();

    }

    if (!currentIncident) return;

    lastAIAction = "worknotes";

    showSection("ai");

    showLoading();

    try {

        const result = await generateWorkNotesAI(

            currentIncident.fields

        );

        currentAIResponse = result;

        hideLoading();

        renderAIResponse(result);

    }

    catch (error) {

        hideLoading();

        console.error(error);

    }

}

// =========================================
// CUSTOMER UPDATE
// =========================================

async function generateCustomerReply() {

    if (!currentIncident) {

        await analyzeIncident();

    }

    if (!currentIncident) return;

    lastAIAction = "customer";

    showSection("ai");

    showLoading();

    try {

        const result = await generateCustomerReplyAI(

            currentIncident.fields

        );

        currentAIResponse = result;

        hideLoading();

        renderAIResponse(result);

    }

    catch (error) {

        hideLoading();

        console.error(error);

    }

}

// =========================================
// LOADING
// =========================================

function showLoading() {

    aiResponse.innerHTML = `

        <div class="loading-box">

            <div class="loader"></div>

            <p>AI is analyzing the incident...</p>

        </div>

    `;

}

function hideLoading() {

}

// =========================================
// RENDER AI RESPONSE
// =========================================

function renderAIResponse(text) {

    aiResponse.innerHTML = `

        <div class="ai-card">

            <div class="ai-toolbar">

                <button id="btnCopyAI">

                    📋 Copy

                </button>

                <button id="btnRegenerateAI">

                    🔄 Regenerate

                </button>

            </div>

            <pre class="ai-output">

${escapeHtml(text)}

            </pre>

        </div>

    `;

    document

        .getElementById("btnCopyAI")

        .addEventListener(

            "click",

            copyAIResponse

        );

    document

        .getElementById("btnRegenerateAI")

        .addEventListener(

            "click",

            regenerateAI

        );

}
// =========================================
// COPY AI RESPONSE
// =========================================

async function copyAIResponse() {

    if (!currentAIResponse) return;

    try {

        await navigator.clipboard.writeText(

            currentAIResponse

        );

        alert("AI response copied.");

    }

    catch (e) {

        console.error(e);

    }

}

// =========================================
// REGENERATE
// =========================================

async function regenerateAI() {

    switch (lastAIAction) {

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

// =========================================
// SAVE SETTINGS
// =========================================

async function saveSettings() {

    const apiKey =

        document

        .getElementById("apiKey")

        ?.value

        ?.trim();

    const model =

        document

        .getElementById("modelName")

        ?.value

        ?.trim();

    await chrome.storage.local.set({

        openRouterApiKey: apiKey,

        openRouterModel: model

    });

    alert("Settings Saved.");

}

// =========================================
// LOAD SETTINGS
// =========================================

async function loadSettings() {

    const settings =

        await chrome.storage.local.get([

            "openRouterApiKey",

            "openRouterModel"

        ]);

    if (

        document.getElementById("apiKey")

    ) {

        document.getElementById("apiKey").value =

            settings.openRouterApiKey ||

            "";

    }

    if (

        document.getElementById("modelName")

    ) {

        document.getElementById("modelName").value =

            settings.openRouterModel ||

            "openai/gpt-oss-20b:free";

    }

}

// =========================================
// HTML ESCAPE
// =========================================

function escapeHtml(text) {

    if (!text) return "";

    return text

        .replace(/&/g,"&amp;")

        .replace(/</g,"&lt;")

        .replace(/>/g,"&gt;")

        .replace(/"/g,"&quot;")

        .replace(/'/g,"&#039;");

}

// =========================================
// APPLY THEME
// =========================================

async function applyTheme(theme) {

    document.documentElement

        .setAttribute(

            "data-theme",

            theme

        );

    await chrome.storage.local.set({

        selectedTheme: theme

    });

}

// =========================================
// LOAD THEME
// =========================================

async function loadTheme() {

    const settings =

        await chrome.storage.local.get([

            "selectedTheme"

        ]);

    applyTheme(

        settings.selectedTheme ||

        "microsoft"

    );

}

// =========================================
// STARTUP
// =========================================

(async () => {

    await loadSettings();

    await loadTheme();

})();
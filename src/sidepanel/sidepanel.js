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

document.addEventListener(
    "DOMContentLoaded",
    initialize
);

async function initialize() {

    console.log("STEP 1");

    try {

        console.log("STEP 2");

        registerEvents();

        console.log("STEP 3");

        await loadCurrentTab();

        // Load saved theme
        await loadTheme();

        console.log("STEP 4");

        console.log("Sidepanel Ready");

    }
    catch (e) {

        console.error("INITIALIZE FAILED", e);

    }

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
    document
    .getElementById("btnSave")
    ?.addEventListener(
        "click",
        saveSettings
    );
    document

.getElementById("themeSelect")

?.addEventListener(

    "change",

    changeTheme

    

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

        if (!tab) {

            alert("No active tab found.");

            return;

        }

        // ---------------------------------
        // Ensure content script is injected
        // ---------------------------------

        const ensure = await chrome.runtime.sendMessage({

            type: "ENSURE_CONTENT_SCRIPT",

            tabId: tab.id

        });

        if (!ensure || !ensure.success) {

            alert("Unable to inject content script.");

            return;

        }

        // Give Chrome a moment after injection
        await new Promise(resolve => setTimeout(resolve, 300));

        // ---------------------------------
        // Read ServiceNow page
        // ---------------------------------

        const response = await chrome.tabs.sendMessage(

            tab.id,

            {

                type: "ANALYZE_PAGE"

            }

        );

        console.log("Incident Response:", response);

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

    catch (error) {

        console.error(error);

        alert(error.message);

    }

}
// =========================================
// RENDER INCIDENT
// =========================================

function renderIncident() {

    incidentContainer.innerHTML = "";

    if (
        !currentIncident ||
        !currentIncident.fields ||
        currentIncident.fields.length === 0
    ) {

        incidentContainer.innerHTML = `
            <div class="empty-state">
                No incident information found.
            </div>
        `;

        return;

    }

    const groups = [

        {
            title: "📋 General Information",
            fields: [
                "number",
                "caller",
                "company",
                "location",
                "department",
                "country",
                "timeZone"
            ]
        },

        {
            title: "👨‍💻 Assignment",
            fields: [
                "opened",
                "openedBy",
                "assignmentGroup",
                "assignedTo",
                "state",
                "substate"
            ]
        },

        {
            title: "⚡ Priority & Classification",
            fields: [
                "priority",
                "impact",
                "urgency",
                "businessService",
                "configurationItem",
                "category",
                "subcategory"
            ]
        },

        {
            title: "📝 Description",
            fields: [
                "shortDescription",
                "description"
            ]
        },

        {
            title: "📒 Notes",
            fields: [
                "workNotes",
                "additionalComments"
            ]
        },

        {
            title: "✅ Closure",
            fields: [
                "closeCode",
                "closeNotes"
            ]
        }

    ];

    const normalize = text =>
        text
            .replace(/\s+/g, "")
            .replace(/[()/-]/g, "")
            .toLowerCase();

    groups.forEach(group => {

        const card = document.createElement("div");

        card.className = "incident-card";

        card.innerHTML = `
            <div class="incident-card-title">

                ${group.title}

            </div>
        `;

        let hasFields = false;

        group.fields.forEach(key => {

            const field = currentIncident.fields.find(f => {

                return normalize(f.name) === normalize(key);

            });

            if (!field) return;

            hasFields = true;

            card.innerHTML += `

                <div class="incident-row">

                    <div class="incident-label">

                        ${beautifyField(field.name)}

                    </div>

                    <div class="incident-value">

                        ${escapeHtml(field.value)}

                    </div>

                </div>

            `;

        });

        if (hasFields) {

            incidentContainer.appendChild(card);

        }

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

function beautifyField(name) {

    return name

        .replace(/([A-Z])/g, " $1")

        .replace(/\b\w/g, c => c.toUpperCase())

        .trim();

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

// =========================================
// THEME
// =========================================

async function changeTheme(e){

    const theme = e.target.value;

    document.body.setAttribute(

        "data-theme",

        theme

    );

    await chrome.storage.local.set({

        theme

    });

}

async function loadTheme(){

    const data =

        await chrome.storage.local.get(

            "theme"

        );

    const theme =

        data.theme ||

        "light";

    document.body.setAttribute(

        "data-theme",

        theme

    );

    const selector =

        document.getElementById(

            "themeSelect"

        );

    if(selector){

        selector.value = theme;

    }

}
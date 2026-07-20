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
    const themeSelect =
    document.getElementById("themeSelect");

const btnApplyTheme =
    document.getElementById("btnApplyTheme");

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

    const customThemePanel =
    document.getElementById("customThemePanel");

const btnSaveCustomTheme =
    document.getElementById("btnSaveCustomTheme");

const primaryColor =
    document.getElementById("primaryColor");

const secondaryColor =
    document.getElementById("secondaryColor");

const accentColor =
    document.getElementById("accentColor");

const backgroundColor =
    document.getElementById("backgroundColor");

const surfaceColor =
    document.getElementById("surfaceColor");

const textColor =
    document.getElementById("textColor");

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

await applyTheme();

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

   btnApplyTheme.addEventListener(

    "click",

    applySelectedTheme

);
function toggleCustomTheme(){

    if(themeSelect.value==="custom"){

        customThemePanel.classList.remove("hidden");

    }else{

        customThemePanel.classList.add("hidden");

    }

}
async function saveCustomTheme(){

    const theme={

        primary:primaryColor.value,

        secondary:secondaryColor.value,

        accent:accentColor.value,

        background:backgroundColor.value,

        surface:surfaceColor.value,

        text:textColor.value,

        border:"#d9dee8"

    };

    await chrome.storage.local.set({

        theme

    });

    await applyTheme();

    alert("Custom theme saved.");

}
themeSelect.addEventListener(

    "change",

    toggleCustomTheme

);

btnSaveCustomTheme.addEventListener(

    "click",

    saveCustomTheme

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

        const [tab] = await chrome.tabs.query({

            active: true,
            currentWindow: true

        });

        if (!tab) {

            alert("No active tab found.");

            return;

        }

        try {

            await chrome.scripting.executeScript({

                target: {

                    tabId: tab.id

                },

                files: [

                    "src/content/content.js"

                ]

            });

        }

        catch (e) {

            console.log("Content script already loaded.");

        }

        const response = await chrome.tabs.sendMessage(

            tab.id,

            {

                type: "ANALYZE_PAGE"

            }

        );

        console.log("Analyze Response:", response);

        if (!response) {

    alert("No response from content script.");

    return;

}

console.log("FULL RESPONSE:", response);

currentIncident = response.incident || response;

if (!currentIncident.fields || !currentIncident.fields.length) {

    alert("No incident fields were received.");

    console.log(currentIncident);

    return;

}

console.log("CURRENT INCIDENT:", currentIncident);

console.log("FIELDS:", currentIncident.fields);

renderIncident(currentIncident.fields);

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

console.log("FIELDS SENT TO AI:", currentIncident.fields);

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

console.log("FIELDS SENT TO AI (ROOT):", currentIncident.fields);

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

console.log("FIELDS SENT TO AI (WORK NOTES):", currentIncident.fields);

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

console.log("FIELDS SENT TO AI (CUSTOMER):", currentIncident.fields);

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
// ==========================================
// Field Icons
// ==========================================

function getFieldIcon(fieldName) {

    const name = fieldName.toLowerCase();

    if (name.includes("number")) return "🎫";
    if (name.includes("short")) return "📝";
    if (name.includes("description")) return "📄";
    if (name.includes("caller")) return "👤";
    if (name.includes("assigned")) return "👨‍💻";
    if (name.includes("assignment")) return "👥";
    if (name.includes("priority")) return "🚨";
    if (name.includes("impact")) return "📈";
    if (name.includes("urgency")) return "⚡";
    if (name.includes("state")) return "📌";
    if (name.includes("category")) return "📂";
    if (name.includes("subcategory")) return "📁";
    if (name.includes("configuration")) return "💻";
    if (name.includes("service")) return "🌐";
    if (name.includes("opened")) return "📅";
    if (name.includes("updated")) return "🔄";
    if (name.includes("work")) return "🛠️";
    if (name.includes("close")) return "✅";

    return "📌";
}
// ==========================================
// Apply Theme
// ==========================================

async function applyTheme(){

    const settings = await chrome.storage.local.get([

        "theme"

    ]);

    if(!settings.theme){

        return;

    }

    const theme = settings.theme;

    const root = document.documentElement;

    Object.keys(theme).forEach(key=>{

        root.style.setProperty(

            `--${key}`,

            theme[key]

        );

    });

}
// ==========================================
// Apply Selected Theme
// ==========================================

async function applySelectedTheme(){

    const themes = {

        microsoft:{

            primary:"#0f62fe",
            secondary:"#2563eb",
            accent:"#06b6d4",
            background:"#f5f7fb",
            surface:"#ffffff",
            text:"#1f2937",
            border:"#d9dee8"

        },

        servicenow:{

            primary:"#81b441",
            secondary:"#5c8a2d",
            accent:"#4caf50",
            background:"#f5faf2",
            surface:"#ffffff",
            text:"#1f2937",
            border:"#cfe3bf"

        },

        vscode:{

            primary:"#007acc",
            secondary:"#005a9e",
            accent:"#00bcf2",
            background:"#1e1e1e",
            surface:"#252526",
            text:"#f3f3f3",
            border:"#3c3c3c"

        },

        githubdark:{

            primary:"#58a6ff",
            secondary:"#1f6feb",
            accent:"#79c0ff",
            background:"#0d1117",
            surface:"#161b22",
            text:"#e6edf3",
            border:"#30363d"

        },

        ocean:{

            primary:"#0284c7",
            secondary:"#0369a1",
            accent:"#22d3ee",
            background:"#ecfeff",
            surface:"#ffffff",
            text:"#0f172a",
            border:"#bae6fd"

        },

        emerald:{

            primary:"#10b981",
            secondary:"#059669",
            accent:"#34d399",
            background:"#ecfdf5",
            surface:"#ffffff",
            text:"#064e3b",
            border:"#a7f3d0"

        },

        sunset:{

            primary:"#f97316",
            secondary:"#ea580c",
            accent:"#fb923c",
            background:"#fff7ed",
            surface:"#ffffff",
            text:"#7c2d12",
            border:"#fed7aa"

        },

        midnight:{

            primary:"#4338ca",
            secondary:"#312e81",
            accent:"#6366f1",
            background:"#111827",
            surface:"#1f2937",
            text:"#f9fafb",
            border:"#374151"

        }

    };

    const theme = themes[themeSelect.value];

    if(!theme){

        return;

    }

    await chrome.storage.local.set({

        theme

    });

    await applyTheme();

}
// ==========================================
// AI Service Desk Copilot
// sidepanel.js
// ==========================================

"use strict";

// ==========================================
// Elements
// ==========================================
import { analyzeIncidentWithAI } from "../ai/openrouter.js";
const currentPage = document.getElementById("currentPage");

const dashboardSection = document.getElementById("dashboardSection");
const incidentSection = document.getElementById("incidentSection");
const aiSection = document.getElementById("aiSection");
const settingsSection = document.getElementById("settingsSection");

const navDashboard = document.getElementById("navDashboard");
const navIncident = document.getElementById("navIncident");
const navAI = document.getElementById("navAI");
const navSettings = document.getElementById("navSettings");

const apiKeyInput = document.getElementById("apiKey");
const btnSaveSettings = document.getElementById("btnSaveSettings");
const btnAnalyzeIncident = document.getElementById("btnAnalyzeIncident");
const incidentContainer = document.getElementById("incidentContainer");

// ==========================================
// Init
// ==========================================

document.addEventListener("DOMContentLoaded", initialize);

// ==========================================

async function initialize() {

    await loadCurrentTab();

    await loadSettings();

    registerEvents();

}

// ==========================================
// Events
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

    btnSaveSettings.addEventListener("click", saveSettings);
    btnAnalyzeIncident.addEventListener("click",analyzeIncident);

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
// Current Tab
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

    await chrome.storage.local.set({

        openRouterApiKey: apiKeyInput.value.trim()

    });

    alert("Settings saved.");

}

async function loadSettings() {

    const data = await chrome.storage.local.get([

        "openRouterApiKey"

    ]);

    apiKeyInput.value = data.openRouterApiKey || "";

}

// ==========================================
// Placeholder
// ==========================================

console.log("AI Service Desk Copilot initialized.");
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

        renderIncident(

            response.incident.fields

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

        const icon = getFieldIcon(field.name);

        card.innerHTML = `
            <div class="incident-card-header">
                <span class="incident-icon">${icon}</span>
                <span class="incident-title">${field.name}</span>
            </div>

            <div class="incident-card-value">
                ${field.value || "-"}
            </div>
        `;

        incidentContainer.appendChild(card);

    });

}
function getFieldIcon(name) {

    const field = name.toLowerCase();

    if (field.includes("number")) return "🔢";
    if (field.includes("priority")) return "🔴";
    if (field.includes("state")) return "🟢";
    if (field.includes("caller")) return "👤";
    if (field.includes("assigned")) return "👨‍💻";
    if (field.includes("assignment")) return "📁";
    if (field.includes("category")) return "📂";
    if (field.includes("configuration")) return "🖥️";
    if (field.includes("short")) return "📝";
    if (field.includes("description")) return "📄";
    if (field.includes("impact")) return "⚠️";
    if (field.includes("urgency")) return "🚨";

    return "📌";

}
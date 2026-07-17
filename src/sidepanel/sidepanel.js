// ==========================================
// AI Service Desk Copilot
// sidepanel.js
// ==========================================

"use strict";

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

const apiKeyInput = document.getElementById("apiKey");
const btnSaveSettings = document.getElementById("btnSaveSettings");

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
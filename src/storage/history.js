// =========================================
// AI SERVICE DESK COPILOT
// INCIDENT HISTORY ENGINE
// =========================================

"use strict";

const STORAGE_KEY = "incidentHistory";

const MAX_INCIDENTS = 50;

// =========================================
// GET HISTORY
// =========================================

export async function getIncidentHistory() {

    const data = await chrome.storage.local.get(STORAGE_KEY);

    return data[STORAGE_KEY] || [];

}

// =========================================
// SAVE INCIDENT
// =========================================

export async function saveIncident(incident) {

    let history = await getIncidentHistory();

    // Remove duplicate incident number
    history = history.filter(

        item => item.number !== incident.number

    );

    // Add newest incident
    history.unshift({

        ...incident,

        createdAt: new Date().toISOString(),

        lastUsed: new Date().toISOString(),

        useCount: 1

    });

    // Keep only latest 50
    if (history.length > MAX_INCIDENTS) {

        history = history.slice(0, MAX_INCIDENTS);

    }

    await chrome.storage.local.set({

        [STORAGE_KEY]: history

    });

    return history;

}

// =========================================
// DELETE INCIDENT
// =========================================

export async function deleteIncident(number) {

    let history = await getIncidentHistory();

    history = history.filter(

        item => item.number !== number

    );

    await chrome.storage.local.set({

        [STORAGE_KEY]: history

    });

}

// =========================================
// CLEAR HISTORY
// =========================================

export async function clearIncidentHistory() {

    await chrome.storage.local.remove(

        STORAGE_KEY

    );

}

// =========================================
// UPDATE USE COUNT
// =========================================

export async function updateIncidentUsage(number) {

    let history = await getIncidentHistory();

    history = history.map(item => {

        if (item.number === number) {

            item.useCount++;

            item.lastUsed = new Date().toISOString();

        }

        return item;

    });

    await chrome.storage.local.set({

        [STORAGE_KEY]: history

    });

}
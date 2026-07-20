// =========================================
// AI SERVICE DESK COPILOT V2
// SERVICE NOW CONTENT SCRIPT
// =========================================

"use strict";

console.log("AI Service Desk Copilot V2 Loaded");

// =========================================
// CONSTANTS
// =========================================

const IMPORTANT_FIELDS = [

    "Number",
    "Caller",
    "Company",
    "Priority",
    "Impact",
    "Urgency",
    "State",
    "Assignment Group",
    "Assigned To",
    "Business Service",
    "Configuration Item",
    "Category",
    "Subcategory",
    "Location",
    "Short Description",
    "Description",
    "Close Notes",
    "Resolution Notes",
    "Work Notes",
    "Additional Comments"

];

// =========================================
// PAGE INFORMATION
// =========================================

function getCurrentPageData() {

    return {

        url: window.location.href,

        title: document.title,

        hostname: window.location.hostname,

        pathname: window.location.pathname

    };

}

// =========================================
// PAGE TEXT
// =========================================

function getPageText() {

    return document.body.innerText || "";

}

// =========================================
// CLEAN STRING
// =========================================

function clean(value) {

    if (!value) return "";

    return value

        .replace(/\s+/g, " ")

        .replace(/\*/g, "")

        .trim();

}

// =========================================
// FIELD VALUE
// =========================================

function getFieldValue(element) {

    if (!element) return "";

    if (

        element.tagName === "INPUT" ||

        element.tagName === "TEXTAREA"

    ) {

        return clean(element.value);

    }

    if (

        element.tagName === "SELECT"

    ) {

        return clean(

            element.options[element.selectedIndex]?.text ||

            ""

        );

    }

    return clean(

        element.innerText ||

        element.textContent ||

        ""

    );

}

// =========================================
// FIND LABEL
// =========================================

function findLabel(element) {

    if (element.id) {

        const label = document.querySelector(

            `label[for="${CSS.escape(element.id)}"]`

        );

        if (label) {

            return clean(label.innerText);

        }

    }

    const row = element.closest("tr");

    if (row) {

        const td = row.querySelector("td.label");

        if (td) {

            return clean(td.innerText);

        }

    }

    const parent = element.closest(".form-group");

    if (parent) {

        const label = parent.querySelector("label");

        if (label) {

            return clean(label.innerText);

        }

    }

    return "";

}
// =========================================
// FIND FIELD BY LABEL
// =========================================

function findField(labelText) {

    const labels = [...document.querySelectorAll("label")];

    const label = labels.find(l =>

        clean(l.innerText).toLowerCase() ===

        labelText.toLowerCase()

    );

    if (!label) {

        return "";

    }

    const forId = label.getAttribute("for");

    if (forId) {

        const element = document.getElementById(forId);

        if (element) {

            return getFieldValue(element);

        }

    }

    const parent = label.closest("tr") || label.parentElement;

    if (parent) {

        const control = parent.querySelector(

            "input, textarea, select"

        );

        if (control) {

            return getFieldValue(control);

        }

        const display = parent.querySelector(

            ".readonly, .sn-widget-text, .sn-widget-display"

        );

        if (display) {

            return getFieldValue(display);

        }

    }

    return "";

}

// =========================================
// EXTRACT IMPORTANT SERVICENOW FIELDS
// =========================================

function extractImportantFields() {

    const fields = [];

    const seen = new Set();

    document.querySelectorAll("label").forEach(label => {

        const fieldName = clean(label.innerText);

        if (!fieldName) return;

        const forId = label.getAttribute("for");

        if (!forId) return;

        const element = document.getElementById(forId);

        if (!element) return;

        const value = getFieldValue(element);

        if (!value) return;

        if (seen.has(fieldName)) return;

        seen.add(fieldName);

        fields.push({

            name: fieldName,

            value: value

        });

    });

    return fields;

}

/// =========================================
// EXTRACT READONLY FIELDS
// =========================================

function extractAdditionalFields() {

    const fields = [];

    const seen = new Set();

    document.querySelectorAll(

        ".readonly, .sn-widget-text"

    ).forEach(item => {

        const row = item.closest("tr");

        if (!row) return;

        const label = row.querySelector("td.label");

        if (!label) return;

        const name = clean(label.innerText);

        const value = clean(item.innerText);

        if (!name || !value) return;

        if (seen.has(name)) return;

        seen.add(name);

        fields.push({

            name,

            value

        });

    });

    return fields;

}
// =========================================
// BUILD INCIDENT OBJECT
// =========================================

function buildIncident() {

    const fields = [

        ...extractImportantFields(),

        ...extractAdditionalFields()

    ];

    const unique = [];

    const seen = new Set();

    fields.forEach(field => {

        if (seen.has(field.name)) return;

        seen.add(field.name);

        unique.push(field);

    });

    return {

        type: "ServiceNow Incident",

        page: getCurrentPageData(),

        fields: unique,

        fieldCount: unique.length,

        text: getPageText()

    };

}
// =========================================
// DETECT SERVICENOW INCIDENT
// =========================================

function detectServiceNowIncident() {

    const url = window.location.href;

    if (!url.includes(".service-now.com")) {

        return null;

    }

    if (!url.includes("incident")) {

        return null;

    }

    const incident = buildIncident();

    console.log("INCIDENT:", incident);

    return incident;

}

// =========================================
// MESSAGE LISTENER
// =========================================

chrome.runtime.onMessage.addListener(

    (message, sender, sendResponse) => {

        console.log("MESSAGE:", message);

        switch (message.type) {

            case "PING":

                sendResponse({

                    success: true,

                    message: "Content Script Active"

                });

                return true;

            case "GET_PAGE_TEXT":

                sendResponse({

                    success: true,

                    text: getPageText()

                });

                return true;

            case "GET_INCIDENT_DATA":

            case "ANALYZE_PAGE":

            {

                const incident = detectServiceNowIncident();

                sendResponse({

                    success: true,

                    incident,

                    page: getCurrentPageData(),

                    text: getPageText()

                });

                return true;

            }

            default:

                sendResponse({

                    success: false,

                    error: "Unknown message"

                });

                return true;

        }

    }

);

console.log("AI Service Desk Copilot V2 Ready");
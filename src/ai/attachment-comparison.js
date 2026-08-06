// ==========================================
// ATTACHMENT COMPARISON ENGINE
// ==========================================

import { normalizeAttachment } from "./normalize-attachment.js";

export function compareAttachments(attachments = []) {

    const result = {

        similarities: [],

        differences: [],

        conflicts: [],

        missing: [],

        evidence: []

    };

    if (attachments.length === 0) {

        result.missing.push({
            title: "Attachments",
            value: "No attachments found."
        });

        return result;

    }

    // ==========================================
    // Normalize all attachments
    // ==========================================

    const normalized = attachments.map(normalizeAttachment);
    const fieldsToCompare = [

    ["incidentNumber", "Incident Number"],
    ["company", "Company"],
    ["caller", "Caller"],
    ["requestedFor", "Requested For"],
    ["user", "User"],
    ["email", "Email"],
    ["phone", "Phone"],

    ["assignmentGroup", "Assignment Group"],
    ["assignedTo", "Assigned To"],

    ["priority", "Priority"],
    ["impact", "Impact"],
    ["urgency", "Urgency"],
    ["state", "State"],
    ["category", "Category"],
    ["subcategory", "Subcategory"],

    ["server", "Server"],
    ["hostname", "Hostname"],
    ["application", "Application"],
    ["device", "Device"],
    ["ci", "Configuration Item"],
    ["businessService", "Business Service"],

    ["kb", "Knowledge Article"]

];
for (const [key, label] of fieldsToCompare) {

    const values = [
        ...new Set(
            normalized
                .map(x => x[key])
                .filter(Boolean)
        )
    ];

    if (values.length === 1) {

        result.similarities.push({

            title: `✅ ${label}`,

            value: values[0]

        });

    }

    else if (values.length > 1) {

        result.differences.push({

            title: `⚠ ${label}`,

            value: values.join("  vs  ")

        });

    }

}

    // ==========================================
    // Evidence
    // ==========================================

    normalized.forEach(file => {

       result.evidence.push({

    title: file.fileName || "Unknown",

    value: `

Type : ${file.type}

<br>

Status : AI Ready

`

});

    });

    

    return result;

}
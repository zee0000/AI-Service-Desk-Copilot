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

    // ==========================================
    // Similarities
    // ==========================================

    const incidents = [
        ...new Set(
            normalized
                .map(x => x.incidentNumber)
                .filter(Boolean)
        )
    ];

    if (incidents.length === 1) {

        result.similarities.push({

            title: "✅ Same Incident Number",

            value: incidents[0]

        });

    }

    // ==========================================
    // Differences
    // ==========================================

    const priorities = [
        ...new Set(
            normalized
                .map(x => x.priority)
                .filter(Boolean)
        )
    ];

    if (priorities.length > 1) {

        result.differences.push({

            title: "⚠ Priority Difference",

            value: priorities.join("  vs  ")

        });

    }

    // ==========================================
    // Conflicts
    // ==========================================

    const servers = [
        ...new Set(
            normalized
                .map(x => x.server)
                .filter(Boolean)
        )
    ];

    if (servers.length > 1) {

        result.conflicts.push({

           title: "❌ Server Conflict",

            value: servers.join("  <>  ")

        });

    }

    // ==========================================
    // Missing
    // ==========================================

    normalized.forEach(file => {

        if (!file.kb) {

            result.missing.push({

               title: `📚 ${file.fileName}`,

                value: "KB Article Missing"

            });

        }

    });

    return result;

}
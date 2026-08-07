import { ComparisonResult } from "./comparison-model.js";

export class ComparisonEngine {

    compare(evidence = []) {

        const result = new ComparisonResult();

        if (!Array.isArray(evidence) || evidence.length < 2) {
            return result;
        }

        const fields = [

            ["incidentNumber", "Incident Number"],
            ["user", "User"],
            ["email", "Email"],
            ["company", "Company"],
            ["assignmentGroup", "Assignment Group"],
            ["assignedTo", "Assigned To"],
            ["priority", "Priority"],
            ["impact", "Impact"],
            ["urgency", "Urgency"],
            ["state", "State"],
            ["category", "Category"],
            ["subcategory", "Subcategory"],
            ["businessService", "Business Service"],
            ["server", "Server"],
            ["hostname", "Hostname"],
            ["device", "Device"],
            ["application", "Application"],
            ["ci", "Configuration Item"],
            ["kb", "Knowledge Article"]

        ];

        for (const [key, label] of fields) {

            const values = evidence
                .map(doc => ({
                    file:
                        doc.fileName ||
                        doc.metadata?.fileName ||
                        doc.name ||
                        "Unknown",

                    value:
                        doc[key] ??
                        doc.data?.[key] ??
                        ""
                }))
                .filter(x => x.value);

            if (!values.length) {
                continue;
            }

            const unique = [...new Set(values.map(v => v.value))];

            if (unique.length === 1) {

                result.similarities.push({

                    title: `✅ ${label}`,

                    value: unique[0],

                    files: values,

                    confidence: 100,

                    reason: `
                        <b>Matched Value</b><br>
                        ${unique[0]}
                        <br><br>

                        <b>Found In</b><br>

                        ${values.map(v => `• ${v.file}`).join("<br>")}
                    `

                });

            } else {

                result.differences.push({

                    title: `⚠ ${label}`,

                    value: unique.join(" vs "),

                    files: values,

                    confidence: 100,

                    reason: `
                        <b>Different Values Found</b><br><br>

                        ${values.map(v => `
                            <b>${v.file}</b><br>
                            ${v.value}<br><br>
                        `).join("")}
                    `

                });

            }

        }

        evidence.forEach(doc => {

            result.evidence.push({

                title:
                    doc.fileName ||
                    doc.metadata?.fileName ||
                    doc.name ||
                    "Unknown",

                value: `
                    Type : ${doc.type || "Unknown"}<br>
                    Status : Parsed Successfully
                `,

                reason: `
                    <b>File Name</b><br>
                    ${doc.fileName || doc.metadata?.fileName || doc.name || "Unknown"}

                    <br><br>

                    <b>Document Type</b><br>
                    ${doc.type || "Unknown"}

                    <br><br>

                    <b>Content Length</b><br>
                    ${(doc.content || "").length} characters
                `
            });

        });

        result.score = result.similarities.length;

        result.confidence = fields.length
            ? Math.round(
                (result.similarities.length / fields.length) * 100
            )
            : 0;

        result.summary = `
            ${result.similarities.length} matching fields,
            ${result.differences.length} different fields,
            ${result.evidence.length} evidence files.
        `;

        return result;

    }

}
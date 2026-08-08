// =========================================
// AI DOCUMENT COMPARISON ENGINE
// =========================================

import { ComparisonResult } from "./comparison-model.js";

export class ComparisonEngine {

    constructor() {
        this.fields = [
            ["incidentNumber", "Incident Number"],
            ["user", "User"],
            ["caller", "Caller"],
            ["requestedFor", "Requested For"],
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
            ["kb", "Knowledge Article"],
            ["task", "Task"],
            ["ritm", "RITM"],
            ["change", "Change"]
        ];
    }


    // =========================================
    // MAIN COMPARISON
    // =========================================

    compare(documents = []) {

        const result = new ComparisonResult();

        if (!Array.isArray(documents) || documents.length < 2) {
            result.summary =
                "At least two documents are required for comparison.";

            return result;
        }

        console.log("==========================================");
        console.log("AI COMPARISON ENGINE");
        console.log("DOCUMENT COUNT:", documents.length);
        console.log("==========================================");


        // =========================================
        // 1. EVIDENCE
        // =========================================

        documents.forEach(doc => {

            this.addDocumentEvidence(doc, result);

        });


        // =========================================
        // 2. SERVICE DESK FIELDS
        // =========================================

        this.compareStandardFields(
            documents,
            result
        );


        // =========================================
        // 3. AI INTELLIGENCE
        // =========================================

        this.compareAIInformation(
            documents,
            result
        );


        // =========================================
        // 4. FULL CONTENT
        // =========================================

        this.compareDocumentContent(
            documents,
            result
        );


        // =========================================
        // SCORE
        // =========================================

        const total =
            result.similarities.length +
            result.differences.length +
            result.conflicts.length;

        result.score =
            result.similarities.length;

        result.confidence =
            total
                ? Math.round(
                    (
                        result.similarities.length /
                        total
                    ) * 100
                )
                : 0;


        result.summary =
            `${result.similarities.length} matching findings, ` +
            `${result.differences.length} differences, ` +
            `${result.conflicts.length} conflicts, ` +
            `${result.missing.length} unique findings, ` +
            `${result.evidence.length} evidence items.`;


        console.log("==========================================");
        console.log("FINAL AI COMPARISON");
        console.log("Similarities:", result.similarities.length);
        console.log("Differences:", result.differences.length);
        console.log("Conflicts:", result.conflicts.length);
        console.log("Missing:", result.missing.length);
        console.log("Evidence:", result.evidence.length);
        console.log("==========================================");

        return result;
    }


    // =========================================
    // STANDARD SERVICENOW FIELDS
    // =========================================

    compareStandardFields(
        documents,
        result
    ) {

        for (const [key, label] of this.fields) {

            const values = documents
                .map(doc => {

                    const value =
                        doc[key] ??
                        doc.data?.[key] ??
                        "";

                    return {
                        file: this.getFileName(doc),
                        value: this.cleanValue(value)
                    };

                })
                .filter(x => x.value);


            if (!values.length) {
                continue;
            }


            const groups =
                this.groupValues(values);


            // =====================================
            // SAME VALUE
            // =====================================

            if (groups.length === 1) {

                result.similarities.push({

                    title:
                        `✅ ${label}`,

                    value:
                        groups[0].value,

                    files:
                        values,

                    confidence: 100,

                    reason: `

                        <div class="comparisonDetailBlock">

                            <div class="detailSectionTitle">
                                🔎 What was compared?
                            </div>

                            <div>
                                ${this.escape(label)}
                            </div>

                            <br>

                            <div class="detailSectionTitle">
                                📄 File-by-file evidence
                            </div>

                            ${values.map(v => `
                                <div>
                                    <b>${this.escape(v.file)}</b>
                                    → ${this.escape(v.value)}
                                </div>
                            `).join("")}

                            <br>

                            <div class="comparisonConclusion match">

                                ✅ All documents contain the same
                                ${this.escape(label)} value.

                            </div>

                        </div>

                    `

                });

            }


            // =====================================
            // DIFFERENT VALUES
            // =====================================

            else {

                result.differences.push({

                    title:
                        `⚠ ${label}`,

                    value:
                        groups
                            .map(x => x.value)
                            .join(" vs "),

                    files:
                        values,

                    confidence: 100,

                    reason: `

                        <div class="comparisonDetailBlock">

                            <div class="detailSectionTitle">
                                🔎 What was compared?
                            </div>

                            <div>
                                ${this.escape(label)}
                            </div>

                            <br>

                            <div class="detailSectionTitle">
                                📄 File-by-file evidence
                            </div>

                            ${values.map(v => `
                                <div>
                                    <b>${this.escape(v.file)}</b>
                                    → ${this.escape(v.value)}
                                </div>
                            `).join("")}

                            <br>

                            <div class="comparisonConclusion difference">

                                ⚠ Different ${this.escape(label)}
                                values were detected.

                            </div>

                        </div>

                    `

                });

            }

        }

    }


    // =========================================
    // AI INFORMATION COMPARISON
    // =========================================

    compareAIInformation(
        documents,
        result
    ) {

        const aiFields = [

            ["summary", "Summary"],

            ["purpose", "Purpose"],

            ["imageDescription", "Image Description"],

            ["incidentRelevance", "Incident Relevance"],

            ["people", "People"],

            ["emails", "Emails"],

            ["servers", "Servers"],

            ["applications", "Applications"],

            ["ticketNumbers", "Ticket Numbers"],

            ["urls", "URLs"],

            ["errors", "Errors"],

            ["technicalInformation", "Technical Information"],

            ["serviceDeskInformation", "Service Desk Information"],

            ["importantFindings", "Important Findings"],

            ["relevantEvidence", "Relevant Evidence"]

        ];


        for (const [key, label] of aiFields) {

            const values = [];


            documents.forEach(doc => {

                const ai =
                    doc.aiAnalysis || {};

                let value =
                    ai[key];


                if (
                    value === undefined ||
                    value === null ||
                    value === ""
                ) {
                    return;
                }


                value =
                    this.normalizeAIValue(value);


                if (!value) {
                    return;
                }


                values.push({

                    file:
                        this.getFileName(doc),

                    value

                });

            });


            if (!values.length) {
                continue;
            }


            const unique =
                [...new Set(
                    values.map(x =>
                        this.normalizeForComparison(x.value)
                    )
                )];


            // =====================================
            // SAME
            // =====================================

            if (unique.length === 1) {

                result.similarities.push({

                    title:
                        `🤖 ${label}`,

                    value:
                        values[0].value,

                    files:
                        values,

                    confidence: 95,

                    reason: `

                        <div class="comparisonDetailBlock">

                            <div class="detailSectionTitle">
                                🤖 AI Comparison
                            </div>

                            <div>
                                <b>${this.escape(label)}</b>
                                appears consistently across the
                                compared documents.
                            </div>

                            <br>

                            <div class="detailSectionTitle">
                                📄 File-by-file evidence
                            </div>

                            ${values.map(v => `

                                <div class="comparisonFileValue">

                                    <b>
                                        ${this.escape(v.file)}
                                    </b>

                                    <br>

                                    ${this.escape(v.value)}

                                </div>

                            `).join("<br>")}

                            <br>

                            <div class="comparisonConclusion match">

                                ✅ Common information identified.

                            </div>

                        </div>

                    `

                });

            }


            // =====================================
            // DIFFERENT
            // =====================================

            else {

                result.differences.push({

                    title:
                        `⚠ ${label}`,

                    value:
                        values
                            .map(v =>
                                `${v.file}: ${v.value}`
                            )
                            .join(" | "),

                    files:
                        values,

                    confidence: 95,

                    reason: `

                        <div class="comparisonDetailBlock">

                            <div class="detailSectionTitle">
                                🔎 What is different?
                            </div>

                            <div>
                                Different ${this.escape(label)}
                                information was found.
                            </div>

                            <br>

                            <div class="detailSectionTitle">
                                📄 File-by-file evidence
                            </div>

                            ${values.map(v => `

                                <div>

                                    <b>
                                        ${this.escape(v.file)}
                                    </b>

                                    <br>

                                    ${this.escape(v.value)}

                                </div>

                            `).join("<br>")}

                            <br>

                            <div class="comparisonConclusion difference">

                                ⚠ The documents do not completely
                                agree on this information.

                            </div>

                        </div>

                    `

                });

            }

        }

    }


    // =========================================
    // FULL DOCUMENT CONTENT
    // =========================================

    compareDocumentContent(
        documents,
        result
    ) {

        const contentMap =
            documents.map(doc => ({

                file:
                    this.getFileName(doc),

                content:
                    this.cleanValue(
                        doc.content ||
                        ""
                    )

            })).filter(x => x.content);


        if (contentMap.length < 2) {
            return;
        }


        for (
            let i = 0;
            i < contentMap.length;
            i++
        ) {

            for (
                let j = i + 1;
                j < contentMap.length;
                j++
            ) {

                const left =
                    contentMap[i];

                const right =
                    contentMap[j];


                const score =
                    this.calculateSimilarity(
                        left.content,
                        right.content
                    );


                if (score >= 80) {

                    result.similarities.push({

                        title:
                            `📄 ${left.file} ↔ ${right.file}`,

                        value:
                            `${score}% content similarity`,

                        score,

                        left,

                        right,

                        confidence: score,

                        reason: `

                            <div class="comparisonDetailBlock">

                                <div class="detailSectionTitle">
                                    📄 Content Comparison
                                </div>

                                <div>
                                    <b>${this.escape(left.file)}</b>
                                    and
                                    <b>${this.escape(right.file)}</b>
                                    contain highly similar content.
                                </div>

                                <br>

                                <div>
                                    Similarity:
                                    <b>${score}%</b>
                                </div>

                            </div>

                        `

                    });

                }
                else if (score > 0) {

                    result.differences.push({

                        title:
                            `📄 ${left.file} ↔ ${right.file}`,

                        value:
                            `${score}% content similarity`,

                        score,

                        left,

                        right,

                        confidence: score,

                        reason: `

                            <div class="comparisonDetailBlock">

                                <div class="detailSectionTitle">
                                    📄 Content Comparison
                                </div>

                                <div>
                                    The documents contain
                                    partially similar information.
                                </div>

                                <br>

                                <div>
                                    Similarity:
                                    <b>${score}%</b>
                                </div>

                            </div>

                        `

                    });

                }

            }

        }

    }


    // =========================================
    // DOCUMENT EVIDENCE
    // =========================================

    addDocumentEvidence(
        doc,
        result
    ) {

        const ai =
            doc.aiAnalysis || {};

        const content =
            doc.content || "";

        const facts = [];


        if (ai.summary) {
            facts.push(
                `<b>Summary:</b> ${this.escape(ai.summary)}`
            );
        }


        if (ai.purpose) {
            facts.push(
                `<b>Purpose:</b> ${this.escape(ai.purpose)}`
            );
        }


        if (ai.imageDescription) {
            facts.push(
                `<b>Image:</b> ${this.escape(ai.imageDescription)}`
            );
        }


        if (ai.ticketNumbers?.length) {
            facts.push(
                `<b>Tickets:</b> ${
                    ai.ticketNumbers
                        .map(x => this.escape(String(x)))
                        .join(", ")
                }`
            );
        }


        if (ai.emails?.length) {
            facts.push(
                `<b>Emails:</b> ${
                    ai.emails
                        .map(x =>
                            this.escape(
                                typeof x === "object"
                                    ? JSON.stringify(x)
                                    : String(x)
                            )
                        )
                        .join(", ")
                }`
            );
        }


        if (ai.applications?.length) {
            facts.push(
                `<b>Applications:</b> ${
                    ai.applications
                        .map(x => this.escape(String(x)))
                        .join(", ")
                }`
            );
        }


        if (ai.importantFindings?.length) {
            facts.push(
                `<b>Important Findings:</b><br>${
                    ai.importantFindings
                        .map(x =>
                            `• ${this.escape(String(x))}`
                        )
                        .join("<br>")
                }`
            );
        }


        result.evidence.push({

            title:
                this.getFileName(doc),

            value:
                `${doc.type || "document"} — ${
                    content.length
                } characters`,

            files: [{

                file:
                    this.getFileName(doc),

                value:
                    content

            }],

            confidence:
                ai.confidence || 100,

            reason: `

                <div class="comparisonDetailBlock">

                    <div class="detailSectionTitle">
                        📄 Document Information
                    </div>

                    <b>File:</b>
                    ${this.escape(this.getFileName(doc))}

                    <br>

                    <b>Type:</b>
                    ${this.escape(doc.type || "Unknown")}

                    <br>

                    <b>Content Length:</b>
                    ${content.length} characters

                    <br><br>

                    <div class="detailSectionTitle">
                        🤖 AI Findings
                    </div>

                    ${
                        facts.length
                            ? facts.join("<br><br>")
                            : "No additional AI findings."
                    }

                </div>

            `

        });

    }


    // =========================================
    // HELPERS
    // =========================================

    getFileName(doc) {

        return (
            doc.fileName ||
            doc.metadata?.fileName ||
            doc.name ||
            "Unknown Document"
        );

    }


    cleanValue(value) {

        if (
            value === null ||
            value === undefined
        ) {
            return "";
        }


        if (Array.isArray(value)) {

            return value
                .map(x =>
                    typeof x === "object"
                        ? JSON.stringify(x)
                        : String(x)
                )
                .join(", ");

        }


        if (typeof value === "object") {

            return JSON.stringify(value);

        }


        return String(value)
            .replace(/\s+/g, " ")
            .trim();

    }


    normalizeAIValue(value) {

        if (Array.isArray(value)) {

            return value
                .map(x => {

                    if (
                        typeof x === "object"
                    ) {

                        return Object.entries(x)
                            .map(
                                ([k, v]) =>
                                    `${k}: ${v}`
                            )
                            .join(", ");

                    }

                    return String(x);

                })
                .join(" | ");

        }


        if (typeof value === "object") {

            return Object.entries(value)
                .map(
                    ([k, v]) =>
                        `${k}: ${v}`
                )
                .join(", ");

        }


        return String(value);

    }


    normalizeForComparison(value) {

        return String(value)
            .toLowerCase()
            .replace(/\s+/g, " ")
            .trim();

    }


    groupValues(values) {

        const groups = [];

        values.forEach(item => {

            const normalized =
                this.normalizeForComparison(
                    item.value
                );

            const existing =
                groups.find(
                    g =>
                        g.normalized === normalized
                );

            if (existing) {

                existing.files.push(
                    item
                );

            }
            else {

                groups.push({

                    normalized,

                    value:
                        item.value,

                    files: [
                        item
                    ]

                });

            }

        });

        return groups;

    }


    calculateSimilarity(a, b) {

        const left =
            this.normalizeForComparison(a);

        const right =
            this.normalizeForComparison(b);


        if (!left || !right) {
            return 0;
        }


        if (left === right) {
            return 100;
        }


        if (
            left.includes(right) ||
            right.includes(left)
        ) {
            return 85;
        }


        const leftWords =
            new Set(
                left.split(/\W+/)
                    .filter(Boolean)
            );

        const rightWords =
            new Set(
                right.split(/\W+/)
                    .filter(Boolean)
            );


        if (
            !leftWords.size ||
            !rightWords.size
        ) {
            return 0;
        }


        const common =
            [...leftWords]
                .filter(
                    word =>
                        rightWords.has(word)
                );


        const total =
            new Set([
                ...leftWords,
                ...rightWords
            ]).size;


        return total
            ? Math.round(
                (common.length / total) * 100
            )
            : 0;

    }


    escape(value) {

        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");

    }

}
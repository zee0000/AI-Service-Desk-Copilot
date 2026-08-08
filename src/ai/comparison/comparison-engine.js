// =========================================
// COMPREHENSIVE COMPARISON ENGINE
// =========================================

import { ComparisonResult } from "./comparison-model.js";

export class ComparisonEngine {

    compare(evidence = []) {

        const result = new ComparisonResult();

        if (!Array.isArray(evidence) || evidence.length === 0) {
            return result;
        }

        // =========================================
        // BUILD DOCUMENT PROFILES
        // =========================================

        const profiles = evidence.map((doc, index) =>
            this.buildDocumentProfile(doc, index)
        );

        // =========================================
        // DOCUMENT EVIDENCE
        // =========================================

        profiles.forEach(profile => {

            result.evidence.push({

                title: profile.name,

                value: `
                    Type : ${profile.type}<br>
                    Content : ${profile.content.length} characters<br>
                    Technical Facts : ${profile.facts.length}
                `,

                files: [{
                    file: profile.name,
                    value: profile.type
                }],

                reason: this.buildEvidenceReason(profile)

            });

        });

        // =========================================
        // COMPARE ALL FACT CATEGORIES
        // =========================================

        const categories = [

            ["incidentNumber", "Incident Number"],
            ["ticketNumbers", "Ticket Numbers"],
            ["kb", "Knowledge Article"],
            ["task", "Task"],
            ["ritm", "RITM"],
            ["change", "Change"],

            ["user", "User"],
            ["caller", "Caller"],
            ["requestedFor", "Requested For"],
            ["email", "Email"],
            ["phone", "Phone"],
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
            ["application", "Application"],
            ["device", "Device"],
            ["ci", "Configuration Item"],

            ["ipAddresses", "IP Address"],
            ["urls", "URL"],
            ["errorMessages", "Error Message"],

        ];

        categories.forEach(([key, label]) => {

            this.compareCategory(
                profiles,
                key,
                label,
                result
            );

        });

        // =========================================
        // KEYWORD / CONTENT COMPARISON
        // =========================================

        this.compareKeywords(
            profiles,
            result
        );

        // =========================================
        // UNIQUE INFORMATION
        // =========================================

        this.findUniqueInformation(
            profiles,
            result
        );

        // =========================================
        // IMAGE-SPECIFIC ANALYSIS
        // =========================================

        profiles
            .filter(profile => profile.type === "image")
            .forEach(profile => {

                this.addImageAnalysis(
                    profile,
                    result
                );

            });

        // =========================================
        // FULL DOCUMENT CONTENT
        // =========================================

        profiles.forEach(profile => {

            result.evidence.push({

                title: `📄 Full Content — ${profile.name}`,

                value:
                    profile.content
                        ? `${profile.content.length} characters`
                        : "No extracted text",

                files: [{
                    file: profile.name,
                    value: profile.content || "No extracted content"
                }],

                reason: `

                    <div class="comparisonDetailBlock">

                        <div class="detailSectionTitle">
                            📄 ${this.escape(profile.name)}
                        </div>

                        <div class="comparisonExplanation">

                            <b>Type:</b>
                            ${this.escape(profile.type)}

                            <br><br>

                            <b>Content Length:</b>
                            ${profile.content.length} characters

                        </div>

                        <div class="detailSectionTitle">
                            📝 Extracted Content
                        </div>

                        <div class="comparisonFileValue"
                             style="white-space:pre-wrap;">

                            ${this.escape(
                                profile.content ||
                                "No text extracted from this file."
                            )}

                        </div>

                    </div>

                `

            });

        });

        // =========================================
        // SUMMARY
        // =========================================

        result.score =
            result.similarities.length;

        result.confidence =
            this.calculateConfidence(
                profiles,
                result
            );

        result.summary = `

            ${profiles.length} files analyzed.

            ${result.similarities.length}
            common information items.

            ${result.differences.length}
            differences detected.

            ${result.missing.length}
            missing or unique information items.

            ${result.evidence.length}
            evidence items collected.

        `;

        return result;

    }


    // =========================================
    // DOCUMENT PROFILE
    // =========================================

    buildDocumentProfile(doc, index) {

        const data =
            doc.data ||
            {};

        const content =
            String(
                doc.content ||
                doc.text ||
                data.text ||
                ""
            );

        const name =
            doc.fileName ||
            doc.metadata?.fileName ||
            doc.name ||
            `Document ${index + 1}`;

        const type =
            String(
                doc.type ||
                doc.metadata?.type ||
                "unknown"
            ).toLowerCase();

        const profile = {

            name,

            type,

            content,

            data,

            facts: [],

            incidentNumber: [],
            ticketNumbers: [],
            kb: [],
            task: [],
            ritm: [],
            change: [],

            user: [],
            caller: [],
            requestedFor: [],
            email: [],
            phone: [],
            company: [],

            assignmentGroup: [],
            assignedTo: [],

            priority: [],
            impact: [],
            urgency: [],
            state: [],
            category: [],
            subcategory: [],

            businessService: [],
            server: [],
            hostname: [],
            application: [],
            device: [],
            ci: [],

            ipAddresses: [],
            urls: [],
            errorMessages: [],

            keywords: []

        };

        // =========================================
        // COPY KNOWN DATA FIELDS
        // =========================================

        const fieldNames = [

            "incidentNumber",
            "user",
            "caller",
            "requestedFor",
            "email",
            "phone",
            "company",

            "assignmentGroup",
            "assignedTo",

            "priority",
            "impact",
            "urgency",
            "state",
            "category",
            "subcategory",

            "businessService",
            "server",
            "hostname",
            "application",
            "device",
            "ci",

            "kb",
            "task",
            "ritm",
            "change"

        ];

        fieldNames.forEach(key => {

            const value =
                doc[key] ??
                data[key];

            if (value) {

                profile[key] =
                    this.toArray(value);

            }

        });

        // =========================================
        // IMAGE AI DATA
        // =========================================

        const imageFields = [

            "applications",
            "servers",
            "hostnames",
            "ipAddresses",
            "urls",
            "emails",
            "ticketNumbers",
            "errorMessages"

        ];

        imageFields.forEach(key => {

            const value =
                data[key];

            if (value) {

                profile[key] =
                    this.toArray(value);

            }

        });

        // Email from image data
        if (profile.email.length === 0) {

            profile.email =
                this.toArray(data.emails);

        }

        // Ticket numbers
        if (profile.ticketNumbers.length === 0) {

            profile.ticketNumbers =
                this.toArray(data.ticketNumbers);

        }

        // =========================================
        // EXTRACT FROM RAW CONTENT
        // =========================================

        this.extractFromText(
            profile
        );

        // =========================================
        // IMAGE SUMMARY
        // =========================================

        if (data.summary) {

            profile.facts.push(
                `Image Summary: ${data.summary}`
            );

        }

        // =========================================
        // IMAGE OCR TEXT
        // =========================================

        if (data.text) {

            profile.facts.push(
                `OCR Text: ${data.text}`
            );

        }

        // =========================================
        // KEYWORDS
        // =========================================

        profile.keywords =
            this.extractKeywords(
                content
            );

        profile.facts.push(
            ...profile.keywords
                .map(x => `Keyword: ${x}`)
        );

        return profile;

    }


    // =========================================
    // EXTRACT INFORMATION FROM TEXT
    // =========================================

    extractFromText(profile) {

        const text =
            profile.content || "";

        const add = (key, regex) => {

            const matches =
                text.match(regex);

            if (!matches) return;

            matches.forEach(match => {

                if (!profile[key].includes(match)) {

                    profile[key].push(match);

                }

            });

        };

        add(
            "incidentNumber",
            /\bINC\d+\b/gi
        );

        add(
            "kb",
            /\bKB\d+\b/gi
        );

        add(
            "task",
            /\bTASK\d+\b/gi
        );

        add(
            "ritm",
            /\bRITM\d+\b/gi
        );

        add(
            "change",
            /\bCHG\d+\b/gi
        );

        add(
            "ticketNumbers",
            /\b(?:INC|REQ|RITM|TASK|CHG|KB)\d+\b/gi
        );

        add(
            "email",
            /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi
        );

        add(
            "ipAddresses",
            /\b(?:\d{1,3}\.){3}\d{1,3}\b/g
        );

        add(
            "urls",
            /https?:\/\/[^\s<>"']+/gi
        );

        add(
            "errorMessages",
            /\b(?:error|exception|failed|failure|critical|timeout|denied|unable|cannot)\b[^\n]*/gi
        );

        const labelledFields = [

            ["user", /User\s*:?\s*([^\n\r]+)/i],
            ["caller", /Caller\s*:?\s*([^\n\r]+)/i],
            ["requestedFor", /Requested For\s*:?\s*([^\n\r]+)/i],

            ["company", /Company\s*:?\s*([^\n\r]+)/i],

            ["assignmentGroup", /Assignment Group\s*:?\s*([^\n\r]+)/i],
            ["assignedTo", /Assigned To\s*:?\s*([^\n\r]+)/i],

            ["priority", /Priority\s*:?\s*([^\n\r]+)/i],
            ["impact", /Impact\s*:?\s*([^\n\r]+)/i],
            ["urgency", /Urgency\s*:?\s*([^\n\r]+)/i],

            ["state", /State\s*:?\s*([^\n\r]+)/i],
            ["category", /Category\s*:?\s*([^\n\r]+)/i],
            ["subcategory", /Subcategory\s*:?\s*([^\n\r]+)/i],

            ["server", /Server\s*:?\s*([^\n\r]+)/i],
            ["hostname", /Hostname\s*:?\s*([^\n\r]+)/i],
            ["application", /Application\s*:?\s*([^\n\r]+)/i],
            ["device", /Device\s*:?\s*([^\n\r]+)/i],
            ["ci", /Configuration Item\s*:?\s*([^\n\r]+)/i],
            ["businessService", /Business Service\s*:?\s*([^\n\r]+)/i]

        ];

        labelledFields.forEach(
            ([key, regex]) => {

                const match =
                    text.match(regex);

                if (
                    match &&
                    match[1]
                ) {

                    const value =
                        match[1].trim();

                    if (
                        value &&
                        !profile[key].includes(value)
                    ) {

                        profile[key].push(value);

                    }

                }

            }
        );

        // =========================================
        // ADD ALL DISCOVERED FACTS
        // =========================================

        Object.keys(profile).forEach(key => {

            if (
                Array.isArray(profile[key])
            ) {

                profile[key].forEach(value => {

                    if (
                        value &&
                        !profile.facts.includes(
                            `${key}: ${value}`
                        )
                    ) {

                        profile.facts.push(
                            `${key}: ${value}`
                        );

                    }

                });

            }

        });

    }


    // =========================================
    // COMPARE FIELD CATEGORY
    // =========================================

    compareCategory(
        profiles,
        key,
        label,
        result
    ) {

        const entries = [];

        profiles.forEach(profile => {

            const values =
                profile[key] || [];

            values.forEach(value => {

                entries.push({

                    file: profile.name,

                    value: String(value)

                });

            });

        });

        if (!entries.length) {
            return;
        }

        const unique =
            this.uniqueValues(entries);

        // =========================================
        // SAME INFORMATION
        // =========================================

        if (
            unique.length === 1 &&
            entries.length >= 2
        ) {

            result.similarities.push({

                title: `✅ ${label}`,

                value: unique[0],

                files: entries,

                confidence: 100,

                reason: this.buildMatchReason(
                    label,
                    entries,
                    unique[0]
                )

            });

        }

        // =========================================
        // DIFFERENT INFORMATION
        // =========================================

        else if (
            unique.length > 1
        ) {

            result.differences.push({

                title: `⚠ ${label}`,

                value: unique.join(" vs "),

                files: entries,

                confidence: 100,

                reason: this.buildDifferenceReason(
                    label,
                    entries
                )

            });

        }

    }


    // =========================================
    // COMMON KEYWORDS
    // =========================================

    compareKeywords(
        profiles,
        result
    ) {

        if (profiles.length < 2) {
            return;
        }

        const sets =
            profiles.map(
                p => new Set(p.keywords)
            );

        const common =
            [...sets[0]].filter(
                word =>
                    sets.every(
                        set => set.has(word)
                    )
            );

        common
            .filter(word => word.length >= 5)
            .slice(0, 30)
            .forEach(word => {

                result.similarities.push({

                    title: `🔗 Common Topic: ${word}`,

                    value: word,

                    files: profiles.map(
                        profile => ({
                            file: profile.name,
                            value: "Found"
                        })
                    ),

                    confidence: 90,

                    reason: `

                        <div class="comparisonDetailBlock">

                            <div class="detailSectionTitle">
                                🔗 Common Information
                            </div>

                            <div>
                                The term
                                <b>${this.escape(word)}</b>
                                appears in all compared documents.
                            </div>

                            <br>

                            ${profiles.map(
                                p => `
                                    <b>📄 ${this.escape(p.name)}</b>
                                    — Found
                                    <br>
                                `
                            ).join("")}

                        </div>

                    `

                });

            });

    }


    // =========================================
// UNIQUE INFORMATION
// =========================================

findUniqueInformation(
    profiles,
    result
) {

    if (profiles.length < 2) {
        return;
    }

    profiles.forEach(profile => {

        const otherFacts =
            new Set(
                profiles
                    .filter(
                        p => p !== profile
                    )
                    .flatMap(
                        p => p.facts
                    )
                    // Ignore generic keyword facts
                    .filter(
                        fact =>
                            !String(fact)
                                .startsWith("Keyword:")
                    )
            );

      const uniqueFacts =
    profile.facts
        // Ignore generic keywords
        .filter(
            fact =>
                !String(fact)
                    .startsWith("Keyword:")
        )

        // Ignore empty values
        .filter(
            fact =>
                String(fact).trim().length > 5
        )

        // Ignore values that are effectively empty
        .filter(
            fact =>
                ![
                    "undefined",
                    "null",
                    "unknown",
                    "n/a",
                    "none"
                ].includes(
                    String(fact)
                        .trim()
                        .toLowerCase()
                )
        )

        // Only keep information not found elsewhere
        .filter(
            fact =>
                !otherFacts.has(fact)
        );

        uniqueFacts
            .slice(0, 40)
            .forEach(fact => {

                result.missing.push({

                    title:
                        `📌 Only in ${profile.name}`,

                    value: fact,

                    files: [{
                        file: profile.name,
                        value: fact
                    }],

                    confidence: 100,

                    reason: `

                        <div class="comparisonDetailBlock">

                            <div class="detailSectionTitle">
                                📌 Unique Information
                            </div>

                            <div>

                                This information was found
                                in <b>
                                ${this.escape(profile.name)}
                                </b>

                                but was not found in the
                                other compared documents.

                            </div>

                            <br>

                            <div class="comparisonFileValue">

                                ${this.escape(fact)}

                            </div>

                        </div>

                    `

                });

            });

    });

}


    // =========================================
    // IMAGE ANALYSIS
    // =========================================

    addImageAnalysis(
        profile,
        result
    ) {

        const data =
            profile.data || {};

        const parts = [];

        if (data.summary) {

            parts.push(
                `<b>Summary</b><br>${this.escape(data.summary)}`
            );

        }

        if (
            Array.isArray(data.applications) &&
            data.applications.length
        ) {

            parts.push(
                `<b>Applications</b><br>${
                    data.applications
                        .map(x => this.escape(String(x)))
                        .join("<br>")
                }`
            );

        }

        if (
            Array.isArray(data.servers) &&
            data.servers.length
        ) {

            parts.push(
                `<b>Servers</b><br>${
                    data.servers
                        .map(x => this.escape(String(x)))
                        .join("<br>")
                }`
            );

        }

        if (
            Array.isArray(data.hostnames) &&
            data.hostnames.length
        ) {

            parts.push(
                `<b>Hostnames</b><br>${
                    data.hostnames
                        .map(x => this.escape(String(x)))
                        .join("<br>")
                }`
            );

        }

        if (
            Array.isArray(data.ipAddresses) &&
            data.ipAddresses.length
        ) {

            parts.push(
                `<b>IP Addresses</b><br>${
                    data.ipAddresses
                        .map(x => this.escape(String(x)))
                        .join("<br>")
                }`
            );

        }

        if (
            Array.isArray(data.urls) &&
            data.urls.length
        ) {

            parts.push(
                `<b>URLs</b><br>${
                    data.urls
                        .map(x => this.escape(String(x)))
                        .join("<br>")
                }`
            );

        }

        if (
            Array.isArray(data.emails) &&
            data.emails.length
        ) {

            parts.push(
                `<b>Emails</b><br>${
                    data.emails
                        .map(x => this.escape(String(x)))
                        .join("<br>")
                }`
            );

        }

        if (
            Array.isArray(data.ticketNumbers) &&
            data.ticketNumbers.length
        ) {

            parts.push(
                `<b>Tickets</b><br>${
                    data.ticketNumbers
                        .map(x => this.escape(String(x)))
                        .join("<br>")
                }`
            );

        }

        if (
            Array.isArray(data.errorMessages) &&
            data.errorMessages.length
        ) {

            parts.push(
                `<b>Error Messages</b><br>${
                    data.errorMessages
                        .map(x => this.escape(String(x)))
                        .join("<br>")
                }`
            );

        }

        if (!parts.length) {
            return;
        }

        result.evidence.push({

            title:
                `🖼 Image Analysis — ${profile.name}`,

            value:
                "AI Vision Analysis",

            files: [{

                file: profile.name,

                value:
                    data.summary ||
                    "Image analyzed"

            }],

            reason: `

                <div class="comparisonDetailBlock">

                    <div class="detailSectionTitle">
                        🖼 What is this image?
                    </div>

                    ${parts.join("<br><br>")}

                    <br><br>

                    <div class="comparisonConclusion match">

                        ✅ Image analyzed using AI Vision/OCR.

                    </div>

                </div>

            `

        });

    }


    // =========================================
    // MATCH REASON
    // =========================================

    buildMatchReason(
        label,
        entries,
        value
    ) {

        return `

            <div class="comparisonDetailBlock">

                <div class="detailSectionTitle">
                    ✅ Why is this similar?
                </div>

                <div>

                    The field
                    <b>${this.escape(label)}</b>
                    contains the same value in the
                    compared documents.

                </div>

                <br>

                <div class="detailSectionTitle">
                    📄 File-by-file evidence
                </div>

                ${entries.map(
                    entry => `

                        <div class="comparisonFileRow">

                            <div class="comparisonFileName">
                                📄 ${this.escape(entry.file)}
                            </div>

                            <div class="comparisonFileValue">
                                ${this.escape(entry.value)}
                            </div>

                        </div>

                    `
                ).join("")}

                <br>

                <div class="comparisonConclusion match">

                    ✅ Common value:
                    <b>${this.escape(value)}</b>

                </div>

            </div>

        `;

    }


    // =========================================
    // DIFFERENCE REASON
    // =========================================

    buildDifferenceReason(
        label,
        entries
    ) {

        return `

            <div class="comparisonDetailBlock">

                <div class="detailSectionTitle">
                    ⚠ Why is this different?
                </div>

                <div>

                    The field
                    <b>${this.escape(label)}</b>
                    contains different values across
                    the compared documents.

                </div>

                <br>

                <div class="detailSectionTitle">
                    📄 File-by-file evidence
                </div>

                ${entries.map(
                    entry => `

                        <div class="comparisonFileRow">

                            <div class="comparisonFileName">
                                📄 ${this.escape(entry.file)}
                            </div>

                            <div class="comparisonFileValue">
                                ${this.escape(entry.value)}
                            </div>

                        </div>

                    `
                ).join("")}

            </div>

        `;

    }


    // =========================================
    // EVIDENCE DETAILS
    // =========================================

    buildEvidenceReason(profile) {

        return `

            <div class="comparisonDetailBlock">

                <div class="detailSectionTitle">
                    📄 Document Information
                </div>

                <b>File:</b>
                ${this.escape(profile.name)}

                <br>

                <b>Type:</b>
                ${this.escape(profile.type)}

                <br>

                <b>Content Length:</b>
                ${profile.content.length}

                characters

                <br><br>

                <div class="detailSectionTitle">
                    🔎 Extracted Facts
                </div>

                ${
                    profile.facts.length
                        ? profile.facts
                            .slice(0, 100)
                            .map(
                                fact =>
                                    `• ${this.escape(fact)}`
                            )
                            .join("<br>")
                        : "No structured facts detected."
                }

            </div>

        `;

    }


    // =========================================
    // HELPERS
    // =========================================

    toArray(value) {

        if (Array.isArray(value)) {
            return value
                .filter(Boolean)
                .map(String);
        }

        if (
            value !== undefined &&
            value !== null &&
            value !== ""
        ) {

            return [String(value)];

        }

        return [];

    }


    uniqueValues(entries) {

        return [
            ...new Set(
                entries.map(
                    x =>
                        String(x.value)
                            .trim()
                            .toLowerCase()
                )
            )
        ].map(
            normalized =>
                entries.find(
                    x =>
                        String(x.value)
                            .trim()
                            .toLowerCase() ===
                        normalized
                )?.value
        );

    }


    extractKeywords(text) {

        return [
            ...new Set(

                (text.match(
                    /\b[A-Za-z][A-Za-z0-9_-]{4,}\b/g
                ) || [])

                    .map(
                        word =>
                            word.toLowerCase()
                    )

            )
        ].slice(0, 100);

    }


    calculateConfidence(
        profiles,
        result
    ) {

        if (profiles.length < 2) {
            return 0;
        }

        const total =
            result.similarities.length +
            result.differences.length;

        if (!total) {
            return 0;
        }

        return Math.min(
            100,
            Math.round(
                (
                    result.similarities.length /
                    total
                ) * 100
            )
        );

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
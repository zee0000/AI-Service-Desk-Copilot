// =========================================
// UNIVERSAL CONTEXT BUILDER
// =========================================

"use strict";

function buildContext(parsedRecord) {

    return {

        record: parsedRecord.record,

        page: parsedRecord.page,

        text: parsedRecord.text,

        fields: parsedRecord.extractedFields,

        fieldCount: parsedRecord.fieldCount,

        activities: [],

        emails: [],

        attachments: [],

        relatedRecords: [],

        timeline: [],

        knowledge: [],

        environment: {

            url: window.location.href,

            hostname: window.location.hostname,

            title: document.title

        }

    };

}
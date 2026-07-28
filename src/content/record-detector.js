// =========================================
// RECORD DETECTOR
// =========================================

"use strict";

export function detectRecordType() {

    const number =
        document.querySelector("#sys_display\\.incident\\.number")?.value ||

        document.querySelector("#sys_display\\.sc_req_item\\.number")?.value ||

        document.querySelector("#sys_display\\.task\\.number")?.value ||

        document.querySelector("#sys_display\\.problem\\.number")?.value ||

        document.querySelector("#sys_display\\.change_request\\.number")?.value ||

        document.querySelector("#sys_display\\.kb_knowledge\\.number")?.value ||

        "";

    if (number.startsWith("INC")) {

        return {
            recordType: "incident",
            table: "incident",
            number
        };

    }

    if (number.startsWith("RITM")) {

        return {
            recordType: "ritm",
            table: "sc_req_item",
            number
        };

    }

    if (number.startsWith("TASK")) {

        return {
            recordType: "task",
            table: "task",
            number
        };

    }

    if (number.startsWith("SCTASK")) {

        return {
            recordType: "sctask",
            table: "sc_task",
            number
        };

    }

    if (number.startsWith("PRB")) {

        return {
            recordType: "problem",
            table: "problem",
            number
        };

    }

    if (number.startsWith("CHG")) {

        return {
            recordType: "change",
            table: "change_request",
            number
        };

    }

    if (number.startsWith("KB")) {

        return {
            recordType: "knowledge",
            table: "kb_knowledge",
            number
        };

    }

    return {

        recordType: "unknown",

        table: "",

        number

    };

}
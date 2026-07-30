// =========================================
// SERVICENOW PAGE RESOLVER
// =========================================

"use strict";

export function detectPageType() {

    const path = window.location.pathname;

    if (path.startsWith("/incident.do")) {

        return {
            type: "classic-incident",
            supported: true
        };

    }

    if (path.startsWith("/task.do")) {

        return {
            type: "classic-task",
            supported: true
        };

    }

    if (path.startsWith("/change_request.do")) {

        return {
            type: "classic-change",
            supported: true
        };

    }

    if (path.startsWith("/problem.do")) {

        return {
            type: "classic-problem",
            supported: true
        };

    }

    if (path.startsWith("/sc_req_item.do")) {

        return {
            type: "classic-ritm",
            supported: true
        };

    }

    if (path.startsWith("/sc_task.do")) {

        return {
            type: "classic-sctask",
            supported: true
        };

    }

    if (path.startsWith("/kb_knowledge.do")) {

        return {
            type: "knowledge",
            supported: true
        };

    }

    if (path.startsWith("/now/nav")) {

        return {
            type: "navigator",
            supported: false,
            reason: "Navigator shell detected"
        };

    }

    return {

        type: "unknown",

        supported: false

    };

}
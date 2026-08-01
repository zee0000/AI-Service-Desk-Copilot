// =========================================
// ATTACHMENT MODEL
// =========================================

import { AttachmentStatus } from "./attachment-types.js";

export function createAttachment(data = {}) {

    return {

        id: crypto.randomUUID(),

        sysId: data.sysId || "",

        name: data.name || "",

        extension: data.extension || "",

        mime: data.mime || "",

        size: data.size || 0,

        url: data.url || "",

        selected: true,

        status: AttachmentStatus.DISCOVERED,

        progress: 0,

        downloaded: false,

        parsed: false,

        aiReady: false,

        hash: "",

        summary: "",

        keywords: [],

        entities: [],

        document: null

    };

}
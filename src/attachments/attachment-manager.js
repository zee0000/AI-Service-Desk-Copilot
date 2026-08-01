// =========================================
// ATTACHMENT MANAGER
// =========================================

import { createAttachment } from "./attachment-model.js";
import { getCategory, getExtension } from "./attachment-utils.js";

export class AttachmentManager {

    constructor() {

        this.attachments = [];

    }

    add(data) {

        const attachment = createAttachment({

            ...data,

            extension: getExtension(data.name),

            category: getCategory(data.name)

        });

        this.attachments.push(attachment);

        return attachment;

    }

    getAll() {

        return this.attachments;

    }

    clear() {

        this.attachments = [];

    }

    getSelected() {

        return this.attachments.filter(a => a.selected);

    }

    selectAll() {

        this.attachments.forEach(a => a.selected = true);

    }

    clearSelection() {

        this.attachments.forEach(a => a.selected = false);

    }

}
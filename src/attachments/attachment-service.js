// =========================================
// ATTACHMENT SERVICE
// =========================================

import { discoverAttachments } from "./attachment-discovery.js";
import { AttachmentManager } from "./attachment-manager.js";
import { AttachmentDownloader } from "./attachment-downloader.js";

export class AttachmentService {

    constructor() {

        this.manager = new AttachmentManager();

        this.downloader = new AttachmentDownloader();

    }

    async load() {

        this.manager.clear();

        const files = discoverAttachments();

        for (const file of files) {

            const attachment = this.manager.add(file);

            const result = await this.downloader.download(attachment);

            console.log("=================================");
            console.log("DOWNLOAD RESULT");
            console.log(result);
            console.log("=================================");

            // Store download result for future parser
            attachment.download = result;

        }

        return this.manager.getAll();

    }

}
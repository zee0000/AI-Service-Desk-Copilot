// =========================================
// ATTACHMENT DOWNLOADER
// =========================================

import { DownloadService } from "./download-service.js";

const service = new DownloadService();

export class AttachmentDownloader {

    async download(attachment) {

        return await service.download(attachment);

    }

}
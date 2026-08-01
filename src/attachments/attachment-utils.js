// =========================================
// ATTACHMENT UTILITIES
// =========================================

import { AttachmentCategory } from "./attachment-types.js";

export function getExtension(filename = "") {

    return filename.split(".").pop().toLowerCase();

}

export function getCategory(filename = "") {

    const ext = getExtension(filename);

    switch (ext) {

        case "pdf":
            return AttachmentCategory.PDF;

        case "docx":
            return AttachmentCategory.DOCX;

        case "xlsx":
            return AttachmentCategory.XLSX;

        case "csv":
            return AttachmentCategory.CSV;

        case "txt":
            return AttachmentCategory.TXT;

        case "log":
            return AttachmentCategory.LOG;

        case "json":
            return AttachmentCategory.JSON;

        case "xml":
            return AttachmentCategory.XML;

        case "sql":
            return AttachmentCategory.SQL;

        case "png":
            return AttachmentCategory.PNG;

        case "jpg":
            return AttachmentCategory.JPG;

        case "jpeg":
            return AttachmentCategory.JPEG;

        default:
            return AttachmentCategory.UNKNOWN;

    }

}
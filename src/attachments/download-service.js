// =========================================
// DOWNLOAD SERVICE
// =========================================

import { createDownloadResult } from "./download-result.js";

export class DownloadService {

    async download(attachment) {

        const result = createDownloadResult();

        try {

            const response = await fetch(attachment.url, {

                credentials: "include"

            });

            if (!response.ok) {

                throw new Error("Download failed");

            }

            const blob = await response.blob();

            result.success = true;

            result.blob = blob;

            result.size = blob.size;

            result.mime = blob.type;

            result.file = new File(

                [blob],

                attachment.name,

                {

                    type: blob.type

                }

            );

            return result;

        }

        catch (error) {

            result.error = error.message;

            return result;

        }

    }

}
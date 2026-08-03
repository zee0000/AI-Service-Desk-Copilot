// =========================================
// ATTACHMENT PARSER
// =========================================

import { detectFileType } from "./file-type.js";
import { parseTextFile } from "./text-parser.js";
import { parseImageFile } from "./image-parser.js";
import { parsePDFFile } from "./pdf-parser.js";
import { parseDOCXFile } from "./docx-parser.js";
import { parseExcelFile } from "./excel-parser.js";
import { parseEmailFile } from "./email-parser.js";
import { parseMSGFile } from "./msg-parser.js";
import { parseZIPFile } from "./zip-parser.js";

export async function parseAttachment(file) {

  const fileInfo = detectFileType(file);

  console.log("=================================");
  console.log("ATTACHMENT PARSER");
  console.log(file.name);
  console.log(fileInfo.category);
  console.log("=================================");

  try {

    switch (fileInfo.category) {

      // =========================================
      // TEXT
      // =========================================

      case "text":

        return {
          success: true,
          type: "text",
          content: await parseTextFile(file),
          metadata: {
            fileName: file.name,
            mime: file.type,
            size: file.size,
          },
        };

      // =========================================
      // EMAIL
      // =========================================

      case "email": {

        const result = await parseEmailFile(file);

        result.type = "email";

        return result;
      }

      // =========================================
      // MSG
      // =========================================

      case "msg": {

        const result = await parseMSGFile(file);

        result.type = "msg";

        return result;
      }

      // =========================================
      // ZIP
      // =========================================

      case "zip": {

        const result = await parseZIPFile(file);

        result.type = "zip";

        return result;
      }

      // =========================================
      // IMAGE
      // =========================================

      case "image": {

        const result = await parseImageFile(file);

        result.type = "image";

        return result;
      }

      // =========================================
      // PDF
      // =========================================

      case "pdf": {

        const result = await parsePDFFile(file);

        result.type = "pdf";

        return result;
      }

      // =========================================
      // WORD
      // =========================================

      case "word": {

        const result = await parseDOCXFile(file);

        result.type = "word";

        return result;
      }

      // =========================================
      // EXCEL
      // =========================================

      case "excel": {

        const result = await parseExcelFile(file);

        result.type = "excel";

        return result;
      }

      // =========================================
      // UNKNOWN
      // =========================================

      default:

        return {
          success: false,
          type: "unknown",
          content: "",
          message: "Unsupported attachment type",
          metadata: {
            fileName: file.name,
            mime: file.type,
            size: file.size,
          },
        };

    }

  } catch (error) {

    console.error("Attachment Parser Error:", error);

    return {
      success: false,
      type: fileInfo.category || "unknown",
      content: "",
      error: error.message,
      metadata: {
        fileName: file.name,
        mime: file.type,
        size: file.size,
      },
    };

  }

}
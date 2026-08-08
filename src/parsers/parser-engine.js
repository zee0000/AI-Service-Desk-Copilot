// =========================================
// PARSER ENGINE
// =========================================
import { normalizeAttachment } from "../ai/normalize-attachment.js";
import { parseTextFile } from "./text-parser.js";
import { detectFileType } from "./file-type.js";
import { parseImageFile } from "./image-parser.js";
import { parsePDFFile } from "./pdf-parser.js";
import { parseDOCXFile } from "./docx-parser.js";
import { parseExcelFile } from "./excel-parser.js";
import { parseEmailFile } from "./email-parser.js";
import { parseMSGFile } from "./msg-parser.js";
import { parseZIPFile } from "./zip-parser.js";

export async function parseFile(file) {

    const fileInfo = detectFileType(file);

    console.log("========== FILE TYPE ==========");
    console.log(fileInfo);

    let parsed;

    try {

        switch (fileInfo.category) {

            case "text":

                parsed = {
                    success: true,
                    type: "text",
                    content: await parseTextFile(file)
                };

                break;

            case "email":

                parsed = await parseEmailFile(file);

                break;

            case "msg":

                parsed = await parseMSGFile(file);

                break;

            case "zip":

                parsed = await parseZIPFile(file);

                break;

            case "image":

                parsed = await parseImageFile(file);

                break;

            case "pdf":

                parsed = await parsePDFFile(file);

                break;

            case "word":

                parsed = await parseDOCXFile(file);

                break;

            case "excel":

                parsed = await parseExcelFile(file);

                break;

            default:

                return {
                    success: false,
                    type: "unknown",
                    content: "",
                    message: "Unsupported file type"
                };

        }

        // =========================================
        // NORMALIZE PARSER OUTPUT
        // =========================================

        const content =
            typeof parsed?.content === "string"
                ? parsed.content
                : "";

        const normalized = normalizeAttachment({

            content,

            type:
                parsed?.type ||
                fileInfo.category ||
                "unknown",

            metadata: {
                fileName:
                    file.name ||
                    "Unknown"
            }

        });

        // Preserve parser-specific data
        normalized.data = {
            ...(parsed?.data || {}),
            ...normalized
        };

        normalized.success = parsed?.success !== false;

        normalized.type =
            parsed?.type ||
            fileInfo.category ||
            "unknown";

        normalized.content = content;

        normalized.fileName =
            file.name ||
            normalized.fileName ||
            "Unknown";
console.log("========== NORMALIZED PARSER OUTPUT ==========");
console.log("File:", normalized.fileName);
console.log("Type:", normalized.type);
console.log("Incident:", normalized.incidentNumber);
console.log("User:", normalized.user);
console.log("Company:", normalized.company);
console.log("Priority:", normalized.priority);
console.log("Assignment Group:", normalized.assignmentGroup);
console.log("Assigned To:", normalized.assignedTo);
console.log("Server:", normalized.server);
console.log("Hostname:", normalized.hostname);
console.log("Email:", normalized.email);
console.log("KB:", normalized.kb);
console.log("==============================================");
        return normalized;

    } catch (error) {

        console.error(
            "Parser error:",
            file?.name,
            error
        );

        return {
            success: false,
            type: fileInfo.category || "unknown",
            content: "",
            fileName: file?.name || "Unknown",
            message: error.message
        };

    }

}
// =========================================
// PARSER ENGINE
// =========================================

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

  switch (fileInfo.category) {
    case "text":
      return {
        success: true,
        type: "text",
        content: await parseTextFile(file),
      };
case "email":
  return await parseEmailFile(file);

case "msg":
  return await parseMSGFile(file);

case "zip":
  return await parseZIPFile(file);
    case "image":
      return await parseImageFile(file);

    case "pdf":
      return await parsePDFFile(file);

    case "word":
      return await parseDOCXFile(file);

    case "excel":
      return await parseExcelFile(file);

    default:
      return {
        success: false,
        type: "unknown",
        content: "",
        message: "Unsupported file type",
      };
  }
}
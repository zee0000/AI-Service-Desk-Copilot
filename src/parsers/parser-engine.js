// =========================================
// PARSER ENGINE
// =========================================

import { parseTextFile } from "./text-parser.js";
import { detectFileType } from "./file-type.js";
import { parseImageFile } from "./image-parser.js";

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

    case "image":
  return await parseImageFile(file);

    default:
      return {
        success: false,
        type: "unknown",
        content: "",
      };
  }
}
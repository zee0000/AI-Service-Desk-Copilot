// =========================================
// PARSER ENGINE
// =========================================

import { parseTextFile } from "./text-parser.js";
import { detectFileType } from "./file-type.js";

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
      return {
        success: true,
        type: "image",
        content: "",
        metadata: {
          fileName: file.name,
          mime: file.type,
          size: file.size,
          extension: fileInfo.extension,
        },
      };

    default:
      return {
        success: false,
        type: "unknown",
        content: "",
      };
  }
}
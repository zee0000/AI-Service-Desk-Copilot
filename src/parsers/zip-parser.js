// =========================================
// ZIP PARSER
// =========================================

import JSZip from "jszip";

export async function parseZIPFile(file) {
  console.log("=================================");
  console.log("ZIP PARSER");
  console.log(file.name);
  console.log("=================================");

  try {
    const buffer = await file.arrayBuffer();

    const zip = await JSZip.loadAsync(buffer);

    let content = "";

    const files = [];

    for (const fileName of Object.keys(zip.files)) {
      const entry = zip.files[fileName];

      files.push(fileName);

      if (entry.dir) continue;

      content += `===== ${fileName} =====\n`;

      if (
        /\.(txt|log|csv|json|xml|md)$/i.test(fileName)
      ) {
        try {
          content += await entry.async("text");
        } catch {
          content += "[Unable to read file]";
        }
      } else {
        content += "[Binary File]";
      }

      content += "\n\n";
    }

    return {
      success: true,

      type: "zip",

      content: content.trim(),

      metadata: {
        fileName: file.name,
        mime: file.type,
        size: file.size,
        files,
        fileCount: files.length,
      },

      parser: "jszip",

      status: "completed",
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,

      type: "zip",

      content: "",

      error: error.message,

      metadata: {
        fileName: file.name,
        mime: file.type,
        size: file.size,
      },

      parser: "jszip",

      status: "failed",
    };
  }
}
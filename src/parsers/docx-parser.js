// =========================================
// DOCX PARSER
// =========================================

import mammoth from "mammoth";

export async function parseDOCXFile(file) {
  console.log("=================================");
  console.log("DOCX PARSER");
  console.log(file.name);
  console.log("=================================");

  try {
    const buffer = await file.arrayBuffer();

    const result = await mammoth.extractRawText({
      arrayBuffer: buffer,
    });

    return {
      success: true,

      type: "word",

      content: result.value.trim(),

      metadata: {
        fileName: file.name,
        mime: file.type,
        size: file.size,
      },

      parser: "mammoth",

      status: "completed",
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,

      type: "word",

      content: "",

      error: error.message,

      metadata: {
        fileName: file.name,
        mime: file.type,
        size: file.size,
      },

      parser: "mammoth",

      status: "failed",
    };
  }
}

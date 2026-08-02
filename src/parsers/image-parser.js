// =========================================
// IMAGE PARSER
// =========================================

import { createWorker } from "tesseract.js";

let worker = null;

async function getWorker() {
  if (!worker) {
    worker = await createWorker("eng");
  }

  return worker;
}

export async function parseImageFile(file) {
  try {
    const ocr = await getWorker();

    console.log("=================================");
    console.log("RUNNING OCR");
    console.log(file.name);
    console.log("=================================");

    const {
      data: { text },
    } = await ocr.recognize(file);

    return {
      success: true,

      type: "image",

      content: text.trim(),

      metadata: {
        fileName: file.name,

        mime: file.type,

        size: file.size,
      },
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,

      type: "image",

      content: "",

      error: error.message,
    };
  }
}
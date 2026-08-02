// =========================================
// IMAGE PARSER
// =========================================

import { createWorker } from "tesseract.js";

let worker = null;

async function getWorker() {
  if (worker) {
    return worker;
  }

  worker = await createWorker("eng", 1, {
    workerPath: chrome.runtime.getURL("src/assets/ocr/worker.min.js"),

    corePath: chrome.runtime.getURL("src/assets/ocr/tesseract-core.js"),

    langPath: chrome.runtime.getURL("src/assets/ocr/lang"),
  });

  return worker;
}

export async function parseImageFile(file) {
  console.log("=================================");
  console.log("OCR STARTED");
  console.log(file.name);
  console.log("=================================");

  try {
    const worker = await getWorker();

    const {
      data: { text },
    } = await worker.recognize(file);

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
  } catch (err) {
    console.error(err);

    return {
      success: false,

      type: "image",

      content: "",

      error: err.message,
    };
  }
}
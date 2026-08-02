// =========================================
// IMAGE PARSER
// =========================================

import { createWorker } from "tesseract.js";

let worker = null;

async function getWorker() {
  if (worker) {
    return worker;
  }

  const workerPath = chrome.runtime.getURL("src/assets/ocr/worker.min.js");
const corePath = chrome.runtime.getURL("src/assets/ocr/tesseract-core.js");
const langPath = chrome.runtime.getURL("src/assets/ocr/lang");

console.log("========== OCR PATHS ==========");
console.log("Worker :", workerPath);
console.log("Core   :", corePath);
console.log("Lang   :", langPath);
console.log("===============================");

worker = await createWorker("eng", 1, {
  workerPath,
  corePath,
  langPath,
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
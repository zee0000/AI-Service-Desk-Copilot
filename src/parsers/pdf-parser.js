// =========================================
// PDF PARSER
// =========================================

import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc =
  chrome.runtime.getURL(
    "src/assets/pdf/pdf.worker.min.mjs"
  );

export async function parsePDFFile(file) {
  console.log("=================================");
  console.log("PDF PARSER");
  console.log(file.name);
  console.log("=================================");

  try {
    const buffer = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
      data: buffer,
    }).promise;

    let text = "";

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);

      const content = await page.getTextContent();

      text += content.items
        .map((item) => item.str)
        .join(" ");

      text += "\n\n";
    }

    return {
      success: true,

      type: "pdf",

      content: text.trim(),

      metadata: {
        fileName: file.name,
        mime: file.type,
        size: file.size,
        pages: pdf.numPages,
      },

      parser: "pdfjs-dist",

      status: "completed",
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,

      type: "pdf",

      content: "",

      error: error.message,

      metadata: {
        fileName: file.name,
        mime: file.type,
        size: file.size,
      },

      parser: "pdfjs-dist",

      status: "failed",
    };
  }
}
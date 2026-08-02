// =========================================
// IMAGE PARSER
// =========================================

// OCR integration will be added later using
// a proper build system (Vite/Webpack).

export async function parseImageFile(file) {
  console.log("=================================");
  console.log("IMAGE PARSER");
  console.log(file.name);
  console.log("=================================");

  return {
    success: true,

    type: "image",

    content: "",

    metadata: {
      fileName: file.name,

      mime: file.type,

      size: file.size,
    },

    ocr: {
      status: "pending",

      engine: "tesseract",

      message: "OCR not integrated yet.",
    },
  };
}
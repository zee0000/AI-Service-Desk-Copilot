// =========================================
// PDF PARSER
// =========================================

export async function parsePDFFile(file) {
  console.log("=================================");
  console.log("PDF PARSER");
  console.log(file.name);
  console.log("=================================");

  return {
    success: true,

    type: "pdf",

    content: "",

    metadata: {
      fileName: file.name,

      mime: file.type,

      size: file.size,
    },

    parser: "pdf",

    status: "pending",
  };
}
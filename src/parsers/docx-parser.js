// =========================================
// DOCX PARSER
// =========================================

export async function parseDOCXFile(file) {
  console.log("=================================");
  console.log("DOCX PARSER");
  console.log(file.name);
  console.log("=================================");

  return {
    success: true,

    type: "docx",

    content: "",

    metadata: {
      fileName: file.name,

      mime: file.type,

      size: file.size,
    },

    parser: "docx",

    status: "pending",
  };
}
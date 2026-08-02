// =========================================
// EXCEL PARSER
// =========================================

export async function parseExcelFile(file) {
  console.log("=================================");
  console.log("EXCEL PARSER");
  console.log(file.name);
  console.log("=================================");

  return {
    success: true,

    type: "excel",

    content: "",

    metadata: {
      fileName: file.name,

      mime: file.type,

      size: file.size,
    },

    parser: "excel",

    status: "pending",
  };
}
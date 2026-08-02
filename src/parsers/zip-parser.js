// =========================================
// ZIP PARSER
// =========================================

export async function parseZIPFile(file) {
  console.log("=================================");
  console.log("ZIP PARSER");
  console.log(file.name);
  console.log("=================================");

  return {
    success: true,

    type: "zip",

    content: "",

    metadata: {
      fileName: file.name,
      mime: file.type,
      size: file.size,
    },

    parser: "zip",

    status: "pending",
  };
}
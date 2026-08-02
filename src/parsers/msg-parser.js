// =========================================
// MSG PARSER (Outlook)
// =========================================

export async function parseMSGFile(file) {
  console.log("=================================");
  console.log("MSG PARSER");
  console.log(file.name);
  console.log("=================================");

  return {
    success: true,

    type: "msg",

    content: "",

    metadata: {
      fileName: file.name,
      mime: file.type,
      size: file.size,
    },

    parser: "msg",

    status: "pending",
  };
}
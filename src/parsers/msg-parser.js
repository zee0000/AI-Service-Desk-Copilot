// =========================================
// MSG PARSER (Outlook)
// =========================================

export async function parseMSGFile(file) {
  console.log("=================================");
  console.log("MSG PARSER");
  console.log(file.name);
  console.log("=================================");

  return {
    success: false,

    type: "msg",

    content: "",

    metadata: {
      fileName: file.name,
      mime: file.type,
      size: file.size,
    },

    parser: "msg",

    status: "unsupported",

    message:
      "Outlook .msg parsing will be implemented using msgreader/browser in the next phase.",
  };
}
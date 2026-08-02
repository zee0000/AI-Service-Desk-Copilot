// =========================================
// EMAIL PARSER (.EML)
// =========================================

export async function parseEmailFile(file) {
  console.log("=================================");
  console.log("EMAIL PARSER");
  console.log(file.name);
  console.log("=================================");

  return {
    success: true,

    type: "email",

    content: "",

    metadata: {
      fileName: file.name,
      mime: file.type,
      size: file.size,
    },

    parser: "email",

    status: "pending",
  };
}
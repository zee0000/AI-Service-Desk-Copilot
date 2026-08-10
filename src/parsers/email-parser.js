// =========================================
// EMAIL PARSER (.EML)
// Browser Compatible
// =========================================

export async function parseEmailFile(file) {
  console.log("=================================");
  console.log("EMAIL PARSER");
  console.log(file.name);
  console.log("=================================");

  try {
    const text = await file.text();

    return {
      success: true,

      type: "email",

      content: text,

      metadata: {
        fileName: file.name,
        mime: file.type,
        size: file.size,
      },

      parser: "browser",

      status: "completed",
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,

      type: "email",

      content: "",

      error: error.message,

      metadata: {
        fileName: file.name,
        mime: file.type,
        size: file.size,
      },

      parser: "browser",

      status: "failed",
    };
  }
}

// =========================================
// OUTLOOK MSG PARSER
// =========================================

import { MSGReader } from "@kenjiuno/msgreader";

export async function parseMSGFile(file) {
  console.log("=================================");
  console.log("MSG PARSER");
  console.log(file.name);
  console.log("=================================");

  try {
    const buffer = await file.arrayBuffer();

    const reader = new MSGReader(buffer);

    const msg = reader.getFileData();

    const content = [
      `Subject: ${msg.subject || ""}`,
      `From: ${msg.senderName || ""} <${msg.senderEmail || ""}>`,
      `To: ${msg.recipients?.map(r => r.name || r.email).join(", ") || ""}`,
      `Date: ${msg.messageDeliveryTime || ""}`,
      "",
      msg.body || msg.bodyHTML || "",
    ]
      .join("\n")
      .trim();

    return {
      success: true,

      type: "msg",

      content,

      metadata: {
        fileName: file.name,
        mime: file.type,
        size: file.size,

        subject: msg.subject || "",

        sender: msg.senderName || "",

        senderEmail: msg.senderEmail || "",

        recipients:
          msg.recipients?.map((r) => ({
            name: r.name,
            email: r.email,
          })) || [],

        attachments:
          msg.attachments?.map((a) => a.fileName) || [],
      },

      parser: "@kenjiuno/msgreader",

      status: "completed",
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,

      type: "msg",

      content: "",

      error: error.message,

      metadata: {
        fileName: file.name,
        mime: file.type,
        size: file.size,
      },

      parser: "@kenjiuno/msgreader",

      status: "failed",
    };
  }
}
// =========================================
// OUTLOOK MSG PARSER
// =========================================

import MsgReader from "@kenjiuno/msgreader";

export async function parseMSGFile(file) {
  console.log("=================================");
  console.log("MSG PARSER");
  console.log(file.name);
  console.log("=================================");

  try {
    const buffer = await file.arrayBuffer();

    const reader = new MsgReader(buffer);

    const msg = reader.getFileData();

    console.log("MSG DATA");
    console.log(msg);

    const recipients = msg.recipients || [];

    const attachments = msg.attachments || [];

    const body =
      msg.body ||
      msg.bodyHTML ||
      msg.message ||
      "";

    const content = [
      `Subject: ${msg.subject || ""}`,
      `From: ${msg.senderName || ""} <${msg.senderEmail || ""}>`,
      `To: ${recipients
        .map((r) => r.name || r.email || "")
        .join(", ")}`,
      `Date: ${msg.messageDeliveryTime || ""}`,
      "",
      body,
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

        recipients,

        attachments: attachments.map((a) => ({
          fileName: a.fileName,
          mime: a.mimeType,
          size: a.contentLength,
        })),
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
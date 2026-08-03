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

    const recipients = msg.recipients || [];

    const attachments = msg.attachments || [];

    const sender =
      msg.senderName ||
      msg.senderEmail ||
      msg.lastModifierName ||
      "";

    const content = [
      `Subject: ${msg.subject || ""}`,
      `From: ${sender}`,
      `To: ${recipients
        .map((r) => r.name || r.email || r.displayName || "")
        .join(", ")}`,
      `Date: ${msg.messageDeliveryTime || ""}`,
      "",
      msg.body || "",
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

        conversationTopic:
          msg.conversationTopic || "",

        sender,

        recipients,

        attachmentCount:
          attachments.length,

        attachments: attachments.map((a) => ({
          fileName:
            a.fileName ||
            a.longFileName ||
            "",

          mimeType:
            a.mimeType ||
            "",

          size:
            a.data?.length ||
            0,
        })),

        created:
          msg.creationTime || "",

        delivered:
          msg.messageDeliveryTime || "",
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
// =========================================
// OUTLOOK MSG PARSER
// =========================================

import MsgReader from "@kenjiuno/msgreader";
import { parseAttachment } from "./attachment-parser.js";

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

    // =========================================
    // PARSE ATTACHMENTS
    // =========================================

    const parsedAttachments = [];

    for (const attachment of attachments) {
      try {
        const attachmentData = reader.getAttachment(attachment);

      const extension = attachmentData.fileName
  .split(".")
  .pop()
  .toLowerCase();

const mimeTypes = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  bmp: "image/bmp",

  pdf: "application/pdf",

  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",

  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  xls: "application/vnd.ms-excel",

  txt: "text/plain",

  msg: "application/vnd.ms-outlook",

  eml: "message/rfc822",
};

const attachmentFile = new File(
  [attachmentData.content],
  attachmentData.fileName,
  {
    type: mimeTypes[extension] || "application/octet-stream",
  }
);

        console.log(
          "Parsing attachment:",
          attachmentFile.name
        );

        const parsed = await parseAttachment(
          attachmentFile
        );

        parsedAttachments.push({
          fileName: attachmentData.fileName,
          parsed,
        });
      } catch (err) {
        console.error(
          "Attachment parse failed:",
          err
        );

        parsedAttachments.push({
          fileName:
            attachment.fileName ||
            "Unknown",

          error: err.message,
        });
      }
    }

    // =========================================
    // EMAIL CONTENT
    // =========================================

    const sender =
      msg.senderName ||
      msg.senderEmail ||
      msg.lastModifierName ||
      "";

    const content = [
      `Subject: ${msg.subject || ""}`,
      `From: ${sender}`,
      `To: ${recipients
        .map(
          (r) =>
            r.name ||
            r.email ||
            r.displayName ||
            ""
        )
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

        subject:
          msg.subject || "",

        conversationTopic:
          msg.conversationTopic || "",

        sender,

        recipients,

        attachmentCount:
          attachments.length,

        attachments:
          parsedAttachments,

        created:
          msg.creationTime || "",

        delivered:
          msg.messageDeliveryTime || "",
      },

      parser:
        "@kenjiuno/msgreader",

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

      parser:
        "@kenjiuno/msgreader",

      status: "failed",
    };
  }
}
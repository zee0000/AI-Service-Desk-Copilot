// =========================================
// OUTLOOK MSG PARSER
// =========================================

import MsgReader from "@kenjiuno/msgreader";

export async function parseMSGFile(file) {
  const buffer = await file.arrayBuffer();

  const reader = new MsgReader(buffer);

  console.log("========== MSG READER ==========");
  console.log(reader);

  console.log("Methods:");
  console.log(Object.getOwnPropertyNames(Object.getPrototypeOf(reader)));

  return {
    success: false,
    type: "msg",
    content: "",
    error: "Debug",
    metadata: {
      fileName: file.name,
      size: file.size,
    },
  };
}
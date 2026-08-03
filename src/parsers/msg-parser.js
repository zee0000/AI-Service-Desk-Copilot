// =========================================
// OUTLOOK MSG PARSER
// =========================================

import * as MsgReaderLib from "@kenjiuno/msgreader";

console.log("=================================");
console.log("MSG LIB IMPORT");
console.log(MsgReaderLib);
console.log("=================================");

export async function parseMSGFile(file) {
  console.log("=================================");
  console.log("MSG PARSER");
  console.log(file.name);
  console.log("=================================");

  console.log("MSG LIB KEYS:", Object.keys(MsgReaderLib));

for (const key in MsgReaderLib) {
  console.log(key, MsgReaderLib[key]);
}

  return {
    success: false,

    type: "msg",

    content: "",

    error: "Debug",

    metadata: {
      fileName: file.name,
      mime: file.type,
      size: file.size,
    },

    parser: "@kenjiuno/msgreader",

    status: "debug",
  };
}
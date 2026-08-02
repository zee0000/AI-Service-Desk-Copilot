// =========================================
// PARSER ENGINE
// =========================================

import { parseTextFile } from "./text-parser.js";

export async function parseFile(file) {
  const name = file.name.toLowerCase();

  if (
    name.endsWith(".txt") ||
    name.endsWith(".log") ||
    name.endsWith(".csv") ||
    name.endsWith(".json") ||
    name.endsWith(".xml")
  ) {
    return {
      success: true,
      type: "text",
      content: await parseTextFile(file),
    };
  }

  return {
    success: false,
    type: "unknown",
    content: "",
  };
}
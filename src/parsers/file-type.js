// =========================================
// FILE TYPE DETECTOR
// =========================================

export function detectFileType(file) {
  const name = (file.name || "").toLowerCase();
  const mime = (file.type || "").toLowerCase();

  const extension = name.includes(".")
    ? name.split(".").pop()
    : "";

  const imageExtensions = ["png", "jpg", "jpeg", "gif", "bmp", "webp"];
  const textExtensions = ["txt", "log", "csv", "json", "xml"];
  const officeExtensions = ["docx", "xlsx"];
  const pdfExtensions = ["pdf"];

// Image detection by extension OR MIME type
if (
  imageExtensions.includes(extension) ||
  mime.startsWith("image/")
) {
  return {
    category: "image",
    extension: extension || mime.split("/")[1],
    mime,
  };
}

  if (pdfExtensions.includes(extension)) {
    return {
      category: "pdf",
      extension,
      mime,
    };
  }

  if (officeExtensions.includes(extension)) {
    return {
      category: extension,
      extension,
      mime,
    };
  }

  if (textExtensions.includes(extension)) {
    return {
      category: "text",
      extension,
      mime,
    };
  }

  return {
    category: "unknown",
    extension,
    mime,
  };
}
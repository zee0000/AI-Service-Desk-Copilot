// =========================================
// FILE TYPE DETECTOR
// =========================================

export function detectFileType(file) {
  const name = (file.name || "").toLowerCase();
  const mime = (file.type || "").toLowerCase();

  const extension = name.includes(".")
    ? name.split(".").pop()
    : "";

  // Images
  if (
    ["png", "jpg", "jpeg", "gif", "bmp", "webp"].includes(extension) ||
    mime.startsWith("image/")
  ) {
    return {
      category: "image",
      extension: extension || mime.split("/")[1],
      mime,
    };
  }

  // PDF
  if (extension === "pdf") {
    return {
      category: "pdf",
      extension,
      mime,
    };
  }

  // Word
  if (extension === "docx") {
    return {
      category: "word",
      extension,
      mime,
    };
  }

  // Excel
  if (extension === "xlsx" || extension === "xls") {
    return {
      category: "excel",
      extension,
      mime,
    };
  }

  // Email
  if (extension === "eml") {
    return {
      category: "email",
      extension,
      mime,
    };
  }

  // Outlook
  if (extension === "msg") {
    return {
      category: "msg",
      extension,
      mime,
    };
  }

  // ZIP
  if (extension === "zip") {
    return {
      category: "zip",
      extension,
      mime,
    };
  }

  // Text
  if (
    ["txt", "log", "csv", "json", "xml", "html", "htm"].includes(extension)
  ) {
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
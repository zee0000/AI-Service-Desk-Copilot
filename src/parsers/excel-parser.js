// =========================================
// EXCEL PARSER
// =========================================

import ExcelJS from "exceljs";

export async function parseExcelFile(file) {
  console.log("=================================");
  console.log("EXCEL PARSER");
  console.log(file.name);
  console.log("=================================");

  try {
    const workbook = new ExcelJS.Workbook();

    const buffer = await file.arrayBuffer();

    await workbook.xlsx.load(buffer);

    let text = "";

    workbook.eachSheet((worksheet) => {
      text += `===== Sheet: ${worksheet.name} =====\n`;

      worksheet.eachRow((row) => {
        const values = row.values
          .slice(1)
          .map((v) => (v == null ? "" : String(v)));

        text += values.join(" | ") + "\n";
      });

      text += "\n";
    });

    return {
      success: true,

      type: "excel",

      content: text.trim(),

      metadata: {
        fileName: file.name,
        mime: file.type,
        size: file.size,
        sheets: workbook.worksheets.length,
      },

      parser: "exceljs",

      status: "completed",
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,

      type: "excel",

      content: "",

      error: error.message,

      metadata: {
        fileName: file.name,
        mime: file.type,
        size: file.size,
      },

      parser: "exceljs",

      status: "failed",
    };
  }
}
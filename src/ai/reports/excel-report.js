import ExcelJS from "exceljs";

const COLORS = {
  navy: "17324D",
  blue: "2563EB",
  lightBlue: "DBEAFE",
  green: "16A34A",
  lightGreen: "DCFCE7",
  amber: "D97706",
  lightAmber: "FEF3C7",
  red: "DC2626",
  lightRed: "FEE2E2",
  purple: "7C3AED",
  lightPurple: "EDE9FE",
  slate: "475569",
  lightSlate: "F1F5F9",
  border: "CBD5E1",
  white: "FFFFFF",
  black: "0F172A",
};

function text(value, fallback = "Not available") {
  if (value === null || value === undefined) return fallback;
  const result = String(value).trim();
  return result || fallback;
}

function array(value) {
  return Array.isArray(value) ? value : [];
}

function confidenceColor(value) {
  const confidence = text(value, "NOT_ESTABLISHED").toUpperCase();

  if (confidence === "HIGH") return COLORS.green;
  if (confidence === "MEDIUM") return COLORS.amber;
  if (confidence === "LOW") return COLORS.red;

  return COLORS.slate;
}

function priorityColor(value) {
  const priority = text(value, "").toLowerCase();

  if (priority.includes("1") || priority.includes("critical")) {
    return COLORS.red;
  }

  if (priority.includes("2") || priority.includes("high")) {
    return "EA580C";
  }

  if (priority.includes("3") || priority.includes("medium")) {
    return COLORS.amber;
  }

  return COLORS.green;
}

function applyTitle(cell, color = COLORS.navy) {
  cell.font = {
    name: "Aptos Display",
    size: 16,
    bold: true,
    color: COLORS.white,
  };

  cell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: color },
  };

  cell.alignment = {
    vertical: "middle",
    horizontal: "left",
  };
}

function applySectionHeader(row, color = COLORS.blue) {
  row.eachCell((cell) => {
    cell.font = {
      name: "Aptos",
      size: 11,
      bold: true,
      color: COLORS.white,
    };

    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: color },
    };

    cell.alignment = {
      vertical: "middle",
    };
  });
}

function applyHeader(row) {
  row.eachCell((cell) => {
    cell.font = {
      name: "Aptos",
      size: 10,
      bold: true,
      color: COLORS.white,
    };

    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: COLORS.navy },
    };

    cell.alignment = {
      vertical: "middle",
      wrapText: true,
    };

    cell.border = {
      bottom: {
        style: "thin",
        color: COLORS.white,
      },
    };
  });
}

function applyBody(cell) {
  cell.font = {
    name: "Aptos",
    size: 10,
    color: COLORS.black,
  };

  cell.alignment = {
    vertical: "top",
    wrapText: true,
  };

  cell.border = {
    top: {
      style: "thin",
      color: COLORS.border,
    },
    bottom: {
      style: "thin",
      color: COLORS.border,
    },
    left: {
      style: "thin",
      color: COLORS.border,
    },
    right: {
      style: "thin",
      color: COLORS.border,
    },
  };
}

function addReportTitle(
  worksheet,
  title,
  subtitle,
  metadata
) {
  worksheet.mergeCells("A1:H1");

  const titleCell = worksheet.getCell("A1");

  titleCell.value = title;

  applyTitle(titleCell);

  worksheet.getRow(1).height = 32;

  worksheet.mergeCells("A2:H2");

  const subtitleCell = worksheet.getCell("A2");

  subtitleCell.value = subtitle;

  subtitleCell.font = {
    name: "Aptos",
    size: 10,
    italic: true,
    color: COLORS.slate,
  };

  subtitleCell.alignment = {
    vertical: "middle",
  };

  worksheet.getRow(2).height = 22;

  worksheet.mergeCells("A4:B4");
  worksheet.mergeCells("C4:D4");
  worksheet.mergeCells("E4:F4");
  worksheet.mergeCells("G4:H4");

  const cards = [
    ["Incident", text(metadata?.incidentNumber)],
    ["Status", text(metadata?.status)],
    ["Priority", text(metadata?.priority)],
    ["Confidence", text(metadata?.confidence)],
  ];

  cards.forEach(([label, value], index) => {
    const startColumn = 1 + index * 2;

    const labelCell =
      worksheet.getCell(4, startColumn);

    const valueCell =
      worksheet.getCell(5, startColumn);

    worksheet.mergeCells(
      5,
      startColumn,
      5,
      startColumn + 1
    );

    labelCell.value = label;

    labelCell.font = {
      bold: true,
      size: 9,
      color: COLORS.slate,
    };

    labelCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: COLORS.lightSlate },
    };

    valueCell.value = value;

    valueCell.font = {
      bold: true,
      size: 12,
      color:
        label === "Priority"
          ? priorityColor(value)
          : label === "Confidence"
            ? confidenceColor(value)
            : COLORS.black,
    };

    valueCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: COLORS.white },
    };

    valueCell.alignment = {
      vertical: "middle",
      wrapText: true,
    };
  });

  worksheet.getRow(4).height = 20;
  worksheet.getRow(5).height = 30;
}

function addSection(
  worksheet,
  title,
  rows,
  color = COLORS.blue
) {
  const sectionRow =
    worksheet.addRow([title]);

  worksheet.mergeCells(
    sectionRow.number,
    1,
    sectionRow.number,
    8
  );

  applySectionHeader(sectionRow, color);

  sectionRow.height = 23;

  rows.forEach((row) => {
    const excelRow =
      worksheet.addRow(row);

    excelRow.eachCell((cell) => {
      applyBody(cell);
    });

    excelRow.height = Math.max(
      22,
      Math.min(
        90,
        18 *
          Math.max(
            1,
            Math.ceil(
              String(row[1] || "").length / 75
            )
          )
      )
    );
  });

  worksheet.addRow([]);
}

function addBulletSection(
  worksheet,
  title,
  items,
  color = COLORS.blue
) {
  const sectionRow =
    worksheet.addRow([title]);

  worksheet.mergeCells(
    sectionRow.number,
    1,
    sectionRow.number,
    8
  );

  applySectionHeader(sectionRow, color);

  array(items).forEach((item) => {
    const row =
      worksheet.addRow([
        "•",
        text(
          typeof item === "string"
            ? item
            : JSON.stringify(item)
        ),
      ]);

    worksheet.mergeCells(
      row.number,
      2,
      row.number,
      8
    );

    row.eachCell((cell) => {
      applyBody(cell);
    });

    row.height = 30;
  });

  if (!array(items).length) {
    const row =
      worksheet.addRow([
        "",
        "No information available in the supplied incident evidence.",
      ]);

    worksheet.mergeCells(
      row.number,
      2,
      row.number,
      8
    );

    row.eachCell((cell) => {
      applyBody(cell);
    });
  }

  worksheet.addRow([]);
}

function styleWorksheet(worksheet) {
  worksheet.views = [
    {
      state: "frozen",
      ySplit: 5,
    },
  ];

  worksheet.columns = [
    { width: 22 },
    { width: 34 },
    { width: 22 },
    { width: 30 },
    { width: 22 },
    { width: 30 },
    { width: 22 },
    { width: 30 },
  ];

  worksheet.pageSetup = {
    orientation: "landscape",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    paperSize: 9,
  };

  worksheet.pageMargins = {
    left: 0.3,
    right: 0.3,
    top: 0.5,
    bottom: 0.5,
    header: 0.2,
    footer: 0.2,
  };
}

function buildSummarySheet(
  workbook,
  report
) {
  const metadata =
    report?.metadata || {};

  const overview =
    report?.incidentOverview || {};

  const status =
    report?.statusAssessment || {};

  const investigation =
    report?.investigation || {};

  const rootCause =
    report?.rootCause || {};

  const resolution =
    report?.resolutionAnalysis || {};

  const worksheet =
    workbook.addWorksheet(
      "Executive Summary"
    );

  styleWorksheet(worksheet);

  addReportTitle(
    worksheet,
    "AI INCIDENT INVESTIGATION REPORT",
    "Evidence-based ServiceNow incident analysis",
    {
      incidentNumber:
        metadata.incidentNumber,

      status:
        status.status ||
        metadata.status,

      priority:
        metadata.priority,

      confidence:
        status.confidence,
    }
  );

  addSection(
    worksheet,
    "EXECUTIVE SUMMARY",
    [
      [
        "Assessment",
        text(
          report?.executiveSummary
        ),
      ],
    ],
    COLORS.blue
  );

  addSection(
    worksheet,
    "INCIDENT OVERVIEW",
    [
      [
        "Reported Problem",
        text(
          overview.reportedProblem
        ),
      ],
      [
        "Business Impact",
        text(
          overview.businessImpact
        ),
      ],
      [
        "Current Situation",
        text(
          overview.currentSituation
        ),
      ],
    ],
    COLORS.purple
  );

  addSection(
    worksheet,
    "STATUS ASSESSMENT",
    [
      [
        "Current Status",
        text(
          status.status ||
            metadata.status
        ),
      ],
      [
        "Reason",
        text(status.reason),
      ],
      [
        "Confidence",
        text(status.confidence),
      ],
    ],
    COLORS.green
  );

  addSection(
    worksheet,
    "ROOT CAUSE ASSESSMENT",
    [
      [
        "Overall Assessment",
        text(
          rootCause.overallAssessment
        ),
      ],
      [
        "Confidence",
        text(
          rootCause.confidence
        ),
      ],
    ],
    COLORS.amber
  );

  addSection(
    worksheet,
    "RESOLUTION ASSESSMENT",
    [
      [
        "Resolution Summary",
        text(resolution.summary),
      ],
      [
        "Verification",
        text(resolution.verification),
      ],
      [
        "Customer Confirmation",
        text(
          resolution.customerConfirmation
        ),
      ],
      [
        "Remaining Risk",
        text(
          resolution.remainingRisk
        ),
      ],
    ],
    COLORS.green
  );

  addBulletSection(
    worksheet,
    "KEY TECHNICAL FINDINGS",
    investigation.technicalFindings,
    COLORS.blue
  );

  worksheet.autoFilter = {
    from: "A1",
    to: "H1",
  };

  return worksheet;
}

function buildIncidentDetailsSheet(
  workbook,
  report
) {
  const metadata =
    report?.metadata || {};

  const worksheet =
    workbook.addWorksheet(
      "Incident Details"
    );

  styleWorksheet(worksheet);

  addReportTitle(
    worksheet,
    "INCIDENT DETAILS",
    "ServiceNow incident record information",
    {
      incidentNumber:
        metadata.incidentNumber,

      status:
        metadata.status,

      priority:
        metadata.priority,

      confidence:
        report?.statusAssessment?.confidence,
    }
  );

  addSection(
    worksheet,
    "INCIDENT RECORD",
    [
      [
        "Incident Number",
        text(metadata.incidentNumber),
      ],
      [
        "Short Description",
        text(metadata.shortDescription),
      ],
      [
        "Status",
        text(metadata.status),
      ],
      [
        "Priority",
        text(metadata.priority),
      ],
      [
        "Impact",
        text(metadata.impact),
      ],
      [
        "Urgency",
        text(metadata.urgency),
      ],
      [
        "Category",
        text(metadata.category),
      ],
      [
        "Subcategory",
        text(metadata.subcategory),
      ],
      [
        "Assignment Group",
        text(metadata.assignmentGroup),
      ],
      [
        "Assigned To",
        text(metadata.assignedTo),
      ],
      [
        "Caller",
        text(metadata.caller),
      ],
      [
        "Affected Service",
        text(metadata.affectedService),
      ],
      [
        "Configuration Item",
        text(metadata.configurationItem),
      ],
    ],
    COLORS.navy
  );

  return worksheet;
}

function buildInvestigationSheet(
  workbook,
  report
) {
  const investigation =
    report?.investigation || {};

  const worksheet =
    workbook.addWorksheet(
      "Investigation"
    );

  styleWorksheet(worksheet);

  addReportTitle(
    worksheet,
    "INVESTIGATION & TROUBLESHOOTING",
    "Chronological evidence-based investigation analysis",
    {
      incidentNumber:
        report?.metadata?.incidentNumber,

      status:
        report?.statusAssessment?.status,

      priority:
        report?.metadata?.priority,

      confidence:
        investigation?.confidence,
    }
  );

  addBulletSection(
    worksheet,
    "OBSERVED SYMPTOMS",
    investigation.symptoms,
    COLORS.red
  );

  addBulletSection(
    worksheet,
    "TROUBLESHOOTING PERFORMED",
    investigation.troubleshootingPerformed,
    COLORS.blue
  );

  addBulletSection(
    worksheet,
    "TECHNICAL FINDINGS",
    investigation.technicalFindings,
    COLORS.green
  );

  addBulletSection(
    worksheet,
    "IMPORTANT EVENTS",
    investigation.importantEvents,
    COLORS.purple
  );

  addSection(
    worksheet,
    "INVESTIGATION ANALYSIS",
    [
      [
        "Analysis",
        text(investigation.analysis),
      ],
    ],
    COLORS.navy
  );

  return worksheet;
}

function buildTimelineSheet(
  workbook,
  report
) {
  const worksheet =
    workbook.addWorksheet(
      "Timeline"
    );

  styleWorksheet(worksheet);

  addReportTitle(
    worksheet,
    "INCIDENT TIMELINE",
    "AI-correlated chronology from incident evidence",
    {
      incidentNumber:
        report?.metadata?.incidentNumber,

      status:
        report?.statusAssessment?.status,

      priority:
        report?.metadata?.priority,

      confidence:
        report?.statusAssessment?.confidence,
    }
  );

  const header =
    worksheet.addRow([
      "#",
      "Date / Time",
      "Event",
      "Source",
      "Confidence",
      "",
      "",
      "",
    ]);

  worksheet.mergeCells(
    header.number,
    5,
    header.number,
    8
  );

  applyHeader(header);

  array(report?.timeline).forEach(
    (item, index) => {
      const row =
        worksheet.addRow([
          index + 1,
          text(item?.date),
          text(item?.event),
          text(item?.source),
          text(item?.confidence),
        ]);

      worksheet.mergeCells(
        row.number,
        5,
        row.number,
        8
      );

      row.eachCell((cell) => {
        applyBody(cell);
      });

      row.getCell(5).font = {
        bold: true,
        color: confidenceColor(
          item?.confidence
        ),
      };

      row.height = 45;
    }
  );

  if (!array(report?.timeline).length) {
    const row =
      worksheet.addRow([
        "",
        "",
        "No meaningful timeline events were identified.",
        "",
        "",
      ]);

    worksheet.mergeCells(
      row.number,
      3,
      row.number,
      8
    );

    row.eachCell((cell) => {
      applyBody(cell);
    });
  }

  return worksheet;
}

function buildCommunicationSheet(
  workbook,
  report
) {
  const communication =
    report?.customerCommunication || {};

  const worksheet =
    workbook.addWorksheet(
      "Communication"
    );

  styleWorksheet(worksheet);

  addReportTitle(
    worksheet,
    "CUSTOMER COMMUNICATION",
    "Important communication findings from incident evidence",
    {
      incidentNumber:
        report?.metadata?.incidentNumber,

      status:
        report?.statusAssessment?.status,

      priority:
        report?.metadata?.priority,

      confidence:
        report?.statusAssessment?.confidence,
    }
  );

  addSection(
    worksheet,
    "COMMUNICATION SUMMARY",
    [
      [
        "Summary",
        text(
          communication.summary
        ),
      ],
      [
        "Customer Impact",
        text(
          communication.customerImpact
        ),
      ],
    ],
    COLORS.blue
  );

  addBulletSection(
    worksheet,
    "KEY COMMUNICATIONS",
    communication.keyCommunications,
    COLORS.purple
  );

  addBulletSection(
    worksheet,
    "OUTSTANDING REQUESTS",
    communication.outstandingRequests,
    COLORS.amber
  );

  return worksheet;
}

function buildAttachmentSheet(
  workbook,
  report
) {
  const worksheet =
    workbook.addWorksheet(
      "Attachments"
    );

  styleWorksheet(worksheet);

  addReportTitle(
    worksheet,
    "ATTACHMENT INTELLIGENCE",
    "AI analysis of incident-related attachment evidence",
    {
      incidentNumber:
        report?.metadata?.incidentNumber,

      status:
        report?.statusAssessment?.status,

      priority:
        report?.metadata?.priority,

      confidence:
        report?.statusAssessment?.confidence,
    }
  );

  const header =
    worksheet.addRow([
      "File Name",
      "Type",
      "Summary",
      "Important Findings",
      "Incident Relevance",
      "Confidence",
      "",
      "",
    ]);

  worksheet.mergeCells(
    header.number,
    6,
    header.number,
    8
  );

  applyHeader(header);

  array(
    report?.attachmentIntelligence
  ).forEach((item) => {
    const findings =
      array(item?.importantFindings)
        .map(
          (value) => `• ${text(value)}`
        )
        .join("\n");

    const row =
      worksheet.addRow([
        text(item?.fileName),
        text(item?.type),
        text(item?.summary),
        findings ||
          "No important findings identified.",
        text(item?.incidentRelevance),
        text(item?.confidence),
      ]);

    worksheet.mergeCells(
      row.number,
      6,
      row.number,
      8
    );

    row.eachCell((cell) => {
      applyBody(cell);
    });

    row.getCell(6).font = {
      bold: true,
      color: confidenceColor(
        item?.confidence
      ),
    };

    row.height = 70;
  });

  if (
    !array(
      report?.attachmentIntelligence
    ).length
  ) {
    const row =
      worksheet.addRow([
        "",
        "",
        "No attachment intelligence is available.",
      ]);

    worksheet.mergeCells(
      row.number,
      3,
      row.number,
      8
    );

    row.eachCell((cell) => {
      applyBody(cell);
    });
  }

  return worksheet;
}

function buildRootCauseSheet(
  workbook,
  report
) {
  const rootCause =
    report?.rootCause || {};

  const worksheet =
    workbook.addWorksheet(
      "Root Cause"
    );

  styleWorksheet(worksheet);

  addReportTitle(
    worksheet,
    "ROOT CAUSE ASSESSMENT",
    "Confirmed findings separated from AI assessment",
    {
      incidentNumber:
        report?.metadata?.incidentNumber,

      status:
        report?.statusAssessment?.status,

      priority:
        report?.metadata?.priority,

      confidence:
        rootCause?.confidence,
    }
  );

  addBulletSection(
    worksheet,
    "CONFIRMED FINDINGS",
    rootCause.confirmed,
    COLORS.green
  );

  addBulletSection(
    worksheet,
    "LIKELY CAUSES",
    rootCause.likely,
    COLORS.amber
  );

  addBulletSection(
    worksheet,
    "CONTRIBUTING FACTORS",
    rootCause.contributingFactors,
    COLORS.purple
  );

  addBulletSection(
    worksheet,
    "UNKNOWNS",
    rootCause.unknowns,
    COLORS.red
  );

  addSection(
    worksheet,
    "OVERALL ASSESSMENT",
    [
      [
        "Assessment",
        text(
          rootCause.overallAssessment
        ),
      ],
      [
        "Confidence",
        text(rootCause.confidence),
      ],
    ],
    COLORS.navy
  );

  return worksheet;
}

function buildResolutionSheet(
  workbook,
  report
) {
  const resolution =
    report?.resolutionAnalysis || {};

  const worksheet =
    workbook.addWorksheet(
      "Resolution"
    );

  styleWorksheet(worksheet);

  addReportTitle(
    worksheet,
    "RESOLUTION ANALYSIS",
    "Resolution actions, verification and remaining risk",
    {
      incidentNumber:
        report?.metadata?.incidentNumber,

      status:
        report?.statusAssessment?.status,

      priority:
        report?.metadata?.priority,

      confidence:
        resolution?.confidence,
    }
  );

  addSection(
    worksheet,
    "RESOLUTION SUMMARY",
    [
      [
        "Summary",
        text(resolution.summary),
      ],
      [
        "Verification",
        text(
          resolution.verification
        ),
      ],
      [
        "Customer Confirmation",
        text(
          resolution.customerConfirmation
        ),
      ],
      [
        "Remaining Risk",
        text(
          resolution.remainingRisk
        ),
      ],
      [
        "Confidence",
        text(resolution.confidence),
      ],
    ],
    COLORS.green
  );

  addBulletSection(
    worksheet,
    "ACTIONS ACTUALLY PERFORMED",
    resolution.actionsPerformed,
    COLORS.blue
  );

  return worksheet;
}

function buildActionsSheet(
  workbook,
  report
) {
  const worksheet =
    workbook.addWorksheet(
      "Outstanding Actions"
    );

  styleWorksheet(worksheet);

  addReportTitle(
    worksheet,
    "OUTSTANDING ACTIONS",
    "Actions still requiring attention based on supplied evidence",
    {
      incidentNumber:
        report?.metadata?.incidentNumber,

      status:
        report?.statusAssessment?.status,

      priority:
        report?.metadata?.priority,

      confidence:
        report?.statusAssessment?.confidence,
    }
  );

  const header =
    worksheet.addRow([
      "Action",
      "Reason",
      "Priority",
      "",
      "",
      "",
      "",
      "",
    ]);

  worksheet.mergeCells(
    header.number,
    3,
    header.number,
    8
  );

  applyHeader(header);

  const actions =
    array(report?.outstandingActions);

  actions.forEach((item) => {
    const row =
      worksheet.addRow([
        text(item?.action),
        text(item?.reason),
        text(item?.priority, "Normal"),
      ]);

    worksheet.mergeCells(
      row.number,
      3,
      row.number,
      8
    );

    row.eachCell((cell) => {
      applyBody(cell);
    });

    row.getCell(3).font = {
      bold: true,
      color: priorityColor(
        item?.priority
      ),
    };

    row.height = 45;
  });

  if (!actions.length) {
    const row =
      worksheet.addRow([
        "",
        "No outstanding actions were identified in the supplied evidence.",
      ]);

    worksheet.mergeCells(
      row.number,
      2,
      row.number,
      8
    );

    row.eachCell((cell) => {
      applyBody(cell);
    });
  }

  addSection(
    worksheet,
    "RECOMMENDATIONS",
    [],
    COLORS.purple
  );

  const recommendations =
    array(report?.recommendations);

  recommendations.forEach((item) => {
    const row =
      worksheet.addRow([
        text(item?.recommendation),
        text(item?.reason),
        text(item?.priority, "Normal"),
      ]);

    worksheet.mergeCells(
      row.number,
      3,
      row.number,
      8
    );

    row.eachCell((cell) => {
      applyBody(cell);
    });

    row.height = 45;
  });

  return worksheet;
}

function buildEvidenceSheet(
  workbook,
  report
) {
  const worksheet =
    workbook.addWorksheet(
      "Evidence Matrix"
    );

  styleWorksheet(worksheet);

  addReportTitle(
    worksheet,
    "EVIDENCE & CONFIDENCE",
    "Traceability of important incident findings",
    {
      incidentNumber:
        report?.metadata?.incidentNumber,

      status:
        report?.statusAssessment?.status,

      priority:
        report?.metadata?.priority,

      confidence:
        report?.statusAssessment?.confidence,
    }
  );

  const header =
    worksheet.addRow([
      "Finding",
      "Evidence Sources",
      "Supporting Evidence",
      "Confidence",
      "",
      "",
      "",
      "",
    ]);

  worksheet.mergeCells(
    header.number,
    4,
    header.number,
    8
  );

  applyHeader(header);

  array(report?.evidenceMatrix)
    .forEach((item) => {
      const sources =
        array(item?.evidenceSources)
          .map(text)
          .join(", ");

      const row =
        worksheet.addRow([
          text(item?.finding),
          sources ||
            "Not specified",
          text(item?.evidence),
          text(item?.confidence),
        ]);

      worksheet.mergeCells(
        row.number,
        4,
        row.number,
        8
      );

      row.eachCell((cell) => {
        applyBody(cell);
      });

      row.getCell(4).font = {
        bold: true,
        color: confidenceColor(
          item?.confidence
        ),
      };

      row.height = 65;
    });

  if (
    !array(report?.evidenceMatrix)
      .length
  ) {
    const row =
      worksheet.addRow([
        "",
        "",
        "No evidence matrix entries were returned.",
      ]);

    worksheet.mergeCells(
      row.number,
      3,
      row.number,
      8
    );

    row.eachCell((cell) => {
      applyBody(cell);
    });
  }

  return worksheet;
}

function buildAssessmentSheet(
  workbook,
  report
) {
  const worksheet =
    workbook.addWorksheet(
      "AI Assessment"
    );

  styleWorksheet(worksheet);

  const metadata =
    report?.metadata || {};

  const status =
    report?.statusAssessment || {};

  const rootCause =
    report?.rootCause || {};

  addReportTitle(
    worksheet,
    "AI PROFESSIONAL ASSESSMENT",
    "Evidence-based assessment with explicit confidence",
    {
      incidentNumber:
        metadata.incidentNumber,

      status:
        status.status ||
        metadata.status,

      priority:
        metadata.priority,

      confidence:
        status.confidence,
    }
  );

  addSection(
    worksheet,
    "CURRENT STATUS",
    [
      [
        "Status",
        text(
          status.status ||
            metadata.status
        ),
      ],
      [
        "Reason",
        text(status.reason),
      ],
      [
        "Confidence",
        text(status.confidence),
      ],
    ],
    COLORS.green
  );

  addSection(
    worksheet,
    "ROOT CAUSE ASSESSMENT",
    [
      [
        "Assessment",
        text(
          rootCause.overallAssessment
        ),
      ],
      [
        "Confidence",
        text(rootCause.confidence),
      ],
    ],
    COLORS.amber
  );

  addSection(
    worksheet,
    "REPORT CONCLUSION",
    [
      [
        "Professional Assessment",
        text(
          rootCause.overallAssessment ||
            status.reason
        ),
      ],
    ],
    COLORS.navy
  );

  return worksheet;
}

// =========================================
// PUBLIC EXPORT
// =========================================

export async function generateExcelReport(
  report = {}
) {
  const workbook =
    new ExcelJS.Workbook();

  workbook.creator =
    "AI Service Desk Copilot";

  workbook.lastModifiedBy =
    "AI Service Desk Copilot";

  workbook.created = new Date();
  workbook.modified = new Date();

  workbook.properties = {
    title:
      "AI Incident Investigation Report",
    subject:
      "Evidence-based ServiceNow incident investigation",
    company:
      "AI Service Desk Copilot",
  };

  buildSummarySheet(
    workbook,
    report
  );

  buildIncidentDetailsSheet(
    workbook,
    report
  );

  buildInvestigationSheet(
    workbook,
    report
  );

  buildTimelineSheet(
    workbook,
    report
  );

  buildCommunicationSheet(
    workbook,
    report
  );

  buildAttachmentSheet(
    workbook,
    report
  );

  buildRootCauseSheet(
    workbook,
    report
  );

  buildResolutionSheet(
    workbook,
    report
  );

  buildActionsSheet(
    workbook,
    report
  );

  buildEvidenceSheet(
    workbook,
    report
  );

  buildAssessmentSheet(
    workbook,
    report
  );

  const buffer =
    await workbook.xlsx.writeBuffer();

  return buffer;
}

export async function downloadExcelReport(
  report = {},
  filename
) {
  const buffer =
    await generateExcelReport(report);

  const blob =
    new Blob(
      [buffer],
      {
        type:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }
    );

  const url =
    URL.createObjectURL(blob);

  const link =
    document.createElement("a");

  link.href = url;

  link.download =
    filename ||
    `AI-Incident-Report-${text(
      report?.metadata?.incidentNumber,
      "Incident"
    )}.xlsx`;

  document.body.appendChild(link);

  link.click();

  link.remove();

  URL.revokeObjectURL(url);

  return true;
}

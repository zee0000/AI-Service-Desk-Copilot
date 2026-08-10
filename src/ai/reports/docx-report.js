// =========================================
// AI INCIDENT REPORT - DOCX EXPORTER
// =========================================
//
// Generates a professionally structured Word
// document from the normalized AI incident report.
//
// Uses the `docx` npm package.
// =========================================

import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  ShadingType,
  WidthType,
  Table,
  TableRow,
  TableCell,
  VerticalAlign,
} from "docx";

// =========================================
// COLORS
// =========================================

const COLORS = {
  NAVY: "17365D",
  BLUE: "2563EB",
  LIGHT_BLUE: "EFF6FF",
  DARK: "172033",
  TEXT: "334155",
  MUTED: "64748B",
  BORDER: "D9E2EC",
  WHITE: "FFFFFF",

  GREEN: "16A34A",
  GREEN_BG: "DCFCE7",

  AMBER: "D97706",
  AMBER_BG: "FEF3C7",

  RED: "DC2626",
  RED_BG: "FEE2E2",

  GRAY_BG: "F8FAFC",
  GRAY: "E2E8F0",

  PURPLE: "7C3AED",
  PURPLE_BG: "F3E8FF",
};

// =========================================
// SAFE HELPERS
// =========================================

function safeString(value, fallback = "Not available") {
  if (value === null || value === undefined) {
    return fallback;
  }

  const text = String(value).trim();

  return text || fallback;
}

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeConfidence(value) {
  const confidence = safeString(
    value,
    "NOT_ESTABLISHED"
  ).toUpperCase();

  if (
    confidence === "HIGH" ||
    confidence === "MEDIUM" ||
    confidence === "LOW" ||
    confidence === "NOT_ESTABLISHED"
  ) {
    return confidence;
  }

  return "NOT_ESTABLISHED";
}

function confidenceColor(value) {
  switch (normalizeConfidence(value)) {
    case "HIGH":
      return {
        text: COLORS.GREEN,
        background: COLORS.GREEN_BG,
      };

    case "MEDIUM":
      return {
        text: COLORS.AMBER,
        background: COLORS.AMBER_BG,
      };

    case "LOW":
      return {
        text: COLORS.RED,
        background: COLORS.RED_BG,
      };

    default:
      return {
        text: COLORS.MUTED,
        background: COLORS.GRAY_BG,
      };
  }
}

function statusColor(value) {
  const status =
    safeString(value, "Unknown").toLowerCase();

  if (
    status.includes("resolved") ||
    status.includes("closed")
  ) {
    return {
      text: COLORS.GREEN,
      background: COLORS.GREEN_BG,
    };
  }

  if (
    status.includes("progress") ||
    status.includes("investigat")
  ) {
    return {
      text: COLORS.AMBER,
      background: COLORS.AMBER_BG,
    };
  }

  if (
    status.includes("unresolved") ||
    status.includes("open")
  ) {
    return {
      text: COLORS.RED,
      background: COLORS.RED_BG,
    };
  }

  return {
    text: COLORS.MUTED,
    background: COLORS.GRAY_BG,
  };
}

// =========================================
// COMMON STYLES
// =========================================

const CELL_MARGIN = {
  top: 100,
  bottom: 100,
  left: 120,
  right: 120,
};

// =========================================
// TITLE
// =========================================

function titleParagraph(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: {
      before: 0,
      after: 120,
    },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 34,
        color: COLORS.WHITE,
        font: "Aptos Display",
      }),
    ],
  });
}

// =========================================
// SUBTITLE
// =========================================

function subtitleParagraph(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: {
      after: 100,
    },
    children: [
      new TextRun({
        text,
        size: 18,
        color: "DCEBFA",
        font: "Aptos",
      }),
    ],
  });
}

// =========================================
// SECTION HEADING
// =========================================

function sectionHeading(
  icon,
  title,
  subtitle = ""
) {
  const children = [
    new TextRun({
      text: `${icon}  ${title}`,
      bold: true,
      size: 24,
      color: COLORS.NAVY,
      font: "Aptos Display",
    }),
  ];

  if (subtitle) {
    children.push(
      new TextRun({
        text: `\n${subtitle}`,
        size: 15,
        color: COLORS.MUTED,
        font: "Aptos",
      })
    );
  }

  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: {
      before: 260,
      after: 140,
    },
    border: {
      bottom: {
        color: COLORS.BORDER,
        style: BorderStyle.SINGLE,
        size: 6,
      },
    },
    children,
  });
}

// =========================================
// BODY PARAGRAPH
// =========================================

function bodyParagraph(
  value,
  fallback = "Not available in the supplied incident evidence."
) {
  const text = safeString(value, fallback);

  return new Paragraph({
    spacing: {
      after: 100,
      line: 300,
    },
    children: [
      new TextRun({
        text,
        size: 20,
        color: COLORS.TEXT,
        font: "Aptos",
      }),
    ],
  });
}

// =========================================
// BULLET
// =========================================

function bulletParagraph(value) {
  return new Paragraph({
    bullet: {
      level: 0,
    },
    spacing: {
      after: 70,
    },
    children: [
      new TextRun({
        text: safeString(value),
        size: 19,
        color: COLORS.TEXT,
        font: "Aptos",
      }),
    ],
  });
}

// =========================================
// LIST
// =========================================

function listParagraphs(
  values,
  fallback =
    "No information available in the supplied incident evidence."
) {
  const items = safeArray(values).filter(
    (item) =>
      item !== null &&
      item !== undefined &&
      String(item).trim() !== ""
  );

  if (!items.length) {
    return [bodyParagraph(fallback)];
  }

  return items.map((item) =>
    bulletParagraph(
      typeof item === "string"
        ? item
        : JSON.stringify(item)
    )
  );
}

// =========================================
// LABEL / VALUE
// =========================================

function labelValueParagraph(
  label,
  value
) {
  return new Paragraph({
    spacing: {
      after: 70,
    },
    children: [
      new TextRun({
        text: `${label}: `,
        bold: true,
        size: 19,
        color: COLORS.NAVY,
        font: "Aptos",
      }),
      new TextRun({
        text: safeString(value),
        size: 19,
        color: COLORS.TEXT,
        font: "Aptos",
      }),
    ],
  });
}

// =========================================
// COLORED BADGE
// =========================================

function badgeCell(
  label,
  value,
  colors
) {
  return new TableCell({
    width: {
      size: 25,
      type: WidthType.PERCENTAGE,
    },
    margins: CELL_MARGIN,
    shading: {
      type: ShadingType.CLEAR,
      fill: colors.background,
    },
    verticalAlign: VerticalAlign.CENTER,
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: {
          after: 40,
        },
        children: [
          new TextRun({
            text: label.toUpperCase(),
            bold: true,
            size: 14,
            color: COLORS.MUTED,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: safeString(value, "Unknown"),
            bold: true,
            size: 20,
            color: colors.text,
          }),
        ],
      }),
    ],
  });
}

// =========================================
// STATUS TABLE
// =========================================

function buildStatusTable(
  metadata,
  statusAssessment
) {
  const status =
    statusAssessment?.status ||
    metadata?.status ||
    "Unknown";

  const statusColors =
    statusColor(status);

  const confidence =
    normalizeConfidence(
      statusAssessment?.confidence
    );

  const confidenceColors =
    confidenceColor(confidence);

  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    columnWidths: [25, 25, 25, 25],
    rows: [
      new TableRow({
        children: [
          badgeCell(
            "Status",
            status,
            statusColors
          ),
          badgeCell(
            "Priority",
            metadata?.priority,
            {
              text: COLORS.BLUE,
              background: COLORS.LIGHT_BLUE,
            }
          ),
          badgeCell(
            "Impact",
            metadata?.impact,
            {
              text: COLORS.PURPLE,
              background: COLORS.PURPLE_BG,
            }
          ),
          badgeCell(
            "Confidence",
            confidence.replace("_", " "),
            confidenceColors
          ),
        ],
      }),
    ],
  });
}

// =========================================
// INCIDENT DETAILS TABLE
// =========================================

function buildDetailsTable(metadata) {
  const rows = [
    ["Incident Number", metadata?.incidentNumber],
    ["Short Description", metadata?.shortDescription],
    ["Status", metadata?.status],
    ["Priority", metadata?.priority],
    ["Impact", metadata?.impact],
    ["Urgency", metadata?.urgency],
    ["Category", metadata?.category],
    ["Subcategory", metadata?.subcategory],
    ["Assignment Group", metadata?.assignmentGroup],
    ["Assigned To", metadata?.assignedTo],
    ["Caller", metadata?.caller],
    ["Affected Service", metadata?.affectedService],
    ["Configuration Item", metadata?.configurationItem],
  ];

  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    rows: rows.map(
      ([label, value]) =>
        new TableRow({
          children: [
            new TableCell({
              width: {
                size: 30,
                type: WidthType.PERCENTAGE,
              },
              margins: CELL_MARGIN,
              shading: {
                type: ShadingType.CLEAR,
                fill: COLORS.GRAY_BG,
              },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: label,
                      bold: true,
                      size: 17,
                      color: COLORS.NAVY,
                    }),
                  ],
                }),
              ],
            }),

            new TableCell({
              width: {
                size: 70,
                type: WidthType.PERCENTAGE,
              },
              margins: CELL_MARGIN,
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: safeString(
                        value,
                        "Not available"
                      ),
                      size: 17,
                      color: COLORS.TEXT,
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
    ),
  });
}

// =========================================
// INFORMATION BLOCK
// =========================================

function informationBlock(
  title,
  content,
  options = {}
) {
  const color =
    options.color || COLORS.BLUE;

  const background =
    options.background || COLORS.LIGHT_BLUE;

  const paragraphs = [
    new Paragraph({
      spacing: {
        after: 70,
      },
      children: [
        new TextRun({
          text: title,
          bold: true,
          size: 18,
          color,
        }),
      ],
    }),
  ];

  if (Array.isArray(content)) {
    paragraphs.push(
      ...listParagraphs(content)
    );
  } else {
    paragraphs.push(
      bodyParagraph(content)
    );
  }

  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            margins: CELL_MARGIN,
            shading: {
              type: ShadingType.CLEAR,
              fill: background,
            },
            children: paragraphs,
          }),
        ],
      }),
    ],
  });
}

// =========================================
// TIMELINE
// =========================================

function buildTimelineTable(timeline) {
  const events = safeArray(timeline);

  if (!events.length) {
    return informationBlock(
      "Timeline",
      "No meaningful timeline events were identified in the supplied incident evidence."
    );
  }

  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    rows: events.map(
      (item, index) =>
        new TableRow({
          children: [
            new TableCell({
              width: {
                size: 8,
                type: WidthType.PERCENTAGE,
              },
              margins: CELL_MARGIN,
              shading: {
                type: ShadingType.CLEAR,
                fill: COLORS.BLUE,
              },
              verticalAlign:
                VerticalAlign.CENTER,
              children: [
                new Paragraph({
                  alignment:
                    AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: String(index + 1),
                      bold: true,
                      size: 18,
                      color: COLORS.WHITE,
                    }),
                  ],
                }),
              ],
            }),

            new TableCell({
              width: {
                size: 92,
                type: WidthType.PERCENTAGE,
              },
              margins: CELL_MARGIN,
              shading: {
                type: ShadingType.CLEAR,
                fill: COLORS.GRAY_BG,
              },
              children: [
                labelValueParagraph(
                  "Date",
                  item?.date
                ),
                bodyParagraph(
                  item?.event,
                  "Event not available."
                ),
                labelValueParagraph(
                  "Source",
                  item?.source
                ),
                new Paragraph({
                  children: [
                    new TextRun({
                      text: `Confidence: ${normalizeConfidence(
                        item?.confidence
                      ).replace("_", " ")}`,
                      bold: true,
                      size: 15,
                      color:
                        confidenceColor(
                          item?.confidence
                        ).text,
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
    ),
  });
}

// =========================================
// ATTACHMENTS
// =========================================

function buildAttachmentSections(
  attachments
) {
  const items = safeArray(
    attachments
  );

  if (!items.length) {
    return [
      informationBlock(
        "Attachment Intelligence",
        "No attachment intelligence is available for this incident."
      ),
    ];
  }

  const result = [];

  for (const item of items) {
    const colors =
      confidenceColor(
        item?.confidence
      );

    result.push(
      new Table({
        width: {
          size: 100,
          type: WidthType.PERCENTAGE,
        },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                margins: CELL_MARGIN,
                shading: {
                  type: ShadingType.CLEAR,
                  fill: COLORS.GRAY_BG,
                },
                children: [
                  labelValueParagraph(
                    "Attachment",
                    item?.fileName
                  ),
                  labelValueParagraph(
                    "Type",
                    item?.type
                  ),
                  bodyParagraph(
                    item?.summary,
                    "No attachment summary available."
                  ),
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: `Confidence: ${normalizeConfidence(
                          item?.confidence
                        ).replace("_", " ")}`,
                        bold: true,
                        size: 16,
                        color: colors.text,
                      }),
                    ],
                  }),
                  new Paragraph({
                    spacing: {
                      before: 80,
                      after: 50,
                    },
                    children: [
                      new TextRun({
                        text: "Important Findings",
                        bold: true,
                        size: 17,
                        color: COLORS.NAVY,
                      }),
                    ],
                  }),
                  ...listParagraphs(
                    item?.importantFindings
                  ),
                  new Paragraph({
                    spacing: {
                      before: 80,
                      after: 50,
                    },
                    children: [
                      new TextRun({
                        text: "Incident Relevance",
                        bold: true,
                        size: 17,
                        color: COLORS.NAVY,
                      }),
                    ],
                  }),
                  bodyParagraph(
                    item?.incidentRelevance,
                    "Not established."
                  ),
                ],
              }),
            ],
          }),
        ],
      })
    );
  }

  return result;
}

// =========================================
// ROOT CAUSE
// =========================================

function buildRootCauseSections(
  rootCause
) {
  return [
    informationBlock(
      "Confirmed Findings",
      rootCause?.confirmed,
      {
        color: COLORS.GREEN,
        background: COLORS.GREEN_BG,
      }
    ),

    informationBlock(
      "Likely Causes",
      rootCause?.likely,
      {
        color: COLORS.AMBER,
        background: COLORS.AMBER_BG,
      }
    ),

    informationBlock(
      "Contributing Factors",
      rootCause?.contributingFactors,
      {
        color: COLORS.BLUE,
        background: COLORS.LIGHT_BLUE,
      }
    ),

    informationBlock(
      "Unknowns",
      rootCause?.unknowns,
      {
        color: COLORS.RED,
        background: COLORS.RED_BG,
      }
    ),

    informationBlock(
      "Overall Root Cause Assessment",
      rootCause?.overallAssessment,
      {
        color: COLORS.PURPLE,
        background: COLORS.PURPLE_BG,
      }
    ),

    new Paragraph({
      spacing: {
        before: 80,
        after: 80,
      },
      children: [
        new TextRun({
          text: `Confidence: ${normalizeConfidence(
            rootCause?.confidence
          ).replace("_", " ")}`,
          bold: true,
          size: 17,
          color:
            confidenceColor(
              rootCause?.confidence
            ).text,
        }),
      ],
    }),
  ];
}

// =========================================
// RESOLUTION
// =========================================

function buildResolutionSections(
  resolution
) {
  return [
    informationBlock(
      "Resolution Summary",
      resolution?.summary
    ),

    informationBlock(
      "Actions Actually Performed",
      resolution?.actionsPerformed
    ),

    informationBlock(
      "Verification",
      resolution?.verification
    ),

    informationBlock(
      "Customer Confirmation",
      resolution?.customerConfirmation
    ),

    informationBlock(
      "Remaining Risk",
      resolution?.remainingRisk,
      {
        color: COLORS.RED,
        background: COLORS.RED_BG,
      }
    ),

    new Paragraph({
      spacing: {
        before: 80,
        after: 80,
      },
      children: [
        new TextRun({
          text: `Resolution Confidence: ${normalizeConfidence(
            resolution?.confidence
          ).replace("_", " ")}`,
          bold: true,
          size: 17,
          color:
            confidenceColor(
              resolution?.confidence
            ).text,
        }),
      ],
    }),
  ];
}

// =========================================
// OUTSTANDING ACTIONS
// =========================================

function buildOutstandingActions(
  actions
) {
  const items = safeArray(actions);

  if (!items.length) {
    return informationBlock(
      "Outstanding Actions",
      "No outstanding actions were identified in the supplied evidence.",
      {
        color: COLORS.GREEN,
        background: COLORS.GREEN_BG,
      }
    );
  }

  const rows = items.map(
    (item) =>
      new TableRow({
        children: [
          new TableCell({
            width: {
              size: 55,
              type: WidthType.PERCENTAGE,
            },
            margins: CELL_MARGIN,
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: safeString(
                      item?.action,
                      "Action not specified"
                    ),
                    bold: true,
                    size: 18,
                    color: COLORS.TEXT,
                  }),
                ],
              }),
              new Paragraph({
                spacing: {
                  before: 50,
                },
                children: [
                  new TextRun({
                    text: safeString(
                      item?.reason,
                      "Reason not specified"
                    ),
                    size: 16,
                    color: COLORS.MUTED,
                  }),
                ],
              }),
            ],
          }),

          new TableCell({
            width: {
              size: 45,
              type: WidthType.PERCENTAGE,
            },
            margins: CELL_MARGIN,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: safeString(
                      item?.priority,
                      "Normal"
                    ),
                    bold: true,
                    size: 16,
                    color: COLORS.AMBER,
                  }),
                ],
              }),
            ],
          }),
        ],
      })
  );

  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    rows,
  });
}

// =========================================
// EVIDENCE MATRIX
// =========================================

function buildEvidenceMatrix(
  evidence
) {
  const items = safeArray(evidence);

  if (!items.length) {
    return informationBlock(
      "Evidence Matrix",
      "No evidence matrix entries were returned."
    );
  }

  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    rows: [
      new TableRow({
        children: [
          "Finding",
          "Evidence Sources",
          "Supporting Evidence",
          "Confidence",
        ].map(
          (header) =>
            new TableCell({
              margins: CELL_MARGIN,
              shading: {
                type: ShadingType.CLEAR,
                fill: COLORS.NAVY,
              },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: header,
                      bold: true,
                      size: 16,
                      color: COLORS.WHITE,
                    }),
                  ],
                }),
              ],
            })
        ),
      }),

      ...items.map(
        (item) =>
          new TableRow({
            children: [
              new TableCell({
                margins: CELL_MARGIN,
                children: [
                  bodyParagraph(
                    item?.finding,
                    "Finding not specified."
                  ),
                ],
              }),

              new TableCell({
                margins: CELL_MARGIN,
                children: listParagraphs(
                  item?.evidenceSources
                ),
              }),

              new TableCell({
                margins: CELL_MARGIN,
                children: [
                  bodyParagraph(
                    item?.evidence,
                    "Supporting evidence not specified."
                  ),
                ],
              }),

              new TableCell({
                margins: CELL_MARGIN,
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: normalizeConfidence(
                          item?.confidence
                        ).replace(
                          "_",
                          " "
                        ),
                        bold: true,
                        size: 15,
                        color:
                          confidenceColor(
                            item?.confidence
                          ).text,
                      }),
                    ],
                  }),
                ],
              }),
            ],
          })
      ),
    ],
  });
}

// =========================================
// EXECUTIVE SUMMARY CARD
// =========================================

function buildExecutiveSummary(
  summary
) {
  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            margins: {
              top: 180,
              bottom: 180,
              left: 180,
              right: 180,
            },
            shading: {
              type: ShadingType.CLEAR,
              fill: COLORS.LIGHT_BLUE,
            },
            children: [
              new Paragraph({
                spacing: {
                  after: 80,
                },
                children: [
                  new TextRun({
                    text: "EXECUTIVE ASSESSMENT",
                    bold: true,
                    size: 16,
                    color: COLORS.BLUE,
                  }),
                ],
              }),
              bodyParagraph(
                summary,
                "No executive summary was returned."
              ),
            ],
          }),
        ],
      }),
    ],
  });
}

// =========================================
// HEADER / FOOTER
// =========================================

function buildHeaderFooter() {
  return {
    default: {
      options: {
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({
                text: "AI Service Desk Copilot",
                size: 14,
                color: COLORS.MUTED,
              }),
            ],
          }),
        ],
      },
    },
  };
}

// =========================================
// GENERATE DOCX
// =========================================

export async function generateIncidentReportDOCX(
  report = {}
) {
  const metadata =
    report?.metadata || {};

  const overview =
    report?.incidentOverview || {};

  const statusAssessment =
    report?.statusAssessment || {};

  const investigation =
    report?.investigation || {};

  const communication =
    report?.customerCommunication || {};

  const rootCause =
    report?.rootCause || {};

  const resolution =
    report?.resolutionAnalysis || {};

  const incidentNumber =
    safeString(
      metadata?.incidentNumber,
      "Incident"
    );

  const shortDescription =
    safeString(
      metadata?.shortDescription,
      "Incident Investigation Report"
    );

  // =====================================
  // DOCUMENT
  // =====================================

  const children = [];

  // =====================================
  // COVER / TITLE
  // =====================================

  children.push(
    new Table({
      width: {
        size: 100,
        type: WidthType.PERCENTAGE,
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              margins: {
                top: 300,
                bottom: 300,
                left: 300,
                right: 300,
              },
              shading: {
                type: ShadingType.CLEAR,
                fill: COLORS.NAVY,
              },
              children: [
                titleParagraph(
                  "Incident Investigation Report"
                ),

                subtitleParagraph(
                  "AI Service Desk Copilot"
                ),

                new Paragraph({
                  alignment:
                    AlignmentType.CENTER,
                  spacing: {
                    before: 100,
                  },
                  children: [
                    new TextRun({
                      text: incidentNumber,
                      bold: true,
                      size: 22,
                      color: COLORS.WHITE,
                    }),
                  ],
                }),

                new Paragraph({
                  alignment:
                    AlignmentType.CENTER,
                  spacing: {
                    before: 80,
                  },
                  children: [
                    new TextRun({
                      text: shortDescription,
                      size: 17,
                      color: "DCEBFA",
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  children.push(
    new Paragraph({
      spacing: {
        after: 40,
      },
      children: [],
    })
  );

  // =====================================
  // EXECUTIVE SUMMARY
  // =====================================

  children.push(
    sectionHeading(
      "🎯",
      "Executive Summary",
      "AI synthesis of the complete incident evidence"
    )
  );

  children.push(
    buildExecutiveSummary(
      report?.executiveSummary
    )
  );

  // =====================================
  // STATUS
  // =====================================

  children.push(
    sectionHeading(
      "📊",
      "Incident Status",
      "Current operational assessment"
    )
  );

  children.push(
    buildStatusTable(
      metadata,
      statusAssessment
    )
  );

  // =====================================
  // INCIDENT OVERVIEW
  // =====================================

  children.push(
    sectionHeading(
      "📋",
      "Incident Overview",
      "Core incident information and business context"
    )
  );

  children.push(
    buildDetailsTable(metadata)
  );

  children.push(
    new Paragraph({
      spacing: {
        before: 130,
        after: 60,
      },
      children: [
        new TextRun({
          text: "Reported Problem",
          bold: true,
          size: 20,
          color: COLORS.NAVY,
        }),
      ],
    })
  );

  children.push(
    bodyParagraph(
      overview?.reportedProblem
    )
  );

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: "Business Impact",
          bold: true,
          size: 20,
          color: COLORS.NAVY,
        }),
      ],
    })
  );

  children.push(
    bodyParagraph(
      overview?.businessImpact
    )
  );

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: "Affected Users",
          bold: true,
          size: 20,
          color: COLORS.NAVY,
        }),
      ],
    })
  );

  children.push(
    ...listParagraphs(
      overview?.affectedUsers
    )
  );

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: "Affected Services",
          bold: true,
          size: 20,
          color: COLORS.NAVY,
        }),
      ],
    })
  );

  children.push(
    ...listParagraphs(
      overview?.affectedServices
    )
  );

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: "Current Situation",
          bold: true,
          size: 20,
          color: COLORS.NAVY,
        }),
      ],
    })
  );

  children.push(
    bodyParagraph(
      overview?.currentSituation
    )
  );

  // =====================================
  // INVESTIGATION
  // =====================================

  children.push(
    sectionHeading(
      "🔎",
      "Investigation & Troubleshooting",
      "Chronological investigation findings and actions"
    )
  );

  children.push(
    informationBlock(
      "Observed Symptoms",
      investigation?.symptoms
    )
  );

  children.push(
    informationBlock(
      "Troubleshooting Performed",
      investigation?.troubleshootingPerformed
    )
  );

  children.push(
    informationBlock(
      "Technical Findings",
      investigation?.technicalFindings
    )
  );

  children.push(
    informationBlock(
      "Important Events",
      investigation?.importantEvents
    )
  );

  children.push(
    informationBlock(
      "Investigation Analysis",
      investigation?.analysis,
      {
        color: COLORS.PURPLE,
        background: COLORS.PURPLE_BG,
      }
    )
  );

  // =====================================
  // TIMELINE
  // =====================================

  children.push(
    sectionHeading(
      "🕒",
      "Incident Timeline",
      "Chronological sequence of important evidence"
    )
  );

  children.push(
    buildTimelineTable(
      report?.timeline
    )
  );

  // =====================================
  // COMMUNICATION
  // =====================================

  children.push(
    sectionHeading(
      "💬",
      "Customer Communication",
      "Important communications and customer impact"
    )
  );

  children.push(
    informationBlock(
      "Communication Summary",
      communication?.summary
    )
  );

  children.push(
    informationBlock(
      "Key Communications",
      communication?.keyCommunications
    )
  );

  children.push(
    informationBlock(
      "Customer Impact",
      communication?.customerImpact
    )
  );

  children.push(
    informationBlock(
      "Outstanding Requests",
      communication?.outstandingRequests
    )
  );

  // =====================================
  // ATTACHMENTS
  // =====================================

  children.push(
    sectionHeading(
      "📎",
      "Attachment Intelligence",
      "Evidence extracted from incident attachments"
    )
  );

  children.push(
    ...buildAttachmentSections(
      report?.attachmentIntelligence
    )
  );

  // =====================================
  // ROOT CAUSE
  // =====================================

  children.push(
    sectionHeading(
      "🧠",
      "Root Cause Assessment",
      "Confirmed findings separated from AI assessment"
    )
  );

  children.push(
    ...buildRootCauseSections(
      rootCause
    )
  );

  // =====================================
  // RESOLUTION
  // =====================================

  children.push(
    sectionHeading(
      "✅",
      "Resolution Analysis",
      "Actions, validation and remaining risk"
    )
  );

  children.push(
    ...buildResolutionSections(
      resolution
    )
  );

  // =====================================
  // OUTSTANDING ACTIONS
  // =====================================

  children.push(
    sectionHeading(
      "⚠️",
      "Outstanding Actions",
      "Items that may still require attention"
    )
  );

  children.push(
    buildOutstandingActions(
      report?.outstandingActions
    )
  );

  // =====================================
  // EVIDENCE
  // =====================================

  children.push(
    sectionHeading(
      "🛡️",
      "Evidence & Confidence",
      "Traceability of important findings"
    )
  );

  children.push(
    buildEvidenceMatrix(
      report?.evidenceMatrix
    )
  );

  // =====================================
  // AI ASSESSMENT
  // =====================================

  children.push(
    sectionHeading(
      "🤖",
      "AI Assessment",
      "Evidence-based professional assessment"
    )
  );

  children.push(
    informationBlock(
      "Professional Assessment",
      rootCause?.overallAssessment ||
        statusAssessment?.reason,
      {
        color: COLORS.PURPLE,
        background: COLORS.PURPLE_BG,
      }
    )
  );

  children.push(
    new Paragraph({
      spacing: {
        before: 100,
        after: 80,
      },
      children: [
        new TextRun({
          text: `Assessment Confidence: ${normalizeConfidence(
            statusAssessment?.confidence
          ).replace("_", " ")}`,
          bold: true,
          size: 17,
          color:
            confidenceColor(
              statusAssessment?.confidence
            ).text,
        }),
      ],
    })
  );

  // =====================================
  // DISCLAIMER
  // =====================================

  children.push(
    new Paragraph({
      spacing: {
        before: 300,
        after: 80,
      },
      border: {
        top: {
          color: COLORS.BORDER,
          style: BorderStyle.SINGLE,
          size: 6,
        },
      },
      children: [
        new TextRun({
          text:
            "Evidence Notice: This report is generated from the incident data and evidence supplied to the AI. Unsupported conclusions are not treated as confirmed facts.",
          italics: true,
          size: 15,
          color: COLORS.MUTED,
        }),
      ],
    })
  );

  // =====================================
  // BUILD DOCUMENT
  // =====================================

  const document =
    new Document({
      creator:
        "AI Service Desk Copilot",

      title:
        `Incident Investigation Report - ${incidentNumber}`,

      subject:
        shortDescription,

      description:
        "Evidence-based AI incident investigation report.",

      keywords:
        "ServiceNow, Incident, Investigation, AI, Service Desk",

      styles: {
        default: {
          document: {
            run: {
              font: "Aptos",
              size: 19,
              color: COLORS.TEXT,
            },
            paragraph: {
              spacing: {
                after: 100,
                line: 300,
              },
            },
          },
        },

        paragraphStyles: [
          {
            id: "Normal",
            name: "Normal",
            run: {
              font: "Aptos",
              size: 19,
              color: COLORS.TEXT,
            },
          },
        ],
      },

      sections: [
        {
          properties: {
            page: {
              margin: {
                top: 720,
                bottom: 720,
                left: 720,
                right: 720,
              },
            },
          },

          headers: buildHeaderFooter(),

          children,
        },
      ],
    });

  const blob =
    await Packer.toBlob(
      document
    );

  // =====================================
  // DOWNLOAD
  // =====================================

  const url =
    URL.createObjectURL(blob);

  const anchor =
    document.createElement("a");

  anchor.href = url;

  anchor.download =
    `Incident_Report_${incidentNumber.replace(
      /[^a-z0-9_-]/gi,
      "_"
    )}.docx`;

  document.body.appendChild(anchor);

  anchor.click();

  anchor.remove();

  setTimeout(
    () => URL.revokeObjectURL(url),
    1000
  );

  return blob;
}

export default {
  generateIncidentReportDOCX,
};

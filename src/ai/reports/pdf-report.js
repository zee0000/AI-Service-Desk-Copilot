// =========================================
// AI INCIDENT REPORT — PDF EXPORTER
// =========================================

import { jsPDF } from "jspdf";

// =========================================
// COLORS
// =========================================

const COLORS = {
  navy: [15, 23, 42],
  blue: [37, 99, 235],
  blueLight: [239, 246, 255],

  green: [22, 163, 74],
  greenLight: [220, 252, 231],

  amber: [217, 119, 6],
  amberLight: [254, 243, 199],

  red: [220, 38, 38],
  redLight: [254, 226, 226],

  purple: [124, 58, 237],
  purpleLight: [245, 243, 255],

  slate: [71, 85, 105],
  slateLight: [248, 250, 252],

  gray: [100, 116, 139],
  border: [226, 232, 240],

  white: [255, 255, 255],
  black: [15, 23, 42],
};

// =========================================
// SAFE HELPERS
// =========================================

function text(value, fallback = "Not available") {
  if (value === null || value === undefined) {
    return fallback;
  }

  const result = String(value).trim();

  return result || fallback;
}

function array(value) {
  return Array.isArray(value) ? value : [];
}

function confidenceColor(value) {
  const confidence = text(value, "")
    .toUpperCase();

  if (confidence === "HIGH") {
    return {
      bg: COLORS.greenLight,
      fg: COLORS.green,
    };
  }

  if (confidence === "MEDIUM") {
    return {
      bg: COLORS.amberLight,
      fg: COLORS.amber,
    };
  }

  if (confidence === "LOW") {
    return {
      bg: COLORS.redLight,
      fg: COLORS.red,
    };
  }

  return {
    bg: COLORS.slateLight,
    fg: COLORS.slate,
  };
}

function statusColor(value) {
  const status = text(value, "")
    .toLowerCase();

  if (
    status.includes("resolved") ||
    status.includes("closed")
  ) {
    return {
      bg: COLORS.greenLight,
      fg: COLORS.green,
    };
  }

  if (
    status.includes("progress") ||
    status.includes("investigat")
  ) {
    return {
      bg: COLORS.amberLight,
      fg: COLORS.amber,
    };
  }

  if (
    status.includes("unresolved") ||
    status.includes("open")
  ) {
    return {
      bg: COLORS.redLight,
      fg: COLORS.red,
    };
  }

  return {
    bg: COLORS.slateLight,
    fg: COLORS.slate,
  };
}

function priorityColor(value) {
  const priority = text(value, "")
    .toLowerCase();

  if (
    priority.includes("1") ||
    priority.includes("critical")
  ) {
    return {
      bg: COLORS.redLight,
      fg: COLORS.red,
    };
  }

  if (
    priority.includes("2") ||
    priority.includes("high")
  ) {
    return {
      bg: COLORS.amberLight,
      fg: COLORS.amber,
    };
  }

  if (
    priority.includes("3") ||
    priority.includes("medium") ||
    priority.includes("moderate")
  ) {
    return {
      bg: COLORS.blueLight,
      fg: COLORS.blue,
    };
  }

  return {
    bg: COLORS.slateLight,
    fg: COLORS.slate,
  };
}

// =========================================
// PDF CLASS
// =========================================

class IncidentPDF {

  constructor(report) {

    this.report = report || {};

    this.doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    this.pageWidth =
      this.doc.internal.pageSize.getWidth();

    this.pageHeight =
      this.doc.internal.pageSize.getHeight();

    this.margin = 16;

    this.contentWidth =
      this.pageWidth -
      this.margin * 2;

    this.y = this.margin;

    this.pageNumber = 1;
  }

  // =======================================
  // PAGE MANAGEMENT
  // =======================================

  checkPage(requiredHeight = 15) {

    if (
      this.y + requiredHeight >
      this.pageHeight - 20
    ) {
      this.addPage();
      return true;
    }

    return false;
  }

  addPage() {

    this.doc.addPage();

    this.pageNumber++;

    this.y = this.margin;

    this.drawFooter();
  }

  drawFooter() {

    const savedY = this.y;

    this.doc.setFont(
      "helvetica",
      "normal"
    );

    this.doc.setFontSize(7);

    this.doc.setTextColor(
      ...COLORS.gray
    );

    this.doc.text(
      "AI Service Desk Copilot • Evidence-based incident investigation report",
      this.margin,
      this.pageHeight - 8
    );

    this.doc.text(
      `Page ${this.pageNumber}`,
      this.pageWidth - this.margin,
      this.pageHeight - 8,
      {
        align: "right",
      }
    );

    this.y = savedY;
  }

  // =======================================
  // TEXT
  // =======================================

  writeText(
    value,
    options = {}
  ) {

    const content =
      text(value, "");

    if (!content) {
      return;
    }

    const size =
      options.size || 9;

    const color =
      options.color || COLORS.slate;

    const style =
      options.style || "normal";

    const lineHeight =
      options.lineHeight || 4.8;

    const width =
      options.width || this.contentWidth;

    const lines =
      this.doc.splitTextToSize(
        content,
        width
      );

    const height =
      lines.length *
      lineHeight;

    this.checkPage(height + 3);

    this.doc.setFont(
      "helvetica",
      style
    );

    this.doc.setFontSize(size);

    this.doc.setTextColor(
      ...color
    );

    this.doc.text(
      lines,
      this.margin,
      this.y
    );

    this.y += height;

    if (options.spacing !== false) {
      this.y +=
        options.spacing || 2;
    }
  }

  // =======================================
  // TITLE
  // =======================================

  sectionTitle(
    icon,
    title,
    subtitle = "",
    color = COLORS.blue
  ) {

    this.checkPage(18);

    this.doc.setFillColor(
      ...color
    );

    this.doc.roundedRect(
      this.margin,
      this.y - 5,
      7,
      7,
      1.5,
      1.5,
      "F"
    );

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(12);

    this.doc.setTextColor(
      ...COLORS.navy
    );

    this.doc.text(
      `${icon} ${title}`,
      this.margin + 10,
      this.y + 1
    );

    this.y += 7;

    if (subtitle) {

      this.doc.setFont(
        "helvetica",
        "normal"
      );

      this.doc.setFontSize(7.5);

      this.doc.setTextColor(
        ...COLORS.gray
      );

      this.doc.text(
        subtitle,
        this.margin + 10,
        this.y
      );

      this.y += 5;
    }

    this.doc.setDrawColor(
      ...COLORS.border
    );

    this.doc.line(
      this.margin,
      this.y,
      this.pageWidth - this.margin,
      this.y
    );

    this.y += 6;
  }

  // =======================================
  // COVER / HEADER
  // =======================================

  drawHeader() {

    const metadata =
      this.report.metadata || {};

    this.doc.setFillColor(
      ...COLORS.navy
    );

    this.doc.rect(
      0,
      0,
      this.pageWidth,
      42,
      "F"
    );

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(8);

    this.doc.setTextColor(
      147,
      197,
      253
    );

    this.doc.text(
      "AI SERVICE DESK COPILOT",
      this.margin,
      11
    );

    this.doc.setFontSize(19);

    this.doc.setTextColor(
      ...COLORS.white
    );

    this.doc.text(
      "Incident Investigation Report",
      this.margin,
      21
    );

    this.doc.setFontSize(9);

    this.doc.setTextColor(
      203,
      213,
      225
    );

    this.doc.text(
      text(
        metadata.shortDescription,
        "AI-generated evidence-based investigation"
      ),
      this.margin,
      29,
      {
        maxWidth:
          this.contentWidth - 55,
      }
    );

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(9);

    this.doc.setTextColor(
      ...COLORS.white
    );

    this.doc.text(
      text(
        metadata.incidentNumber,
        "INCIDENT"
      ),
      this.pageWidth - this.margin,
      13,
      {
        align: "right",
      }
    );

    this.doc.setFont(
      "helvetica",
      "normal"
    );

    this.doc.setFontSize(7);

    this.doc.setTextColor(
      203,
      213,
      225
    );

    this.doc.text(
      "CONFIDENTIAL",
      this.pageWidth - this.margin,
      21,
      {
        align: "right",
      }
    );

    this.y = 51;

    this.drawStatusCards();
  }

  // =======================================
  // STATUS CARDS
  // =======================================

  drawStatusCards() {

    const metadata =
      this.report.metadata || {};

    const status =
      this.report.statusAssessment || {};

    const cards = [
      {
        label: "STATUS",
        value:
          status.status ||
          metadata.status ||
          "Unknown",
        colors:
          statusColor(
            status.status ||
            metadata.status
          ),
      },
      {
        label: "PRIORITY",
        value:
          metadata.priority ||
          "Unknown",
        colors:
          priorityColor(
            metadata.priority
          ),
      },
      {
        label: "IMPACT",
        value:
          metadata.impact ||
          "Unknown",
        colors: {
          bg: COLORS.blueLight,
          fg: COLORS.blue,
        },
      },
      {
        label: "CONFIDENCE",
        value:
          status.confidence ||
          "NOT ESTABLISHED",
        colors:
          confidenceColor(
            status.confidence
          ),
      },
    ];

    const gap = 4;

    const width =
      (
        this.contentWidth -
        gap * 3
      ) / 4;

    cards.forEach(
      (card, index) => {

        const x =
          this.margin +
          index *
            (width + gap);

        this.doc.setFillColor(
          ...card.colors.bg
        );

        this.doc.roundedRect(
          x,
          this.y,
          width,
          18,
          2.5,
          2.5,
          "F"
        );

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(6.5);

        this.doc.setTextColor(
          ...COLORS.gray
        );

        this.doc.text(
          card.label,
          x + 4,
          this.y + 6
        );

        this.doc.setFontSize(8.5);

        this.doc.setTextColor(
          ...card.colors.fg
        );

        this.doc.text(
          text(card.value),
          x + 4,
          this.y + 13,
          {
            maxWidth:
              width - 8,
          }
        );
      }
    );

    this.y += 27;
  }

  // =======================================
  // EXECUTIVE SUMMARY
  // =======================================

  executiveSummary() {

    this.sectionTitle(
      "🎯",
      "Executive Summary",
      "AI synthesis of the complete incident",
      COLORS.blue
    );

    const summary =
      text(
        this.report.executiveSummary,
        "No executive summary was returned."
      );

    this.doc.setFillColor(
      ...COLORS.blueLight
    );

    const lines =
      this.doc.splitTextToSize(
        summary,
        this.contentWidth - 12
      );

    const height =
      lines.length * 4.8 + 10;

    this.checkPage(height + 4);

    this.doc.roundedRect(
      this.margin,
      this.y,
      this.contentWidth,
      height,
      3,
      3,
      "F"
    );

    this.doc.setFont(
      "helvetica",
      "normal"
    );

    this.doc.setFontSize(9);

    this.doc.setTextColor(
      ...COLORS.navy
    );

    this.doc.text(
      lines,
      this.margin + 6,
      this.y + 7
    );

    this.y += height + 8;
  }

  // =======================================
  // KEY VALUE TABLE
  // =======================================

  detailTable(
    rows
  ) {

    const labelWidth = 45;

    rows.forEach(
      ([label, value]) => {

        const valueText =
          text(value);

        const lines =
          this.doc.splitTextToSize(
            valueText,
            this.contentWidth -
              labelWidth -
              8
          );

        const height =
          Math.max(
            8,
            lines.length * 4.2 + 4
          );

        this.checkPage(height + 1);

        this.doc.setFillColor(
          248,
          250,
          252
        );

        this.doc.rect(
          this.margin,
          this.y,
          labelWidth,
          height,
          "F"
        );

        this.doc.setDrawColor(
          ...COLORS.border
        );

        this.doc.rect(
          this.margin,
          this.y,
          this.contentWidth,
          height
        );

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(7.5);

        this.doc.setTextColor(
          ...COLORS.gray
        );

        this.doc.text(
          label,
          this.margin + 3,
          this.y + 5
        );

        this.doc.setFont(
          "helvetica",
          "normal"
        );

        this.doc.setFontSize(8);

        this.doc.setTextColor(
          ...COLORS.navy
        );

        this.doc.text(
          lines,
          this.margin +
            labelWidth +
            4,
          this.y + 5
        );

        this.y += height;
      }
    );

    this.y += 7;
  }

  // =======================================
  // OVERVIEW
  // =======================================

  overview() {

    const metadata =
      this.report.metadata || {};

    const overview =
      this.report.incidentOverview || {};

    this.sectionTitle(
      "📋",
      "Incident Overview",
      "Core incident information and current situation",
      COLORS.blue
    );

    this.detailTable([
      [
        "Incident Number",
        metadata.incidentNumber,
      ],
      [
        "Short Description",
        metadata.shortDescription,
      ],
      [
        "Assignment Group",
        metadata.assignmentGroup,
      ],
      [
        "Assigned To",
        metadata.assignedTo,
      ],
      [
        "Caller",
        metadata.caller,
      ],
      [
        "Affected Service",
        metadata.affectedService,
      ],
      [
        "Configuration Item",
        metadata.configurationItem,
      ],
      [
        "Category",
        metadata.category,
      ],
      [
        "Subcategory",
        metadata.subcategory,
      ],
    ]);

    this.subBlock(
      "Reported Problem",
      overview.reportedProblem
    );

    this.subBlock(
      "Business Impact",
      overview.businessImpact
    );

    this.subBlock(
      "Affected Users",
      array(
        overview.affectedUsers
      )
        .map((item) =>
          typeof item === "string"
            ? item
            : JSON.stringify(item)
        )
        .join(" • ")
    );

    this.subBlock(
      "Affected Services",
      array(
        overview.affectedServices
      )
        .map((item) =>
          typeof item === "string"
            ? item
            : JSON.stringify(item)
        )
        .join(" • ")
    );

    this.subBlock(
      "Current Situation",
      overview.currentSituation
    );
  }

  // =======================================
  // SUB BLOCK
  // =======================================

  subBlock(
    title,
    value,
    color = COLORS.blue
  ) {

    this.checkPage(18);

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(8);

    this.doc.setTextColor(
      ...color
    );

    this.doc.text(
      title,
      this.margin,
      this.y
    );

    this.y += 4;

    this.writeText(
      value,
      {
        size: 8.5,
        lineHeight: 4.5,
        color: COLORS.slate,
        spacing: 4,
      }
    );
  }

  // =======================================
  // INVESTIGATION
  // =======================================

  investigation() {

    const investigation =
      this.report.investigation || {};

    this.sectionTitle(
      "🔎",
      "Investigation & Troubleshooting",
      "Evidence-based investigation findings",
      COLORS.purple
    );

    this.listBlock(
      "Observed Symptoms",
      investigation.symptoms,
      COLORS.blue
    );

    this.listBlock(
      "Troubleshooting Performed",
      investigation.troubleshootingPerformed,
      COLORS.purple
    );

    this.listBlock(
      "Technical Findings",
      investigation.technicalFindings,
      COLORS.green
    );

    this.listBlock(
      "Important Events",
      investigation.importantEvents,
      COLORS.amber
    );

    this.subBlock(
      "Investigation Analysis",
      investigation.analysis,
      COLORS.purple
    );
  }

  // =======================================
  // LIST BLOCK
  // =======================================

  listBlock(
    title,
    values,
    color = COLORS.blue
  ) {

    const items =
      array(values);

    this.checkPage(16);

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(8);

    this.doc.setTextColor(
      ...color
    );

    this.doc.text(
      title,
      this.margin,
      this.y
    );

    this.y += 5;

    if (!items.length) {

      this.writeText(
        "No information available in the supplied incident evidence.",
        {
          size: 8,
          color: COLORS.gray,
          spacing: 4,
        }
      );

      return;
    }

    items.forEach(
      (item) => {

        const value =
          typeof item === "string"
            ? item
            : JSON.stringify(item);

        const lines =
          this.doc.splitTextToSize(
            text(value),
            this.contentWidth - 10
          );

        const height =
          lines.length * 4.3 + 5;

        this.checkPage(height);

        this.doc.setFillColor(
          ...COLORS.slateLight
        );

        this.doc.roundedRect(
          this.margin,
          this.y - 3,
          this.contentWidth,
          height,
          2,
          2,
          "F"
        );

        this.doc.setFillColor(
          ...color
        );

        this.doc.circle(
          this.margin + 4,
          this.y + 1,
          1.1,
          "F"
        );

        this.doc.setFont(
          "helvetica",
          "normal"
        );

        this.doc.setFontSize(8);

        this.doc.setTextColor(
          ...COLORS.slate
        );

        this.doc.text(
          lines,
          this.margin + 8,
          this.y + 2
        );

        this.y += height + 2;
      }
    );

    this.y += 4;
  }

  // =======================================
  // TIMELINE
  // =======================================

  timeline() {

    const events =
      array(this.report.timeline);

    this.sectionTitle(
      "🕒",
      "Incident Timeline",
      "Chronological reconstruction from available evidence",
      COLORS.blue
    );

    if (!events.length) {

      this.writeText(
        "No meaningful timeline events were identified in the supplied incident evidence.",
        {
          size: 8.5,
          color: COLORS.gray,
        }
      );

      return;
    }

    events.forEach(
      (event, index) => {

        this.checkPage(24);

        const confidence =
          confidenceColor(
            event?.confidence
          );

        this.doc.setFillColor(
          ...confidence.bg
        );

        this.doc.circle(
          this.margin + 4,
          this.y,
          3,
          "F"
        );

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(7);

        this.doc.setTextColor(
          ...confidence.fg
        );

        this.doc.text(
          String(index + 1),
          this.margin + 4,
          this.y + 2,
          {
            align: "center",
          }
        );

        const x =
          this.margin + 11;

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(7.5);

        this.doc.setTextColor(
          ...COLORS.gray
        );

        this.doc.text(
          text(
            event?.date,
            "Date not available"
          ),
          x,
          this.y
        );

        this.doc.setFont(
          "helvetica",
          "normal"
        );

        this.doc.setFontSize(8.5);

        this.doc.setTextColor(
          ...COLORS.navy
        );

        const eventLines =
          this.doc.splitTextToSize(
            text(
              event?.event,
              "Event not available"
            ),
            this.contentWidth - 15
          );

        this.doc.text(
          eventLines,
          x,
          this.y + 5
        );

        this.doc.setFontSize(7);

        this.doc.setTextColor(
          ...COLORS.gray
        );

        this.doc.text(
          `Source: ${text(
            event?.source,
            "Incident evidence"
          )}`,
          x,
          this.y +
            5 +
            eventLines.length * 4
        );

        this.y +=
          12 +
          eventLines.length * 4;

        this.doc.setDrawColor(
          ...COLORS.border
        );

        this.doc.line(
          x,
          this.y - 4,
          this.pageWidth - this.margin,
          this.y - 4
        );

        this.y += 3;
      }
    );
  }

  // =======================================
  // COMMUNICATION
  // =======================================

  communication() {

    const communication =
      this.report.customerCommunication || {};

    this.sectionTitle(
      "💬",
      "Customer Communication",
      "Important customer and stakeholder communications",
      COLORS.blue
    );

    this.subBlock(
      "Communication Summary",
      communication.summary
    );

    this.listBlock(
      "Key Communications",
      communication.keyCommunications,
      COLORS.blue
    );

    this.subBlock(
      "Customer Impact",
      communication.customerImpact,
      COLORS.amber
    );

    this.listBlock(
      "Outstanding Requests",
      communication.outstandingRequests,
      COLORS.red
    );
  }

  // =======================================
  // ATTACHMENTS
  // =======================================

  attachments() {

    const attachments =
      array(
        this.report.attachmentIntelligence
      );

    this.sectionTitle(
      "📎",
      "Attachment Intelligence",
      "AI analysis of relevant incident attachments",
      COLORS.purple
    );

    if (!attachments.length) {

      this.writeText(
        "No attachment intelligence is available for this incident.",
        {
          size: 8.5,
          color: COLORS.gray,
        }
      );

      return;
    }

    attachments.forEach(
      (attachment) => {

        const confidence =
          confidenceColor(
            attachment?.confidence
          );

        this.checkPage(28);

        this.doc.setFillColor(
          ...COLORS.slateLight
        );

        const findings =
          array(
            attachment?.importantFindings
          );

        const summary =
          text(
            attachment?.summary,
            "No attachment summary available."
          );

        const summaryLines =
          this.doc.splitTextToSize(
            summary,
            this.contentWidth - 12
          );

        const height =
          22 +
          summaryLines.length * 4.2 +
          findings.length * 7;

        this.doc.roundedRect(
          this.margin,
          this.y,
          this.contentWidth,
          Math.max(30, height),
          3,
          3,
          "F"
        );

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(8.5);

        this.doc.setTextColor(
          ...COLORS.navy
        );

        this.doc.text(
          text(
            attachment?.fileName,
            "Unknown Attachment"
          ),
          this.margin + 6,
          this.y + 7
        );

        this.doc.setFont(
          "helvetica",
          "normal"
        );

        this.doc.setFontSize(7);

        this.doc.setTextColor(
          ...COLORS.gray
        );

        this.doc.text(
          text(
            attachment?.type,
            "Unknown type"
          ),
          this.margin + 6,
          this.y + 12
        );

        this.doc.setFillColor(
          ...confidence.bg
        );

        this.doc.roundedRect(
          this.pageWidth -
            this.margin -
            32,
          this.y + 4,
          26,
          6,
          2,
          2,
          "F"
        );

        this.doc.setTextColor(
          ...confidence.fg
        );

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(6);

        this.doc.text(
          text(
            attachment?.confidence,
            "NOT ESTABLISHED"
          ),
          this.pageWidth -
            this.margin -
            19,
          this.y + 8,
          {
            align: "center",
          }
        );

        this.doc.setFont(
          "helvetica",
          "normal"
        );

        this.doc.setFontSize(8);

        this.doc.setTextColor(
          ...COLORS.slate
        );

        this.doc.text(
          summaryLines,
          this.margin + 6,
          this.y + 19
        );

        let cursor =
          this.y +
          19 +
          summaryLines.length * 4.2 +
          3;

        findings.forEach(
          (finding) => {

            this.doc.setFillColor(
              ...COLORS.purple
            );

            this.doc.circle(
              this.margin + 7,
              cursor - 1,
              1,
              "F"
            );

            const findingLines =
              this.doc.splitTextToSize(
                text(finding),
                this.contentWidth - 15
              );

            this.doc.setTextColor(
              ...COLORS.slate
            );

            this.doc.text(
              findingLines,
              this.margin + 11,
              cursor
            );

            cursor +=
              findingLines.length * 4 +
              3;
          }
        );

        this.y +=
          Math.max(30, height) +
          7;
      }
    );
  }

  // =======================================
  // ROOT CAUSE
  // =======================================

  rootCause() {

    const rootCause =
      this.report.rootCause || {};

    this.sectionTitle(
      "🧠",
      "Root Cause Assessment",
      "Confirmed findings separated from AI assessment",
      COLORS.purple
    );

    this.listBlock(
      "Confirmed Findings",
      rootCause.confirmed,
      COLORS.green
    );

    this.listBlock(
      "Likely Causes",
      rootCause.likely,
      COLORS.amber
    );

    this.listBlock(
      "Contributing Factors",
      rootCause.contributingFactors,
      COLORS.blue
    );

    this.listBlock(
      "Unknowns",
      rootCause.unknowns,
      COLORS.slate
    );

    this.subBlock(
      "Overall Root Cause Assessment",
      rootCause.overallAssessment,
      COLORS.purple
    );

    this.confidenceLine(
      rootCause.confidence
    );
  }

  // =======================================
  // RESOLUTION
  // =======================================

  resolution() {

    const resolution =
      this.report.resolutionAnalysis || {};

    this.sectionTitle(
      "✅",
      "Resolution Analysis",
      "Actions, verification and remaining risk",
      COLORS.green
    );

    this.subBlock(
      "Resolution Summary",
      resolution.summary,
      COLORS.green
    );

    this.listBlock(
      "Actions Actually Performed",
      resolution.actionsPerformed,
      COLORS.green
    );

    this.subBlock(
      "Verification",
      resolution.verification,
      COLORS.blue
    );

    this.subBlock(
      "Customer Confirmation",
      resolution.customerConfirmation,
      COLORS.green
    );

    this.subBlock(
      "Remaining Risk",
      resolution.remainingRisk,
      COLORS.red
    );

    this.confidenceLine(
      resolution.confidence
    );
  }

  // =======================================
  // CONFIDENCE
  // =======================================

  confidenceLine(
    value
  ) {

    const colors =
      confidenceColor(value);

    const confidence =
      text(
        value,
        "NOT ESTABLISHED"
      );

    this.checkPage(12);

    this.doc.setFillColor(
      ...colors.bg
    );

    this.doc.roundedRect(
      this.margin,
      this.y,
      42,
      8,
      2,
      2,
      "F"
    );

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(7);

    this.doc.setTextColor(
      ...colors.fg
    );

    this.doc.text(
      `Confidence: ${confidence}`,
      this.margin + 4,
      this.y + 5
    );

    this.y += 14;
  }

  // =======================================
  // OUTSTANDING ACTIONS
  // =======================================

  outstandingActions() {

    const actions =
      array(
        this.report.outstandingActions
      );

    this.sectionTitle(
      "⚠",
      "Outstanding Actions",
      "Follow-up activities identified from the evidence",
      COLORS.amber
    );

    if (!actions.length) {

      this.writeText(
        "No outstanding actions were identified in the supplied evidence.",
        {
          size: 8.5,
          color: COLORS.green,
        }
      );

      return;
    }

    actions.forEach(
      (action) => {

        const colors =
          priorityColor(
            action?.priority
          );

        this.checkPage(20);

        this.doc.setFillColor(
          ...COLORS.slateLight
        );

        this.doc.roundedRect(
          this.margin,
          this.y,
          this.contentWidth,
          17,
          2,
          2,
          "F"
        );

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(8);

        this.doc.setTextColor(
          ...COLORS.navy
        );

        this.doc.text(
          text(
            action?.action,
            "Action not specified"
          ),
          this.margin + 5,
          this.y + 6,
          {
            maxWidth:
              this.contentWidth - 40,
          }
        );

        this.doc.setFont(
          "helvetica",
          "normal"
        );

        this.doc.setFontSize(7);

        this.doc.setTextColor(
          ...COLORS.gray
        );

        this.doc.text(
          text(
            action?.reason,
            "Reason not specified"
          ),
          this.margin + 5,
          this.y + 11,
          {
            maxWidth:
              this.contentWidth - 40,
          }
        );

        this.doc.setFillColor(
          ...colors.bg
        );

        this.doc.roundedRect(
          this.pageWidth -
            this.margin -
            28,
          this.y + 4,
          23,
          7,
          2,
          2,
          "F"
        );

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(6);

        this.doc.setTextColor(
          ...colors.fg
        );

        this.doc.text(
          text(
            action?.priority,
            "Normal"
          ),
          this.pageWidth -
            this.margin -
            16.5,
          this.y + 8.5,
          {
            align: "center",
          }
        );

        this.y += 21;
      }
    );

    this.y += 3;
  }

  // =======================================
  // EVIDENCE MATRIX
  // =======================================

  evidence() {

    const evidence =
      array(
        this.report.evidenceMatrix
      );

    this.sectionTitle(
      "🛡",
      "Evidence & Confidence",
      "Traceability of important findings",
      COLORS.blue
    );

    if (!evidence.length) {

      this.writeText(
        "No evidence matrix entries were returned.",
        {
          size: 8.5,
          color: COLORS.gray,
        }
      );

      return;
    }

    evidence.forEach(
      (item) => {

        const colors =
          confidenceColor(
            item?.confidence
          );

        this.checkPage(28);

        const finding =
          text(
            item?.finding,
            "Finding not specified"
          );

        const evidenceText =
          text(
            item?.evidence,
            "Supporting evidence not specified."
          );

        const findingLines =
          this.doc.splitTextToSize(
            finding,
            this.contentWidth - 12
          );

        const evidenceLines =
          this.doc.splitTextToSize(
            evidenceText,
            this.contentWidth - 12
          );

        const height =
          17 +
          findingLines.length * 4 +
          evidenceLines.length * 4;

        this.doc.setFillColor(
          ...COLORS.slateLight
        );

        this.doc.roundedRect(
          this.margin,
          this.y,
          this.contentWidth,
          height,
          2.5,
          2.5,
          "F"
        );

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(8.5);

        this.doc.setTextColor(
          ...COLORS.navy
        );

        this.doc.text(
          findingLines,
          this.margin + 6,
          this.y + 7
        );

        this.doc.setFillColor(
          ...colors.bg
        );

        this.doc.roundedRect(
          this.pageWidth -
            this.margin -
            32,
          this.y + 3,
          26,
          6,
          2,
          2,
          "F"
        );

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(6);

        this.doc.setTextColor(
          ...colors.fg
        );

        this.doc.text(
          text(
            item?.confidence,
            "NOT ESTABLISHED"
          ),
          this.pageWidth -
            this.margin -
            19,
          this.y + 7,
          {
            align: "center",
          }
        );

        let sourceY =
          this.y +
          10 +
          findingLines.length * 4;

        const sources =
          array(
            item?.evidenceSources
          );

        if (sources.length) {

          this.doc.setFont(
            "helvetica",
            "bold"
          );

          this.doc.setFontSize(6.5);

          this.doc.setTextColor(
            ...COLORS.blue
          );

          this.doc.text(
            `Sources: ${sources.join(", ")}`,
            this.margin + 6,
            sourceY
          );

          sourceY += 4;
        }

        this.doc.setFont(
          "helvetica",
          "normal"
        );

        this.doc.setFontSize(7.5);

        this.doc.setTextColor(
          ...COLORS.slate
        );

        this.doc.text(
          evidenceLines,
          this.margin + 6,
          sourceY
        );

        this.y += height + 6;
      }
    );
  }

  // =======================================
  // AI ASSESSMENT
  // =======================================

  assessment() {

    const rootCause =
      this.report.rootCause || {};

    const status =
      this.report.statusAssessment || {};

    this.sectionTitle(
      "🤖",
      "AI Assessment",
      "Evidence-based professional assessment",
      COLORS.purple
    );

    const assessment =
      text(
        rootCause.overallAssessment ||
        status.reason,
        "No additional AI assessment is available."
      );

    const colors =
      confidenceColor(
        status.confidence
      );

    const lines =
      this.doc.splitTextToSize(
        assessment,
        this.contentWidth - 12
      );

    const height =
      lines.length * 4.7 + 16;

    this.checkPage(height);

    this.doc.setFillColor(
      ...COLORS.purpleLight
    );

    this.doc.roundedRect(
      this.margin,
      this.y,
      this.contentWidth,
      height,
      3,
      3,
      "F"
    );

    this.doc.setFont(
      "helvetica",
      "normal"
    );

    this.doc.setFontSize(8.5);

    this.doc.setTextColor(
      ...COLORS.navy
    );

    this.doc.text(
      lines,
      this.margin + 6,
      this.y + 8
    );

    this.y +=
      height - 3;

    this.confidenceLine(
      status.confidence
    );
  }

  // =======================================
  // GENERATE
  // =======================================

  generate() {

    this.drawHeader();

    this.executiveSummary();

    this.overview();

    this.investigation();

    this.timeline();

    this.communication();

    this.attachments();

    this.rootCause();

    this.resolution();

    this.outstandingActions();

    this.evidence();

    this.assessment();

    // Footer on every page.
    const totalPages =
      this.doc.internal.getNumberOfPages();

    for (
      let page = 1;
      page <= totalPages;
      page++
    ) {

      this.doc.setPage(page);

      this.pageNumber = page;

      this.drawFooter();
    }

    return this.doc;
  }
}

// =========================================
// PUBLIC EXPORT
// =========================================

export function exportIncidentReportPDF(
  report
) {

  if (!report) {
    throw new Error(
      "No incident report is available for PDF export."
    );
  }

  const pdf =
    new IncidentPDF(report)
      .generate();

  const incidentNumber =
    text(
      report?.metadata?.incidentNumber,
      "incident-report"
    )
      .replace(
        /[^a-zA-Z0-9_-]/g,
        "_"
      );

  pdf.save(
    `${incidentNumber}-AI-Incident-Investigation-Report.pdf`
  );
}

export default exportIncidentReportPDF;

import { jsPDF } from "jspdf";

// =========================================================
// AI CALL QA — PREMIUM PDF REPORT
// =========================================================
//
// Visual redesign:
// - Executive dashboard cover
// - Circular score visualization
// - Criteria distribution chart
// - KPI cards
// - Safe dynamic question cards
// - Wrapped evidence
// - Coaching dashboard
// - Agent verification audit
// - Robust page-break handling
//
// =========================================================

// =========================================================
// COLORS
// =========================================================

const COLORS = {
  navy: [15, 23, 42],
  navy2: [30, 41, 59],

  blue: [37, 99, 235],
  blueLight: [239, 246, 255],

  purple: [124, 58, 237],
  purpleLight: [245, 243, 255],

  cyan: [8, 145, 178],
  cyanLight: [236, 254, 255],

  green: [22, 163, 74],
  greenLight: [220, 252, 231],

  red: [220, 38, 38],
  redLight: [254, 226, 226],

  amber: [217, 119, 6],
  amberLight: [254, 243, 199],

  slate: [71, 85, 105],
  slate2: [100, 116, 139],
  slateLight: [248, 250, 252],

  border: [226, 232, 240],

  white: [255, 255, 255],
  black: [15, 23, 42],
};

// =========================================================
// HELPERS
// =========================================================

function text(value, fallback = "Not available") {
  if (value === null || value === undefined) {
    return fallback;
  }

  if (Array.isArray(value)) {
    const joined = value
      .map((item) => text(item, ""))
      .filter(Boolean)
      .join(" • ");

    return joined || fallback;
  }

  if (typeof value === "object") {
    if (value.text !== undefined) {
      return text(value.text, fallback);
    }

    if (value.value !== undefined) {
      return text(value.value, fallback);
    }

    if (value.result !== undefined) {
      return text(value.result, fallback);
    }

    return fallback;
  }

  const result = String(value).trim();

  return result || fallback;
}

function array(value) {
  return Array.isArray(value) ? value : [];
}

function number(value, fallback = 0) {
  const parsed =
    typeof value === "string"
      ? Number(value.replace("%", "").trim())
      : Number(value);

  return Number.isFinite(parsed)
    ? parsed
    : fallback;
}

function normalizePercentage(value) {
  let result = number(value, 0);

  if (result >= 0 && result <= 1) {
    result *= 100;
  }

  return Math.max(0, Math.min(100, result));
}

function getOverall(result) {
  return (
    result?.overall ||
    result?.overallScore ||
    result?.score ||
    result?.results?.overall ||
    result?.results ||
    {}
  );
}

function getFeedback(result) {
  return (
    result?.q17 ||
    result?.feedback ||
    result?.coaching ||
    {}
  );
}

// =========================================================
// QUESTION EXTRACTION
// =========================================================

function extractQuestions(result) {
  if (Array.isArray(result?.questions)) {
    return result.questions;
  }

  if (Array.isArray(result?.criteria)) {
    return result.criteria;
  }

  if (Array.isArray(result?.results?.questions)) {
    return result.results.questions;
  }

  const questions = [];

  for (let i = 1; i <= 17; i++) {
    const key =
      `q${i}`;

    const item =
      result?.[key] ??
      result?.answers?.[key] ??
      result?.results?.[key] ??
      result?.evaluation?.[key];

    if (item !== undefined) {
      questions.push({
        id: i,
        key,
        ...(typeof item === "object"
          ? item
          : { answer: item }),
      });
    }
  }

  return questions;
}

function normalizeQuestion(question, index) {
  const answer =
    question?.answer ??
    question?.result ??
    question?.value ??
    question?.response ??
    question?.status ??
    "UNABLE_TO_DETERMINE";

  return {
    id:
      question?.id ??
      index + 1,

    title:
      question?.title ||
      question?.question ||
      question?.name ||
      `QA Criterion ${index + 1}`,

    answer,

    evidence:
      question?.evidence ||
      question?.reason ||
      question?.explanation ||
      question?.details ||
      "",

    confidence:
      question?.confidence ||
      question?.certainty ||
      "UNDETERMINED",
  };
}

// =========================================================
// ANSWER / STATUS COLORS
// =========================================================

function answerColors(answer) {
  const value =
    text(answer, "")
      .toUpperCase()
      .trim();

  if (value === "YES" || value === "PASS" || value === "PASSED") {
    return {
      bg: COLORS.greenLight,
      fg: COLORS.green,
      label: "PASS",
    };
  }

  if (value === "NO" || value === "FAIL" || value === "FAILED") {
    return {
      bg: COLORS.redLight,
      fg: COLORS.red,
      label: "FAIL",
    };
  }

  if (
    value === "N/A" ||
    value === "NA" ||
    value === "NOT_APPLICABLE"
  ) {
    return {
      bg: COLORS.slateLight,
      fg: COLORS.slate,
      label: "N/A",
    };
  }

  if (
    value.includes("UNABLE") ||
    value.includes("UNDETERMINED")
  ) {
    return {
      bg: COLORS.amberLight,
      fg: COLORS.amber,
      label: "UNDETERMINED",
    };
  }

  return {
    bg: COLORS.blueLight,
    fg: COLORS.blue,
    label: value || "REVIEW",
  };
}

function confidenceColors(value) {
  const confidence =
    text(value, "")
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

// =========================================================
// PDF CLASS
// =========================================================

class QAPDF {

  constructor(result) {

    this.result =
      result || {};

    this.doc =
      new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
      });

    this.pageWidth =
      this.doc.internal.pageSize.getWidth();

    this.pageHeight =
      this.doc.internal.pageSize.getHeight();

    this.margin = 14;

    this.contentWidth =
      this.pageWidth -
      this.margin * 2;

    this.y =
      this.margin;

    this.pageNumber = 1;

    this.footerHeight = 12;
  }

  // =======================================================
  // BASIC DRAW HELPERS
  // =======================================================

  fill(color) {
    this.doc.setFillColor(...color);
  }

  textColor(color) {
    this.doc.setTextColor(...color);
  }

  drawColor(color) {
    this.doc.setDrawColor(...color);
  }

  font(
    style = "normal",
    size = 9,
    color = COLORS.black
  ) {
    this.doc.setFont(
      "helvetica",
      style
    );

    this.doc.setFontSize(size);

    this.textColor(color);
  }

  roundedBox(
    x,
    y,
    width,
    height,
    radius = 3,
    fill = COLORS.white,
    stroke = COLORS.border
  ) {
    this.fill(fill);
    this.drawColor(stroke);

    this.doc.setLineWidth(0.3);

    this.doc.roundedRect(
      x,
      y,
      width,
      height,
      radius,
      radius,
      "FD"
    );
  }

  wrap(value, width, size = 9) {
    this.font(
      "normal",
      size,
      COLORS.black
    );

    return this.doc.splitTextToSize(
      text(value),
      Math.max(5, width)
    );
  }

  lineHeight(size = 9) {
    return size * 0.42;
  }

  // =======================================================
  // PAGE MANAGEMENT
  // =======================================================

  ensureSpace(height) {

    if (
      this.y + height >
      this.pageHeight -
      this.footerHeight -
      4
    ) {
      this.newPage();
      return true;
    }

    return false;
  }

  newPage() {

    this.doc.addPage();

    this.pageNumber += 1;

    this.y =
      this.margin;

    this.drawFooter();
  }

  drawFooter() {

    const savedY =
      this.y;

    const footerY =
      this.pageHeight - 6;

    this.drawColor(
      COLORS.border
    );

    this.doc.setLineWidth(0.25);

    this.doc.line(
      this.margin,
      footerY - 3,
      this.pageWidth - this.margin,
      footerY - 3
    );

    this.font(
      "normal",
      6.8,
      COLORS.slate2
    );

    this.doc.text(
      "AI Service Desk Copilot • Call Quality Evaluation",
      this.margin,
      footerY
    );

    this.doc.text(
      `Page ${this.pageNumber}`,
      this.pageWidth - this.margin,
      footerY,
      {
        align: "right",
      }
    );

    this.y =
      savedY;
  }

  // =======================================================
  // HEADER
  // =======================================================

  drawCoverHeader() {

    const height = 48;

    this.fill(COLORS.navy);

    this.doc.roundedRect(
      this.margin,
      this.y,
      this.contentWidth,
      height,
      5,
      5,
      "F"
    );

    // Accent strip
    this.fill(COLORS.purple);

    this.doc.roundedRect(
      this.margin,
      this.y,
      5,
      height,
      5,
      5,
      "F"
    );

    // Title
    this.font(
      "bold",
      19,
      COLORS.white
    );

    this.doc.text(
      "AI CALL QA",
      this.margin + 10,
      this.y + 13
    );

    this.font(
      "bold",
      19,
      COLORS.blue
    );

    this.doc.text(
      " EVALUATION",
      this.margin + 43,
      this.y + 13
    );

    this.font(
      "normal",
      8.5,
      [203, 213, 225]
    );

    this.doc.text(
      "Enterprise Service Desk Quality & Coaching Report",
      this.margin + 10,
      this.y + 20
    );

    const overall =
      getOverall(this.result);

    const percentage =
      normalizePercentage(
        overall?.percentage ??
        overall?.percentageScore ??
        overall?.scorePercentage ??
        overall?.score ??
        this.result?.percentage ??
        this.result?.score ??
        this.result?.overallScore
      );

    // Score circle
    const cx =
      this.pageWidth -
      this.margin -
      20;

    const cy =
      this.y + 22;

    this.drawScoreRing(
      cx,
      cy,
      13,
      percentage
    );

    this.font(
      "bold",
      11,
      COLORS.white
    );

    this.doc.text(
      `${percentage.toFixed(0)}%`,
      cx,
      cy + 3,
      {
        align: "center",
      }
    );

    this.font(
      "normal",
      6.5,
      [203, 213, 225]
    );

    this.doc.text(
      text(
        overall?.rating,
        "Evaluation Complete"
      ),
      cx,
      cy + 20,
      {
        align: "center",
      }
    );

    this.y +=
      height + 8;
  }

  // =======================================================
  // SCORE RING
  // =======================================================

  drawScoreRing(
    cx,
    cy,
    radius,
    percentage
  ) {

    const segments = 72;

    // Background ring
    this.drawColor(
      [71, 85, 105]
    );

    this.doc.setLineWidth(4);

    this.doc.circle(
      cx,
      cy,
      radius,
      "S"
    );

    // Foreground arc
    const progress =
      Math.round(
        segments *
        percentage /
        100
      );

    if (progress <= 0) {
      return;
    }

    this.drawColor(
      percentage >= 90
        ? COLORS.green
        : percentage >= 70
          ? COLORS.blue
          : percentage >= 60
            ? COLORS.amber
            : COLORS.red
    );

    this.doc.setLineWidth(4);

    for (
      let i = 0;
      i < progress;
      i++
    ) {

      const start =
        -Math.PI / 2 +
        (i / segments) *
        Math.PI * 2;

      const end =
        -Math.PI / 2 +
        ((i + 0.82) / segments) *
        Math.PI * 2;

      const x1 =
        cx +
        radius *
        Math.cos(start);

      const y1 =
        cy +
        radius *
        Math.sin(start);

      const x2 =
        cx +
        radius *
        Math.cos(end);

      const y2 =
        cy +
        radius *
        Math.sin(end);

      this.doc.line(
        x1,
        y1,
        x2,
        y2
      );
    }
  }

  // =======================================================
  // METADATA
  // =======================================================

  drawMetadata() {

    const metadata =
      this.result?.metadata ||
      {};

    const agent =
      metadata?.agentName ||
      this.result?.agentName ||
      "Not available";

    const incident =
      metadata?.ticketNumber ||
      this.result?.ticketNumber ||
      "Not available";

    const recordingAgent =
      metadata?.recordingAgent ||
      this.result?.agentVerification?.recordingAgent ||
      "Not available";

    const verification =
      metadata?.agentVerificationStatus ||
      this.result?.agentVerification?.status ||
      "UNKNOWN";

    const decision =
      metadata?.agentVerificationDecision ||
      "UNKNOWN";

    const date =
      new Date().toLocaleString();

    const cards = [
      ["INCIDENT", incident],
      ["ASSIGNED AGENT", agent],
      ["RECORDING AGENT", recordingAgent],
      ["VERIFICATION", verification],
      ["DECISION", decision],
      ["EVALUATION DATE", date],
    ];

    const gap = 4;

    const width =
      (this.contentWidth - gap) / 2;

    const height = 20;

    this.ensureSpace(
      70
    );

    this.font(
      "bold",
      8,
      COLORS.navy
    );

    this.doc.text(
      "Evaluation Overview",
      this.margin,
      this.y + 2
    );

    this.y += 6;

    cards.forEach(
      ([label, value], index) => {

        const col =
          index % 2;

        const row =
          Math.floor(index / 2);

        const x =
          this.margin +
          col *
          (width + gap);

        const y =
          this.y +
          row *
          (height + gap);

        this.roundedBox(
          x,
          y,
          width,
          height,
          3,
          index % 2 === 0
            ? COLORS.blueLight
            : COLORS.slateLight
        );

        this.font(
          "bold",
          6.2,
          COLORS.slate
        );

        this.doc.text(
          label,
          x + 4,
          y + 6
        );

        this.font(
          "bold",
          8.5,
          COLORS.navy
        );

        const lines =
          this.doc.splitTextToSize(
            text(value),
            width - 8
          );

        this.doc.text(
          lines.slice(0, 2),
          x + 4,
          y + 12
        );
      }
    );

    this.y +=
      3 *
      (height + gap) +
      4;
  }

  // =======================================================
  // KPI DASHBOARD
  // =======================================================

  getDistribution() {

    const questions =
      extractQuestions(
        this.result
      ).map(
        normalizeQuestion
      );

    let passed = 0;
    let failed = 0;
    let na = 0;
    let undetermined = 0;

    questions.forEach(
      (question) => {

        const value =
          text(
            question.answer,
            ""
          )
            .toUpperCase()
            .trim();

        if (
          value === "YES" ||
          value === "PASS" ||
          value === "PASSED"
        ) {
          passed += 1;
        } else if (
          value === "NO" ||
          value === "FAIL" ||
          value === "FAILED"
        ) {
          failed += 1;
        } else if (
          value === "N/A" ||
          value === "NA" ||
          value === "NOT_APPLICABLE"
        ) {
          na += 1;
        } else {
          undetermined += 1;
        }
      }
    );

    return {
      passed,
      failed,
      na,
      undetermined,
      total: questions.length,
    };
  }

  drawKPIDashboard() {

    const overall =
      getOverall(this.result);

    const percentage =
      normalizePercentage(
        overall?.percentage ??
        overall?.percentageScore ??
        overall?.scorePercentage ??
        overall?.score ??
        this.result?.percentage ??
        this.result?.score ??
        this.result?.overallScore
      );

    const distribution =
      this.getDistribution();

    this.ensureSpace(
      48
    );

    this.font(
      "bold",
      8,
      COLORS.navy
    );

    this.doc.text(
      "Performance Dashboard",
      this.margin,
      this.y + 2
    );

    this.y += 7;

    const gap = 4;

    const width =
      (this.contentWidth -
        gap * 3) / 4;

    const cards = [
      {
        label: "OVERALL SCORE",
        value: `${percentage.toFixed(0)}%`,
        bg: COLORS.blueLight,
        fg: COLORS.blue,
      },
      {
        label: "PASSED",
        value: String(
          distribution.passed
        ),
        bg: COLORS.greenLight,
        fg: COLORS.green,
      },
      {
        label: "FAILED",
        value: String(
          distribution.failed
        ),
        bg: COLORS.redLight,
        fg: COLORS.red,
      },
      {
        label: "N/A",
        value: String(
          distribution.na
        ),
        bg: COLORS.slateLight,
        fg: COLORS.slate,
      },
    ];

    cards.forEach(
      (card, index) => {

        const x =
          this.margin +
          index *
          (width + gap);

        this.roundedBox(
          x,
          this.y,
          width,
          25,
          3,
          card.bg,
          card.bg
        );

        this.font(
          "bold",
          6.2,
          COLORS.slate
        );

        this.doc.text(
          card.label,
          x + 4,
          this.y + 6
        );

        this.font(
          "bold",
          17,
          card.fg
        );

        this.doc.text(
          card.value,
          x + 4,
          this.y + 18
        );
      }
    );

    this.y +=
      31;

    this.drawDistributionChart(
      distribution
    );
  }

  // =======================================================
  // DISTRIBUTION CHART
  // =======================================================

  drawDistributionChart(
    distribution
  ) {

    const chartHeight = 48;

    this.ensureSpace(
      chartHeight
    );

    this.roundedBox(
      this.margin,
      this.y,
      this.contentWidth,
      chartHeight,
      4,
      COLORS.white
    );

    this.font(
      "bold",
      8,
      COLORS.navy
    );

    this.doc.text(
      "Criteria Distribution",
      this.margin + 6,
      this.y + 8
    );

    const total =
      Math.max(
        1,
        distribution.total
      );

    const rows = [
      {
        label: "Passed",
        value: distribution.passed,
        color: COLORS.green,
      },
      {
        label: "Failed",
        value: distribution.failed,
        color: COLORS.red,
      },
      {
        label: "N/A",
        value: distribution.na,
        color: COLORS.slate,
      },
      {
        label: "Undetermined",
        value: distribution.undetermined,
        color: COLORS.amber,
      },
    ];

    rows.forEach(
      (row, index) => {

        const y =
          this.y +
          15 +
          index * 7;

        const barX =
          this.margin + 35;

        const barWidth =
          this.contentWidth - 60;

        const percent =
          row.value / total;

        this.font(
          "normal",
          6.5,
          COLORS.slate
        );

        this.doc.text(
          row.label,
          this.margin + 6,
          y + 2
        );

        this.fill(
          COLORS.slateLight
        );

        this.doc.roundedRect(
          barX,
          y - 1,
          barWidth,
          3.5,
          1.5,
          1.5,
          "F"
        );

        if (row.value > 0) {

          this.fill(
            row.color
          );

          this.doc.roundedRect(
            barX,
            y - 1,
            Math.max(
              1,
              barWidth * percent
            ),
            3.5,
            1.5,
            1.5,
            "F"
          );
        }

        this.font(
          "bold",
          6.5,
          row.color
        );

        this.doc.text(
          `${row.value} (${Math.round(percent * 100)}%)`,
          this.pageWidth - this.margin - 6,
          y + 2,
          {
            align: "right",
          }
        );
      }
    );

    this.y +=
      chartHeight + 6;
  }

  // =======================================================
  // EXECUTIVE SUMMARY
  // =======================================================

  drawSummary() {

    const overall =
      getOverall(this.result);

    const summary =
      text(
        overall?.summary ||
        this.result?.summary,
        "No executive summary was returned."
      );

    const lines =
      this.wrap(
        summary,
        this.contentWidth - 12,
        8.5
      );

    const height =
      Math.max(
        28,
        14 +
        lines.length * 4
      );

    this.ensureSpace(
      height + 10
    );

    this.roundedBox(
      this.margin,
      this.y,
      this.contentWidth,
      height,
      4,
      COLORS.purpleLight,
      [221, 214, 254]
    );

    this.font(
      "bold",
      7,
      COLORS.purple
    );

    this.doc.text(
      "EXECUTIVE SUMMARY",
      this.margin + 6,
      this.y + 7
    );

    this.font(
      "normal",
      8.5,
      COLORS.black
    );

    this.doc.text(
      lines,
      this.margin + 6,
      this.y + 14
    );

    this.y +=
      height + 7;
  }

  // =======================================================
  // SECTION TITLE
  // =======================================================

  sectionTitle(
    title,
    subtitle = ""
  ) {

    this.ensureSpace(
      16
    );

    this.font(
      "bold",
      13,
      COLORS.navy
    );

    this.doc.text(
      title,
      this.margin,
      this.y
    );

    this.y += 4;

    if (subtitle) {

      this.font(
        "bold",
        6.5,
        COLORS.purple
      );

      this.doc.text(
        subtitle.toUpperCase(),
        this.margin,
        this.y
      );

      this.y += 3;
    }

    this.drawColor(
      COLORS.border
    );

    this.doc.setLineWidth(
      0.3
    );

    this.doc.line(
      this.margin,
      this.y,
      this.pageWidth - this.margin,
      this.y
    );

    this.y += 6;
  }

  // =======================================================
  // QUESTION CARD
  // =======================================================

  drawQuestion(
    question,
    index
  ) {

    const answer =
      text(
        question.answer,
        "UNABLE_TO_DETERMINE"
      );

    const colors =
      answerColors(
        answer
      );

    const confidence =
      text(
        question.confidence,
        "UNDETERMINED"
      );

    const confidenceStyle =
      confidenceColors(
        confidence
      );

    const title =
      `Q${question.id || index + 1} • ${text(
        question.title,
        "QA Criterion"
      )}`;

    const evidence =
      text(
        question.evidence,
        "No evidence provided."
      );

    const titleWidth =
      this.contentWidth - 48;

    const titleLines =
      this.wrap(
        title,
        titleWidth,
        8.2
      );

    const evidenceWidth =
      this.contentWidth - 18;

    const evidenceLines =
      this.wrap(
        evidence,
        evidenceWidth,
        7.8
      );

    const titleHeight =
      Math.max(
        4,
        titleLines.length * 3.7
      );

    const evidenceHeight =
      Math.max(
        4,
        evidenceLines.length * 3.6
      );

    const height =
      Math.max(
        34,
        12 +
        titleHeight +
        5 +
        evidenceHeight +
        9
      );

    // Never allow a card to cross pages.
    if (
      this.y + height >
      this.pageHeight -
      this.footerHeight -
      4
    ) {
      this.newPage();
    }

    // Card
    this.roundedBox(
      this.margin,
      this.y,
      this.contentWidth,
      height,
      4,
      COLORS.white,
      COLORS.border
    );

    // Left status strip
    this.fill(
      colors.fg
    );

    this.doc.roundedRect(
      this.margin,
      this.y,
      4,
      height,
      3,
      3,
      "F"
    );

    // Question number
    this.fill(
      colors.bg
    );

    this.doc.roundedRect(
      this.margin + 8,
      this.y + 6,
      15,
      15,
      3,
      3,
      "F"
    );

    this.font(
      "bold",
      8,
      colors.fg
    );

    this.doc.text(
      `Q${question.id || index + 1}`,
      this.margin + 15.5,
      this.y + 15,
      {
        align: "center",
      }
    );

    // Title
    this.font(
      "bold",
      8.2,
      COLORS.navy
    );

    this.doc.text(
      titleLines,
      this.margin + 28,
      this.y + 9
    );

    // Answer badge — calculated from its actual width
    const badgeLabel =
      colors.label;

    this.font(
      "bold",
      6.2,
      colors.fg
    );

    const badgeWidth =
      Math.max(
        19,
        this.doc.getTextWidth(
          badgeLabel
        ) + 8
      );

    const badgeX =
      this.pageWidth -
      this.margin -
      badgeWidth -
      6;

    this.fill(
      colors.bg
    );

    this.doc.roundedRect(
      badgeX,
      this.y + 6,
      badgeWidth,
      7,
      2,
      2,
      "F"
    );

    this.textColor(
      colors.fg
    );

    this.doc.text(
      badgeLabel,
      badgeX + badgeWidth / 2,
      this.y + 10.7,
      {
        align: "center",
      }
    );

    // Evidence label
    const evidenceY =
      this.y +
      13 +
      titleHeight;

    this.font(
      "bold",
      6.2,
      COLORS.slate
    );

    this.doc.text(
      "EVIDENCE",
      this.margin + 28,
      evidenceY
    );

    // Evidence
    this.font(
      "normal",
      7.8,
      COLORS.black
    );

    this.doc.text(
      evidenceLines,
      this.margin + 28,
      evidenceY + 4
    );

    // Confidence badge
    const confidenceLabel =
      `CONFIDENCE • ${confidence.toUpperCase()}`;

    this.font(
      "bold",
      6,
      confidenceStyle.fg
    );

    const confidenceWidth =
      Math.min(
        this.contentWidth - 36,
        this.doc.getTextWidth(
          confidenceLabel
        ) + 8
      );

    this.fill(
      confidenceStyle.bg
    );

    this.doc.roundedRect(
      this.margin + 28,
      this.y + height - 9,
      confidenceWidth,
      5,
      1.5,
      1.5,
      "F"
    );

    this.textColor(
      confidenceStyle.fg
    );

    this.doc.text(
      confidenceLabel,
      this.margin + 32,
      this.y + height - 5.4
    );

    this.y +=
      height + 5;
  }

  // =======================================================
  // QUESTIONS
  // =======================================================

  drawQuestions() {

    const questions =
      extractQuestions(
        this.result
      ).map(
        normalizeQuestion
      );

    this.sectionTitle(
      "Q1–Q17 Evaluation",
      "QA SCORECARD"
    );

    if (!questions.length) {

      this.roundedBox(
        this.margin,
        this.y,
        this.contentWidth,
        18,
        3,
        COLORS.slateLight,
        COLORS.border
      );

      this.font(
        "normal",
        8,
        COLORS.slate
      );

      this.doc.text(
        "No individual QA criteria were returned.",
        this.margin + 6,
        this.y + 11
      );

      this.y += 25;

      return;
    }

    questions.forEach(
      (question, index) => {

        this.drawQuestion(
          question,
          index
        );
      }
    );
  }

  // =======================================================
  // COACHING CARD
  // =======================================================

  drawListCard(
    title,
    subtitle,
    items,
    color,
    background
  ) {

    const values =
      array(items)
        .map(
          (item) =>
            text(item, "")
        )
        .filter(Boolean);

    const safeItems =
      values.length
        ? values
        : ["No items were identified."];

    const calculatedHeights =
      safeItems.map(
        (item) => {

          const lines =
            this.wrap(
              item,
              this.contentWidth - 25,
              8
            );

          return Math.max(
            15,
            lines.length * 3.8 + 9
          );
        }
      );

    const totalHeight =
      14 +
      calculatedHeights.reduce(
        (sum, value) =>
          sum + value + 3,
        0
      );

    if (
      this.y + totalHeight >
      this.pageHeight -
      this.footerHeight -
      4
    ) {
      this.newPage();
    }

    this.roundedBox(
      this.margin,
      this.y,
      this.contentWidth,
      totalHeight,
      4,
      COLORS.white,
      COLORS.border
    );

    this.fill(
      color
    );

    this.doc.roundedRect(
      this.margin,
      this.y,
      4,
      totalHeight,
      3,
      3,
      "F"
    );

    this.font(
      "bold",
      9,
      COLORS.navy
    );

    this.doc.text(
      title,
      this.margin + 9,
      this.y + 8
    );

    this.font(
      "bold",
      6,
      color
    );

    this.doc.text(
      subtitle.toUpperCase(),
      this.margin + 9,
      this.y + 12
    );

    let itemY =
      this.y + 17;

    safeItems.forEach(
      (item, index) => {

        const lines =
          this.wrap(
            item,
            this.contentWidth - 25,
            8
          );

        const itemHeight =
          calculatedHeights[index];

        this.fill(
          background
        );

        this.doc.roundedRect(
          this.margin + 8,
          itemY,
          this.contentWidth - 16,
          itemHeight,
          2.5,
          2.5,
          "F"
        );

        this.fill(
          color
        );

        this.doc.circle(
          this.margin + 14,
          itemY + 6,
          1.5,
          "F"
        );

        this.font(
          "normal",
          8,
          COLORS.black
        );

        this.doc.text(
          lines,
          this.margin + 19,
          itemY + 7
        );

        itemY +=
          itemHeight + 3;
      }
    );

    this.y +=
      totalHeight + 7;
  }

  // =======================================================
  // COACHING
  // =======================================================

  drawCoaching() {

    const feedback =
      getFeedback(
        this.result
      );

    this.sectionTitle(
      "Coaching Insights",
      "AGENT DEVELOPMENT"
    );

    this.drawListCard(
      "Strengths",
      "WHAT WENT WELL",
      feedback?.strengths,
      COLORS.green,
      COLORS.greenLight
    );

    this.drawListCard(
      "Coaching Priorities",
      "DEVELOPMENT AREAS",
      feedback?.coaching,
      COLORS.amber,
      COLORS.amberLight
    );

    this.drawListCard(
      "Opportunities to Improve",
      "OTIs",
      feedback?.otis,
      COLORS.purple,
      COLORS.purpleLight
    );

    const remarks =
      text(
        feedback?.remarks,
        "No final remarks were provided."
      );

    const lines =
      this.wrap(
        remarks,
        this.contentWidth - 14,
        8
      );

    const height =
      Math.max(
        28,
        lines.length * 3.8 + 17
      );

    if (
      this.y + height >
      this.pageHeight -
      this.footerHeight -
      4
    ) {
      this.newPage();
    }

    this.roundedBox(
      this.margin,
      this.y,
      this.contentWidth,
      height,
      4,
      COLORS.purpleLight,
      [221, 214, 254]
    );

    this.font(
      "bold",
      6.5,
      COLORS.purple
    );

    this.doc.text(
      "FINAL REMARKS",
      this.margin + 7,
      this.y + 7
    );

    this.font(
      "normal",
      8,
      COLORS.black
    );

    this.doc.text(
      lines,
      this.margin + 7,
      this.y + 14
    );

    this.y +=
      height + 7;
  }

  // =======================================================
  // AUDIT
  // =======================================================

  drawAudit() {

    const metadata =
      this.result?.metadata ||
      {};

    const verification =
      this.result?.agentVerification ||
      {};

    const rows = [
      [
        "Verification Status",
        metadata?.agentVerificationStatus ||
          verification?.status ||
          "UNKNOWN",
      ],
      [
        "Expected Agent",
        metadata?.expectedAgent ||
          verification?.expectedAgent ||
          "Not available",
      ],
      [
        "Recording Agent",
        metadata?.recordingAgent ||
          verification?.recordingAgent ||
          "Not available",
      ],
      [
        "Recording Confidence",
        metadata?.recordingAgentConfidence ||
          verification?.confidence ||
          "UNDETERMINED",
      ],
      [
        "Reviewer Approved",
        metadata?.reviewerApproved === true ||
        verification?.reviewerApproved === true
          ? "YES"
          : "NO",
      ],
      [
        "Decision",
        metadata?.agentVerificationDecision ||
          "UNKNOWN",
      ],
    ];

    const rowHeight = 11;

    const totalHeight =
      15 +
      rows.length *
      rowHeight;

    if (
      this.y + totalHeight >
      this.pageHeight -
      this.footerHeight -
      4
    ) {
      this.newPage();
    }

    this.sectionTitle(
      "Agent Verification Audit",
      "QUALITY CONTROL"
    );

    rows.forEach(
      ([label, value], index) => {

        const y =
          this.y;

        const bg =
          index % 2 === 0
            ? COLORS.slateLight
            : COLORS.white;

        this.roundedBox(
          this.margin,
          y,
          this.contentWidth,
          rowHeight,
          2,
          bg,
          COLORS.border
        );

        this.font(
          "bold",
          6.3,
          COLORS.slate
        );

        this.doc.text(
          label.toUpperCase(),
          this.margin + 5,
          y + 7
        );

        this.font(
          "bold",
          7.8,
          COLORS.navy
        );

        const valueWidth =
          this.contentWidth - 65;

        const lines =
          this.wrap(
            value,
            valueWidth,
            7.8
          );

        this.doc.text(
          lines.slice(0, 2),
          this.margin + 55,
          y + 7
        );

        this.y +=
          rowHeight;
      }
    );

    this.y += 5;
  }

  // =======================================================
  // BUILD
  // =======================================================

  build() {

    // Footer on page 1
    this.drawFooter();

    // Page 1
    this.drawCoverHeader();

    this.drawMetadata();

    this.drawKPIDashboard();

    this.drawSummary();

    // Page 2+
    this.drawQuestions();

    this.drawCoaching();

    this.drawAudit();

    // Refresh footer for current page
    this.drawFooter();

    return this.doc;
  }
}

// =========================================================
// PUBLIC EXPORT
// =========================================================

export function exportQAReportPDF(
  result = {}
) {

  const pdf =
    new QAPDF(result);

  pdf.build();

  return pdf.doc.output(
    "blob"
  );
}

export default exportQAReportPDF;

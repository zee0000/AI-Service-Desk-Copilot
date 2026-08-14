
import { jsPDF } from "jspdf";

/*
 * ============================================================
 * AI SERVICE DESK COPILOT
 * PROFESSIONAL QA PDF REPORT
 *
 * IMPORTANT:
 * This module is intentionally self-contained.
 * It does NOT modify the QA engine, ServiceNow pipeline,
 * content script, side panel, KB pipeline, or data collection.
 *
 * Layout guarantees:
 * - A4 portrait
 * - Fixed page margins
 * - Dynamic wrapped text
 * - Dynamic box heights
 * - Automatic page breaks
 * - Header/footer on every page
 * - No text is intentionally rendered outside containers
 * ============================================================
 */

const COLORS = {
  navy: [15, 23, 42],
  navy2: [30, 41, 59],

  blue: [37, 99, 235],
  blue2: [59, 130, 246],
  blueSoft: [239, 246, 255],

  cyan: [6, 182, 212],
  cyanSoft: [236, 254, 255],

  green: [22, 163, 74],
  greenSoft: [240, 253, 244],

  red: [220, 38, 38],
  redSoft: [254, 242, 242],

  amber: [217, 119, 6],
  amberSoft: [255, 251, 235],

  purple: [124, 58, 237],
  purpleSoft: [245, 243, 255],

  slate: [71, 85, 105],
  slate2: [100, 116, 139],
  slateSoft: [248, 250, 252],

  border: [226, 232, 240],
  white: [255, 255, 255],
  black: [15, 23, 42],
};

function str(value, fallback = "Not available") {
  if (value === null || value === undefined) {
    return fallback;
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => str(item, ""))
      .filter(Boolean)
      .join(" • ") || fallback;
  }

  if (typeof value === "object") {
    if (value.display_value !== undefined) {
      return str(value.display_value, fallback);
    }

    if (value.value !== undefined) {
      return str(value.value, fallback);
    }

    if (value.text !== undefined) {
      return str(value.text, fallback);
    }

    try {
      return JSON.stringify(value);
    } catch {
      return fallback;
    }
  }

  const result = String(value).trim();

  return result || fallback;
}

function arr(value) {
  return Array.isArray(value) ? value : [];
}

function num(value, fallback = 0) {
  const n = Number(
    typeof value === "string"
      ? value.replace("%", "").trim()
      : value
  );

  return Number.isFinite(n) ? n : fallback;
}

function getOverall(result) {
  return (
    result?.overall ||
    result?.score ||
    result?.overallScore ||
    {}
  );
}

function getFeedback(result) {
  return (
    result?.q17 ||
    result?.feedback ||
    {}
  );
}

function extractQuestions(result) {
  if (Array.isArray(result?.questions)) {
    return result.questions;
  }

  if (Array.isArray(result?.criteria)) {
    return result.criteria;
  }

  const output = [];

  for (let i = 1; i <= 17; i++) {
    const key = `q${i}`;

    const item =
      result?.[key] ??
      result?.answers?.[key] ??
      result?.results?.[key];

    if (item !== undefined) {
      output.push({
        id: i,
        key,
        ...(typeof item === "object"
          ? item
          : { answer: item }),
      });
    }
  }

  return output;
}

function normalizeQuestion(question, index) {
  return {
    id: question?.id ?? index + 1,

    title:
      question?.title ||
      question?.question ||
      question?.name ||
      `QA Criterion ${index + 1}`,

    answer:
      question?.answer ??
      question?.result ??
      question?.value ??
      question?.response ??
      "UNABLE_TO_DETERMINE",

    evidence:
      question?.evidence ||
      question?.reason ||
      question?.explanation ||
      question?.details ||
      "",

    confidence:
      question?.confidence ||
      "UNDETERMINED",
  };
}

function answerTheme(answer) {
  const value = str(answer, "").toUpperCase();

  if (value === "YES") {
    return {
      fg: COLORS.green,
      bg: COLORS.greenSoft,
      label: "PASS",
    };
  }

  if (value === "NO") {
    return {
      fg: COLORS.red,
      bg: COLORS.redSoft,
      label: "FAIL",
    };
  }

  if (
    value === "N/A" ||
    value === "NA"
  ) {
    return {
      fg: COLORS.slate,
      bg: COLORS.slateSoft,
      label: "N/A",
    };
  }

  return {
    fg: COLORS.amber,
    bg: COLORS.amberSoft,
    label: "REVIEW",
  };
}

function scoreFromResult(result) {
  const overall = getOverall(result);

  const candidates = [
    overall?.percentage,
    overall?.percentageScore,
    overall?.scorePercentage,
    overall?.score,
    overall?.value,

    result?.percentage,
    result?.percentageScore,
    result?.overallPercentage,
    result?.overallScore,
    result?.score,

    result?.qaScore,
    result?.finalScore,

    result?.results?.percentage,
    result?.results?.percentageScore,
    result?.results?.overallScore,
    result?.results?.score,

    result?.evaluation?.percentage,
    result?.evaluation?.overallScore,
    result?.evaluation?.score,
  ];

  for (const candidate of candidates) {
    if (
      candidate === null ||
      candidate === undefined ||
      candidate === ""
    ) {
      continue;
    }

    const n = num(candidate, NaN);

    if (Number.isFinite(n)) {
      return n >= 0 && n <= 1 ? n * 100 : n;
    }
  }

  return 0;
}

function normalizeItems(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (typeof item === "string") {
        return item.trim();
      }

      if (item?.text) {
        return str(item.text, "");
      }

      if (item?.description) {
        return str(item.description, "");
      }

      if (item?.content) {
        return str(item.content, "");
      }

      return str(item, "");
    })
    .filter(Boolean);
}

function findCollection(result, names) {
  const sources = [
    result,
    result?.context,
    result?.record,
    result?.incident,
    result?.data,
    result?.context?.data,
  ];

  for (const source of sources) {
    if (!source || typeof source !== "object") {
      continue;
    }

    for (const name of names) {
      const value = source?.[name];

      if (Array.isArray(value) && value.length) {
        return value;
      }
    }
  }

  return [];
}

class QAPDFReport {

  constructor(result) {
    this.result = result || {};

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

    this.margin = 14;

    this.footerHeight = 11;

    this.contentWidth =
      this.pageWidth -
      this.margin * 2;

    this.y = this.margin;

    this.pageNumber = 1;
  }

  setFill(color) {
    this.doc.setFillColor(...color);
  }

  setText(color) {
    const safeColor =
      Array.isArray(color) &&
      color.length >= 3 &&
      color.every(
        (value) =>
          Number.isFinite(Number(value))
      )
        ? color
        : [15, 23, 42];

    this.doc.setTextColor(
      Number(safeColor[0]),
      Number(safeColor[1]),
      Number(safeColor[2])
    );
  }

  setDraw(color) {
    this.doc.setDrawColor(...color);
  }

  font(size, style = "normal") {
    this.doc.setFont(
      "helvetica",
      style
    );

    this.doc.setFontSize(size);
  }

  lineHeight(size) {
    return size * 0.42;
  }

  usableBottom() {
    return (
      this.pageHeight -
      this.margin -
      this.footerHeight
    );
  }

  ensure(height = 10) {
    if (
      this.y + height >
      this.usableBottom()
    ) {
      this.newPage();
    }
  }

  newPage() {
    this.doc.addPage();

    this.pageNumber += 1;

    this.y = this.margin;

    this.drawPageHeader();
  }

  drawPageHeader() {
    this.setFill(COLORS.navy);

    this.doc.rect(
      0,
      0,
      this.pageWidth,
      5,
      "F"
    );

    this.font(7, "bold");

    this.setText(COLORS.slate);

    this.doc.text(
      "AI SERVICE DESK COPILOT",
      this.margin,
      10
    );

    this.font(7, "normal");

    this.setText(COLORS.slate2);

    this.doc.text(
      "CONFIDENTIAL • QA EVALUATION",
      this.pageWidth - this.margin,
      10,
      { align: "right" }
    );

    this.y = 15;
  }

  drawFooter() {
    this.setDraw(COLORS.border);

    this.doc.setLineWidth(0.25);

    this.doc.line(
      this.margin,
      this.pageHeight - 10,
      this.pageWidth - this.margin,
      this.pageHeight - 10
    );

    this.font(7, "normal");

    this.setText(COLORS.slate2);

    this.doc.text(
      "AI Service Desk Copilot • Quality Assurance Report",
      this.margin,
      this.pageHeight - 5.5
    );

    this.doc.text(
      `Page ${this.pageNumber}`,
      this.pageWidth - this.margin,
      this.pageHeight - 5.5,
      { align: "right" }
    );
  }

  writeWrapped(
    value,
    x,
    y,
    width,
    size = 9,
    color = COLORS.black,
    style = "normal"
  ) {
    this.font(size, style);

    this.setText(color);

    const lines =
      this.doc.splitTextToSize(
        str(value),
        Math.max(5, width)
      );

    this.doc.text(
      lines,
      x,
      y
    );

    return {
      lines,
      height:
        Math.max(1, lines.length) *
        this.lineHeight(size),
    };
  }

  wrappedHeight(
    value,
    width,
    size = 9
  ) {
    this.font(size);

    const lines =
      this.doc.splitTextToSize(
        str(value),
        Math.max(5, width)
      );

    return (
      Math.max(1, lines.length) *
      this.lineHeight(size)
    );
  }

  section(title, kicker = "") {
    this.ensure(18);

    if (kicker) {
      this.font(7, "bold");

      this.setText(COLORS.blue);

      this.doc.text(
        kicker.toUpperCase(),
        this.margin,
        this.y
      );

      this.y += 4;
    }

    this.font(15, "bold");

    this.setText(COLORS.navy);

    this.doc.text(
      title,
      this.margin,
      this.y
    );

    this.y += 6;

    this.setDraw(COLORS.border);

    this.doc.setLineWidth(0.35);

    this.doc.line(
      this.margin,
      this.y,
      this.pageWidth - this.margin,
      this.y
    );

    this.y += 7;
  }

  roundedBox(
    x,
    y,
    width,
    height,
    fill = COLORS.white,
    border = COLORS.border,
    radius = 3
  ) {
    this.setFill(fill);

    this.setDraw(border);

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

  badge(
    value,
    x,
    y,
    maxWidth = 30
  ) {
    const theme =
      answerTheme(value);

    const label =
      theme.label;

    this.font(7, "bold");

    const width = Math.min(
      maxWidth,
      Math.max(
        18,
        this.doc.getTextWidth(label) + 8
      )
    );

    this.setFill(theme.bg);

    this.doc.roundedRect(
      x,
      y - 4,
      width,
      7,
      2,
      2,
      "F"
    );

    this.setText(theme.fg);

    this.doc.text(
      label,
      x + width / 2,
      y + 0.8,
      { align: "center" }
    );

    return width;
  }

  drawCover() {
    /*
     * Premium cover block.
     */

    this.setFill(COLORS.navy);

    this.doc.roundedRect(
      this.margin,
      this.y,
      this.contentWidth,
      63,
      6,
      6,
      "F"
    );

    this.setFill(COLORS.blue);

    this.doc.roundedRect(
      this.margin + 7,
      this.y + 8,
      9,
      9,
      2,
      2,
      "F"
    );

    this.font(8, "bold");

    this.setText(COLORS.white);

    this.doc.text(
      "AI",
      this.margin + 11.5,
      this.y + 14.5,
      { align: "center" }
    );

    this.font(21, "bold");

    this.doc.text(
      "CALL QA",
      this.margin + 7,
      this.y + 29
    );

    this.doc.text(
      "EVALUATION REPORT",
      this.margin + 7,
      this.y + 38
    );

    this.font(8.5, "normal");

    this.setText([203, 213, 225]);

    this.doc.text(
      "Enterprise Service Desk Quality & Coaching",
      this.margin + 7,
      this.y + 46
    );

    const score =
      scoreFromResult(this.result);

    this.font(28, "bold");

    this.setText(COLORS.white);

    this.doc.text(
      `${score.toFixed(0)}%`,
      this.pageWidth -
        this.margin -
        8,
      this.y + 27,
      { align: "right" }
    );

    this.font(7.5, "normal");

    this.setText([203, 213, 225]);

    this.doc.text(
      "OVERALL SCORE",
      this.pageWidth -
        this.margin -
        8,
      this.y + 34,
      { align: "right" }
    );

    const metadata =
      this.result?.metadata || {};

    const incident =
      metadata?.ticketNumber ||
      this.result?.ticketNumber ||
      "Incident";

    const agent =
      metadata?.agentName ||
      this.result?.agentName ||
      "Not available";

    this.font(8, "normal");

    this.setText(COLORS.slate);

    this.y += 69;

    this.roundedBox(
      this.margin,
      this.y,
      this.contentWidth,
      25,
      COLORS.slateSoft,
      COLORS.border,
      3
    );

    const col =
      this.contentWidth / 3;

    const items = [
      ["INCIDENT", incident],
      ["AGENT", agent],
      ["EVALUATION", "AI-assisted QA"],
    ];

    items.forEach(
      ([label, value], index) => {
        const x =
          this.margin +
          index * col +
          5;

        this.font(6.5, "bold");

        this.setText(COLORS.slate2);

        this.doc.text(
          label,
          x,
          this.y + 7
        );

        this.font(8.5, "bold");

        this.setText(COLORS.navy);

        const lines =
          this.doc.splitTextToSize(
            str(value),
            col - 10
          );

        this.doc.text(
          lines.slice(0, 2),
          x,
          this.y + 14
        );
      }
    );

    this.y += 33;
  }

  drawScoreOverview() {
    this.section(
      "Performance Overview",
      "EXECUTIVE SNAPSHOT"
    );

    const questions =
      extractQuestions(this.result)
        .map(normalizeQuestion);

    let passed = 0;
    let failed = 0;
    let na = 0;
    let review = 0;

    questions.forEach(
      (q) => {
        const value =
          str(q.answer, "")
            .toUpperCase();

        if (value === "YES") {
          passed++;
        } else if (value === "NO") {
          failed++;
        } else if (
          value === "N/A" ||
          value === "NA"
        ) {
          na++;
        } else {
          review++;
        }
      }
    );

    const score =
      scoreFromResult(this.result);

    const cardWidth =
      (this.contentWidth - 9) / 4;

    const cards = [
      {
        label: "OVERALL",
        value: `${score.toFixed(0)}%`,
        fg: COLORS.blue,
        bg: COLORS.blueSoft,
      },
      {
        label: "PASSED",
        value: String(passed),
        fg: COLORS.green,
        bg: COLORS.greenSoft,
      },
      {
        label: "FAILED",
        value: String(failed),
        fg: COLORS.red,
        bg: COLORS.redSoft,
      },
      {
        label: "REVIEW / N/A",
        value: String(review + na),
        fg: COLORS.amber,
        bg: COLORS.amberSoft,
      },
    ];

    cards.forEach(
      (card, index) => {
        const x =
          this.margin +
          index * (cardWidth + 3);

        this.roundedBox(
          x,
          this.y,
          cardWidth,
          28,
          card.bg,
          card.bg,
          3
        );

        this.font(6.5, "bold");

        this.setText(COLORS.slate);

        this.doc.text(
          card.label,
          x + 5,
          this.y + 7
        );

        this.font(17, "bold");

        this.setText(card.fg);

        this.doc.text(
          card.value,
          x + 5,
          this.y + 19
        );
      }
    );

    this.y += 35;

    /*
     * Horizontal distribution chart.
     */

    const total =
      Math.max(
        1,
        passed +
        failed +
        na +
        review
      );

    this.roundedBox(
      this.margin,
      this.y,
      this.contentWidth,
      45,
      COLORS.white,
      COLORS.border,
      3
    );

    this.font(8, "bold");

    this.setText(COLORS.navy);

    this.doc.text(
      "QA RESULT DISTRIBUTION",
      this.margin + 6,
      this.y + 8
    );

    const chartX =
      this.margin + 6;

    const chartY =
      this.y + 15;

    const chartWidth =
      this.contentWidth - 12;

    const chartHeight = 9;

    const values = [
      [passed, COLORS.green],
      [failed, COLORS.red],
      [na, COLORS.slate],
      [review, COLORS.amber],
    ];

    let offset = chartX;

    values.forEach(
      ([value, color]) => {
        if (!value) {
          return;
        }

        const width =
          chartWidth *
          (value / total);

        this.setFill(color);

        this.doc.rect(
          offset,
          chartY,
          width,
          chartHeight,
          "F"
        );

        offset += width;
      }
    );

    this.font(7, "normal");

    this.setText(COLORS.slate);

    const legend = [
      ["Passed", passed, COLORS.green],
      ["Failed", failed, COLORS.red],
      ["N/A", na, COLORS.slate],
      ["Review", review, COLORS.amber],
    ];

    legend.forEach(
      ([label, value, color], index) => {
        const x =
          chartX +
          index * 39;

        this.setFill(color);

        this.doc.circle(
          x + 1.5,
          this.y + 34,
          1.5,
          "F"
        );

        this.setText(COLORS.slate);

        this.doc.text(
          `${label} ${value}`,
          x + 5,
          this.y + 36
        );
      }
    );

    this.y += 52;

    const summary =
      str(
        getOverall(this.result)?.summary,
        "No executive summary was returned."
      );

    const summaryHeight =
      Math.max(
        28,
        this.wrappedHeight(
          summary,
          this.contentWidth - 12,
          8.5
        ) + 17
      );

    this.ensure(summaryHeight);

    this.roundedBox(
      this.margin,
      this.y,
      this.contentWidth,
      summaryHeight,
      COLORS.purpleSoft,
      COLORS.purpleSoft,
      3
    );

    this.font(7, "bold");

    this.setText(COLORS.purple);

    this.doc.text(
      "EXECUTIVE SUMMARY",
      this.margin + 6,
      this.y + 7
    );

    this.writeWrapped(
      summary,
      this.margin + 6,
      this.y + 14,
      this.contentWidth - 12,
      8.5,
      COLORS.black
    );

    this.y += summaryHeight + 7;
  }

  drawQuestion(question, index) {
    const qNumber =
      question.id || index + 1;

    const title =
      `Q${qNumber}  ${str(
        question.title,
        "QA Criterion"
      )}`;

    const evidence =
      str(
        question.evidence,
        "No evidence provided."
      );

    const answer =
      str(
        question.answer,
        "UNABLE_TO_DETERMINE"
      );

    const confidence =
      str(
        question.confidence,
        "UNDETERMINED"
      );

    /*
     * =====================================================
     * QUESTION CARD — STABLE LAYOUT
     * =====================================================
     *
     * The previous implementation calculated the card
     * height separately from the actual text positions.
     * Long evidence could therefore collide with the
     * confidence line.
     *
     * This version calculates every vertical block first:
     *
     *   Header
     *   Criterion title
     *   Answer badge
     *   Evidence label
     *   Evidence text
     *   Confidence
     *
     * Then the card height is derived from those blocks.
     */

    const leftColumnWidth = 23;

    const innerLeft =
      this.margin + leftColumnWidth + 7;

    /*
     * =====================================================
     * SAFE HORIZONTAL TEXT GRID
     * =====================================================
     *
     * Keep a fixed, generous right-side padding so long
     * evidence text never touches or visually crosses the
     * question-card border.
     */

    const rightPadding = 14;

    const innerRight =
      this.margin +
      this.contentWidth -
      rightPadding;

    const textWidth =
      innerRight - innerLeft;

    const titleWidth =
      Math.max(40, textWidth - 2);

    const evidenceWidth =
      Math.max(40, textWidth);

    const titleLines =
      this.doc.splitTextToSize(
        title,
        titleWidth
      );

    const evidenceLines =
      this.doc.splitTextToSize(
        evidence,
        evidenceWidth
      );

    /*
     * Compact but safe line heights.
     * These values are deliberately kept consistent
     * throughout the question card.
     */

    const titleLineHeight = 4.2;
    const evidenceLineHeight = 3.8;

    const titleHeight =
      Math.max(
        titleLineHeight,
        titleLines.length * titleLineHeight
      );

    const evidenceHeight =
      Math.max(
        evidenceLineHeight,
        evidenceLines.length * evidenceLineHeight
      );

    /*
     * Vertical layout constants.
     */

    const topPadding = 8;
    const titleGap = 3;
    const answerGap = 5;
    const evidenceLabelHeight = 4;
    const evidenceGap = 2;
    const confidenceGap = 5;
    const bottomPadding = 8;

    /*
     * Answer badge dimensions.
     */

    this.font(
      7,
      "bold"
    );

    const answerText =
      answer.toUpperCase();

    const badgeWidth =
      Math.max(
        18,
        Math.min(
          30,
          this.doc.getTextWidth(
            answerText
          ) + 8
        )
      );

    const badgeHeight = 7;

    /*
     * Complete card height.
     */

    const boxHeight =
      topPadding +
      titleHeight +
      titleGap +
      badgeHeight +
      answerGap +
      evidenceLabelHeight +
      evidenceGap +
      evidenceHeight +
      confidenceGap +
      4 +
      bottomPadding;

    /*
     * Make sure the entire card fits before drawing.
     */

    this.ensure(
      Math.min(
        boxHeight,
        85
      )
    );

    const cardY =
      this.y;

    /*
     * =====================================================
     * CARD
     * =====================================================
     */

    this.roundedBox(
      this.margin,
      cardY,
      this.contentWidth,
      boxHeight,
      COLORS.white,
      COLORS.border,
      3
    );

    /*
     * Left answer/status rail.
     */

    const theme =
      answerTheme(answer);

    this.setFill(theme.bg);

    this.doc.roundedRect(
      this.margin,
      cardY,
      leftColumnWidth,
      boxHeight,
      3,
      3,
      "F"
    );

    /*
     * =====================================================
     * QUESTION NUMBER
     * =====================================================
     */

    this.font(
      11,
      "bold"
    );

    this.doc.setTextColor(
      15,
      23,
      42
    );

    this.doc.text(
      `Q${qNumber}`,
      this.margin + 7,
      cardY + 12
    );

    /*
     * Small criterion label.
     */

    this.font(
      6.5,
      "bold"
    );

    this.doc.setTextColor(
      71,
      85,
      105
    );

    this.doc.text(
      "CRITERION",
      this.margin + 6,
      cardY + 18
    );

    /*
     * =====================================================
     * TITLE
     * =====================================================
     */

    let cursorY =
      cardY + topPadding;

    this.font(
      8.5,
      "bold"
    );

    this.doc.setTextColor(
      15,
      23,
      42
    );

    this.doc.text(
      titleLines,
      innerLeft,
      cursorY,
      {
        lineHeightFactor:
          titleLineHeight / 3.5
      }
    );

    cursorY +=
      titleHeight +
      titleGap;

    /*
     * =====================================================
     * ANSWER BADGE
     * =====================================================
     */

    const badgeX =
      innerLeft;

    const badgeY =
      cursorY;

    this.setFill(
      theme.bg
    );

    this.doc.roundedRect(
      badgeX,
      badgeY,
      badgeWidth,
      badgeHeight,
      2.5,
      2.5,
      "F"
    );

    this.font(
      6.5,
      "bold"
    );

    this.doc.setTextColor(
      15,
      23,
      42
    );

    this.doc.text(
      answerText,
      badgeX + badgeWidth / 2,
      badgeY + 4.7,
      {
        align: "center"
      }
    );

    cursorY +=
      badgeHeight +
      answerGap;

    /*
     * =====================================================
     * EVIDENCE LABEL
     * =====================================================
     */

    this.font(
      6.5,
      "bold"
    );

    this.doc.setTextColor(
      124,
      58,
      237
    );

    this.doc.text(
      "EVIDENCE",
      innerLeft,
      cursorY
    );

    cursorY +=
      evidenceLabelHeight +
      evidenceGap;

    /*
     * =====================================================
     * EVIDENCE TEXT
     * =====================================================
     */

    this.font(
      7.5,
      "normal"
    );

    this.doc.setTextColor(
      71,
      85,
      105
    );

    this.doc.text(
      evidenceLines,
      innerLeft,
      cursorY,
      {
        lineHeightFactor:
          evidenceLineHeight / 3.5
      }
    );

    cursorY +=
      evidenceHeight +
      confidenceGap;

    /*
     * =====================================================
     * CONFIDENCE
     * =====================================================
     *
     * Confidence is positioned AFTER the evidence block,
     * never by absolute bottom positioning.
     */

    this.font(
      6.5,
      "bold"
    );

    this.doc.setTextColor(
      71,
      85,
      105
    );

    this.doc.text(
      `CONFIDENCE: ${confidence.toUpperCase()}`,
      innerLeft,
      cursorY
    );

    /*
     * Advance to the next card with a stable gap.
     */

    this.y =
      cardY +
      boxHeight +
      6;
  }

  drawQuestions() {
    const questions =
      extractQuestions(this.result)
        .map(normalizeQuestion);

    this.section(
      "Q1–Q17 Evaluation",
      "QA SCORECARD"
    );

    if (!questions.length) {
      this.roundedBox(
        this.margin,
        this.y,
        this.contentWidth,
        18,
        COLORS.slateSoft,
        COLORS.border,
        3
      );

      this.writeWrapped(
        "No individual QA criteria were returned.",
        this.margin + 6,
        this.y + 11,
        this.contentWidth - 12,
        8,
        COLORS.slate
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

  drawCollectionSection(
    title,
    kicker,
    items,
    accent = COLORS.blue
  ) {
    const values =
      normalizeItems(items);

    if (!values.length) {
      return;
    }

    this.section(
      title,
      kicker
    );

    values.forEach(
      (value, index) => {
        const lines =
          this.doc.splitTextToSize(
            value,
            this.contentWidth - 20
          );

        const height =
          Math.max(
            16,
            lines.length * 3.6 + 10
          );

        this.ensure(
          Math.min(height, 50)
        );

        this.roundedBox(
          this.margin,
          this.y,
          this.contentWidth,
          height,
          COLORS.white,
          COLORS.border,
          3
        );

        this.setFill(accent);

        this.doc.circle(
          this.margin + 7,
          this.y + 7,
          2,
          "F"
        );

        this.font(7, "bold");

        this.setText(COLORS.slate2);

        this.doc.text(
          String(index + 1).padStart(2, "0"),
          this.margin + 12,
          this.y + 8
        );

        this.writeWrapped(
          value,
          this.margin + 21,
          this.y + 7,
          this.contentWidth - 27,
          8,
          COLORS.black
        );

        this.y += height + 4;
      }
    );

    this.y += 2;
  }

  drawEvidence() {
    const context =
      this.result?.context ||
      {};

    const knowledge =
      findCollection(
        this.result,
        [
          "knowledge",
          "knowledgeBase",
          "kb",
          "kbArticles",
          "knowledgeArticles",
        ]
      );

    const workNotes =
      findCollection(
        this.result,
        [
          "workNotes",
          "work_notes",
          "notes",
        ]
      );

    const emails =
      findCollection(
        this.result,
        [
          "emails",
          "emailHistory",
          "email_history",
        ]
      );

    const fieldChanges =
      findCollection(
        this.result,
        [
          "fieldChanges",
          "field_changes",
          "changes",
        ]
      );

    const attachments =
      findCollection(
        this.result,
        [
          "attachments",
          "files",
          "serviceNowAttachments",
        ]
      );

    /*
     * Preserve the evidence data collected by the application.
     */

    this.drawCollectionSection(
      "Knowledge Base Evidence",
      "KNOWLEDGE",
      knowledge,
      COLORS.blue
    );

    this.drawCollectionSection(
      "Work Notes",
      "SERVICE DESK HISTORY",
      workNotes,
      COLORS.cyan
    );

    this.drawCollectionSection(
      "Email History",
      "COMMUNICATIONS",
      emails,
      COLORS.purple
    );

    this.drawCollectionSection(
      "Field Changes",
      "AUDIT HISTORY",
      fieldChanges,
      COLORS.amber
    );

    this.drawCollectionSection(
      "Attachments",
      "SUPPORTING FILES",
      attachments,
      COLORS.green
    );

    void context;
  }

  drawCoaching() {
    const feedback =
      getFeedback(this.result);

    const strengths =
      normalizeItems(
        feedback?.strengths
      );

    const coaching =
      normalizeItems(
        feedback?.coaching
      );

    const otis =
      normalizeItems(
        feedback?.otis ||
        feedback?.OTIs
      );

    const remarks =
      str(
        feedback?.remarks,
        ""
      );

    if (
      !strengths.length &&
      !coaching.length &&
      !otis.length &&
      !remarks
    ) {
      return;
    }

    this.section(
      "Coaching Insights",
      "AGENT DEVELOPMENT"
    );

    const groups = [
      [
        "Strengths",
        strengths,
        COLORS.green,
      ],
      [
        "Coaching Priorities",
        coaching,
        COLORS.amber,
      ],
      [
        "Opportunities to Improve",
        otis,
        COLORS.purple,
      ],
    ];

    groups.forEach(
      ([title, items, accent]) => {
        if (!items.length) {
          return;
        }

        this.font(10, "bold");

        this.setText(accent);

        this.doc.text(
          title,
          this.margin,
          this.y
        );

        this.y += 5;

        items.forEach(
          (item) => {
            const lines =
              this.doc.splitTextToSize(
                item,
                this.contentWidth - 17
              );

            const height =
              Math.max(
                13,
                lines.length * 3.6 + 8
              );

            this.ensure(
              Math.min(height, 45)
            );

            this.roundedBox(
              this.margin,
              this.y,
              this.contentWidth,
              height,
              COLORS.slateSoft,
              COLORS.slateSoft,
              3
            );

            this.setFill(accent);

            this.doc.circle(
              this.margin + 6,
              this.y + 7,
              2,
              "F"
            );

            this.writeWrapped(
              item,
              this.margin + 12,
              this.y + 7,
              this.contentWidth - 18,
              8,
              COLORS.black
            );

            this.y += height + 3;
          }
        );

        this.y += 3;
      }
    );

    if (remarks) {
      const height =
        Math.max(
          25,
          this.wrappedHeight(
            remarks,
            this.contentWidth - 12,
            8.5
          ) + 15
        );

      this.ensure(height);

      this.roundedBox(
        this.margin,
        this.y,
        this.contentWidth,
        height,
        COLORS.purpleSoft,
        COLORS.purpleSoft,
        3
      );

      this.font(7, "bold");

      this.setText(COLORS.purple);

      this.doc.text(
        "FINAL REMARKS",
        this.margin + 6,
        this.y + 7
      );

      this.writeWrapped(
        remarks,
        this.margin + 6,
        this.y + 14,
        this.contentWidth - 12,
        8.5,
        COLORS.black
      );

      this.y += height + 7;
    }
  }

  drawAudit() {
    const metadata =
      this.result?.metadata ||
      {};

    const verification =
      this.result?.agentVerification ||
      {};

    this.section(
      "Agent Verification",
      "QUALITY CONTROL"
    );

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
          verification?.decision ||
          "UNKNOWN",
      ],
    ];

    const rowHeight = 13;

    rows.forEach(
      ([label, value]) => {
        this.ensure(rowHeight + 3);

        this.roundedBox(
          this.margin,
          this.y,
          this.contentWidth,
          rowHeight,
          COLORS.white,
          COLORS.border,
          2
        );

        this.font(6.5, "bold");

        this.setText(COLORS.slate2);

        this.doc.text(
          label.toUpperCase(),
          this.margin + 5,
          this.y + 5
        );

        this.font(8, "normal");

        this.setText(COLORS.navy);

        const valueLines =
          this.doc.splitTextToSize(
            str(value),
            this.contentWidth - 68
          );

        this.doc.text(
          valueLines.slice(0, 2),
          this.margin + 58,
          this.y + 5
        );

        this.y += rowHeight + 3;
      }
    );

    this.y += 3;
  }

  build() {
    /*
     * First page.
     */

    this.drawCover();

    this.drawScoreOverview();

    /*
     * Following sections automatically paginate.
     */

    this.drawQuestions();

    this.drawEvidence();

    this.drawCoaching();

    this.drawAudit();

    /*
     * Footer on every page.
     */

    const totalPages =
      this.doc.getNumberOfPages();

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

export function exportQAReportPDF(
  result = {}
) {
  const report =
    new QAPDFReport(result);

  report.build();

  return report.doc.output("blob");
}

export default exportQAReportPDF;

import { jsPDF } from "jspdf";

// =========================================================
// AI SERVICE DESK COPILOT
// PROFESSIONAL QA EVALUATION PDF
// =========================================================

const COLORS = {
  navy: [15, 23, 42],
  navy2: [30, 41, 59],

  blue: [37, 99, 235],
  blueLight: [239, 246, 255],

  cyan: [6, 182, 212],
  cyanLight: [236, 254, 255],

  green: [22, 163, 74],
  greenLight: [220, 252, 231],

  red: [220, 38, 38],
  redLight: [254, 226, 226],

  amber: [217, 119, 6],
  amberLight: [254, 243, 199],

  purple: [124, 58, 237],
  purpleLight: [245, 243, 255],

  slate: [71, 85, 105],
  slateLight: [248, 250, 252],

  border: [226, 232, 240],

  white: [255, 255, 255],
  black: [15, 23, 42],
};

// =========================================================
// SAFE HELPERS
// =========================================================

function safeText(value, fallback = "Not available") {
  if (value === null || value === undefined) {
    return fallback;
  }

  if (Array.isArray(value)) {
    const result = value
      .map((item) => safeText(item, ""))
      .filter(Boolean)
      .join(" • ");

    return result || fallback;
  }

  if (typeof value === "object") {
    if (value.text !== undefined) {
      return safeText(value.text, fallback);
    }

    if (value.value !== undefined) {
      return safeText(value.value, fallback);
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

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function safeNumber(value, fallback = 0) {
  if (
    typeof value === "string" &&
    value.trim().endsWith("%")
  ) {
    value = value.replace("%", "").trim();
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : fallback;
}

function normalizePercentage(value) {
  let number = safeNumber(value, 0);

  if (number >= 0 && number <= 1) {
    number *= 100;
  }

  return Math.max(0, Math.min(100, number));
}

function getOverall(result) {
  return (
    result?.overall ||
    result?.score ||
    result?.overallScore ||
    result?.results?.overall ||
    {}
  );
}

function getPercentage(result) {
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
      candidate !== undefined &&
      candidate !== null &&
      candidate !== ""
    ) {
      const numeric = safeNumber(candidate, NaN);

      if (Number.isFinite(numeric)) {
        return normalizePercentage(numeric);
      }
    }
  }

  return 0;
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
    const item =
      result?.[`q${i}`] ??
      result?.answers?.[`q${i}`] ??
      result?.results?.[`q${i}`];

    if (item !== undefined) {
      output.push({
        id: i,
        key: `q${i}`,
        ...(typeof item === "object"
          ? item
          : { answer: item }),
      });
    }
  }

  return output;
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
      question?.label ||
      `QA Criterion ${index + 1}`,

    answer,

    evidence:
      question?.evidence ||
      question?.reason ||
      question?.explanation ||
      question?.details ||
      question?.comment ||
      "",

    confidence:
      question?.confidence ||
      "UNDETERMINED",
  };
}

function getFeedback(result) {
  return (
    result?.q17 ||
    result?.feedback ||
    result?.coaching ||
    {}
  );
}

function answerColors(answer) {
  const value =
    safeText(answer, "")
      .toUpperCase()
      .replace(/[\s-]+/g, "_");

  if (value === "YES" || value === "PASS") {
    return {
      bg: COLORS.greenLight,
      fg: COLORS.green,
    };
  }

  if (value === "NO" || value === "FAIL") {
    return {
      bg: COLORS.redLight,
      fg: COLORS.red,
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
    };
  }

  if (
    value.includes("UNABLE") ||
    value.includes("UNDETERMINED")
  ) {
    return {
      bg: COLORS.amberLight,
      fg: COLORS.amber,
    };
  }

  return {
    bg: COLORS.blueLight,
    fg: COLORS.blue,
  };
}

function performanceColor(score) {
  if (score >= 90) {
    return {
      fg: COLORS.green,
      bg: COLORS.greenLight,
      label: "EXCELLENT",
    };
  }

  if (score >= 80) {
    return {
      fg: COLORS.blue,
      bg: COLORS.blueLight,
      label: "STRONG",
    };
  }

  if (score >= 70) {
    return {
      fg: COLORS.cyan,
      bg: COLORS.cyanLight,
      label: "MEETS EXPECTATIONS",
    };
  }

  if (score >= 60) {
    return {
      fg: COLORS.amber,
      bg: COLORS.amberLight,
      label: "NEEDS IMPROVEMENT",
    };
  }

  return {
    fg: COLORS.red,
    bg: COLORS.redLight,
    label: "COACHING REQUIRED",
  };
}

// =========================================================
// PDF CLASS
// =========================================================

class QAPDF {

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

    this.contentWidth =
      this.pageWidth -
      this.margin * 2;

    this.y = this.margin;

    this.pageNumber = 1;
  }

  // =======================================================
  // COLOR HELPERS
  // =======================================================

  fill(color = COLORS.white) {

    const safe =
      Array.isArray(color) && color.length >= 3
        ? color
        : COLORS.white;

    this.doc.setFillColor(
      safe[0],
      safe[1],
      safe[2]
    );
  }

  textColor(color = COLORS.black) {

    const safe =
      Array.isArray(color) && color.length >= 3
        ? color
        : COLORS.black;

    this.doc.setTextColor(
      safe[0],
      safe[1],
      safe[2]
    );
  }

  drawColor(color = COLORS.border) {

    const safe =
      Array.isArray(color) && color.length >= 3
        ? color
        : COLORS.border;

    this.doc.setDrawColor(
      safe[0],
      safe[1],
      safe[2]
    );
  }

  // =======================================================
  // PAGE MANAGEMENT
  // =======================================================

  checkPage(requiredHeight = 15) {

    if (
      this.y + requiredHeight >
      this.pageHeight - 17
    ) {
      this.addPage();
    }
  }

  addPage() {

    this.doc.addPage();

    this.pageNumber += 1;

    this.y = this.margin;

    this.drawFooter();
  }

  drawFooter() {

    const oldY = this.y;

    this.doc.setFont(
      "helvetica",
      "normal"
    );

    this.doc.setFontSize(7);

    this.textColor(COLORS.slate);

    this.doc.text(
      "AI Service Desk Copilot • Call Quality Evaluation",
      this.margin,
      this.pageHeight - 7
    );

    this.doc.text(
      `Page ${this.pageNumber}`,
      this.pageWidth - this.margin,
      this.pageHeight - 7,
      {
        align: "right",
      }
    );

    this.y = oldY;
  }

  // =======================================================
  // WRAPPED TEXT
  // =======================================================

  wrappedText(
    value,
    x,
    y,
    width,
    fontSize = 9,
    color = COLORS.black,
    style = "normal"
  ) {

    this.doc.setFont(
      "helvetica",
      style
    );

    this.doc.setFontSize(fontSize);

    this.textColor(color);

    const lines =
      this.doc.splitTextToSize(
        safeText(value),
        Math.max(10, width)
      );

    this.doc.text(
      lines,
      x,
      y
    );

    return {
      lines,
      height:
        Math.max(
          1,
          lines.length
        ) *
        (fontSize * 0.43),
    };
  }

  // =======================================================
  // SECTION HEADER
  // =======================================================

  section(title, kicker = "") {

    this.checkPage(18);

    if (kicker) {

      this.doc.setFont(
        "helvetica",
        "bold"
      );

      this.doc.setFontSize(7);

      this.textColor(COLORS.blue);

      this.doc.text(
        kicker.toUpperCase(),
        this.margin,
        this.y
      );

      this.y += 4;
    }

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(15);

    this.textColor(COLORS.navy);

    this.doc.text(
      title,
      this.margin,
      this.y
    );

    this.y += 6;

    this.drawColor(COLORS.border);

    this.doc.setLineWidth(0.35);

    this.doc.line(
      this.margin,
      this.y,
      this.pageWidth - this.margin,
      this.y
    );

    this.y += 7;
  }

  // =======================================================
  // BADGE
  // =======================================================

  badge(value, x, y) {

    const colors =
      answerColors(value);

    const label =
      safeText(
        value,
        "—"
      ).toUpperCase();

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(7);

    const width =
      Math.max(
        18,
        this.doc.getTextWidth(label) + 8
      );

    this.fill(colors.bg);

    this.doc.roundedRect(
      x,
      y - 4,
      width,
      6.5,
      2,
      2,
      "F"
    );

    this.textColor(colors.fg);

    this.doc.text(
      label,
      x + width / 2,
      y + 0.5,
      {
        align: "center",
      }
    );

    return width;
  }

  // =======================================================
  // COVER / HERO
  // =======================================================

  drawHero() {

    const score =
      getPercentage(this.result);

    const performance =
      performanceColor(score);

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
    this.fill(performance.fg);

    this.doc.roundedRect(
      this.margin,
      this.y,
      5,
      height,
      5,
      5,
      "F"
    );

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(20);

    this.textColor(COLORS.white);

    this.doc.text(
      "AI CALL QA",
      this.margin + 11,
      this.y + 13
    );

    this.doc.setFont(
      "helvetica",
      "normal"
    );

    this.doc.setFontSize(8.5);

    this.textColor([
      203,
      213,
      225,
    ]);

    this.doc.text(
      "Enterprise Service Desk Quality Evaluation",
      this.margin + 11,
      this.y + 20
    );

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(27);

    this.textColor(performance.fg);

    this.doc.text(
      `${score.toFixed(0)}%`,
      this.pageWidth -
        this.margin -
        9,
      this.y + 17,
      {
        align: "right",
      }
    );

    this.doc.setFontSize(7);

    this.textColor([
      203,
      213,
      225,
    ]);

    this.doc.text(
      performance.label,
      this.pageWidth -
        this.margin -
        9,
      this.y + 25,
      {
        align: "right",
      }
    );

    // Score progress bar
    const barX =
      this.margin + 11;

    const barY =
      this.y + 31;

    const barWidth =
      this.contentWidth - 22;

    this.fill([
      51,
      65,
      85,
    ]);

    this.doc.roundedRect(
      barX,
      barY,
      barWidth,
      4,
      2,
      2,
      "F"
    );

    this.fill(performance.fg);

    this.doc.roundedRect(
      barX,
      barY,
      Math.max(
        2,
        barWidth * (score / 100)
      ),
      4,
      2,
      2,
      "F"
    );

    this.y += height + 9;
  }

  // =======================================================
  // METADATA
  // =======================================================

  drawMetadata() {

    const metadata =
      this.result?.metadata || {};

    const verification =
      this.result?.agentVerification || {};

    const rows = [
      [
        "INCIDENT",
        metadata?.ticketNumber ||
          this.result?.ticketNumber ||
          "Not available",
      ],
      [
        "AGENT",
        metadata?.agentName ||
          this.result?.agentName ||
          "Not available",
      ],
      [
        "RECORDING AGENT",
        metadata?.recordingAgent ||
          verification?.recordingAgent ||
          "Not available",
      ],
      [
        "VERIFICATION",
        metadata?.agentVerificationStatus ||
          verification?.status ||
          "UNKNOWN",
      ],
      [
        "DECISION",
        metadata?.agentVerificationDecision ||
          "UNKNOWN",
      ],
      [
        "EVALUATION DATE",
        new Date().toLocaleString(),
      ],
    ];

    this.section(
      "Evaluation Overview",
      "QA RECORD"
    );

    const gap = 4;

    const cardWidth =
      (this.contentWidth - gap) / 2;

    const cardHeight = 18;

    rows.forEach(
      ([label, value], index) => {

        if (index % 2 === 0) {
          this.checkPage(
            cardHeight * 2 + 8
          );
        }

        const column =
          index % 2;

        const x =
          this.margin +
          column *
            (cardWidth + gap);

        const row =
          Math.floor(index / 2);

        const y =
          this.y +
          row *
            (cardHeight + gap);

        this.fill(
          index % 2 === 0
            ? COLORS.blueLight
            : COLORS.slateLight
        );

        this.drawColor(
          COLORS.border
        );

        this.doc.roundedRect(
          x,
          y,
          cardWidth,
          cardHeight,
          3,
          3,
          "FD"
        );

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(6.5);

        this.textColor(
          COLORS.slate
        );

        this.doc.text(
          safeText(label).toUpperCase(),
          x + 4,
          y + 5
        );

        this.doc.setFont(
          "helvetica",
          "normal"
        );

        this.doc.setFontSize(8);

        this.textColor(
          COLORS.navy
        );

        const valueText =
          safeText(value);

        const valueLines =
          this.doc.splitTextToSize(
            valueText,
            cardWidth - 8
          );

        this.doc.text(
          valueLines.slice(0, 2),
          x + 4,
          y + 11
        );

        if (
          index % 2 === 1 ||
          index === rows.length - 1
        ) {
          // handled after row
        }
      }
    );

    this.y +=
      Math.ceil(rows.length / 2) *
      (cardHeight + gap);

    this.y += 5;
  }

  // =======================================================
  // SCORE DASHBOARD
  // =======================================================

  drawScoreDashboard() {

    const questions =
      extractQuestions(
        this.result
      ).map(normalizeQuestion);

    let passed = 0;
    let failed = 0;
    let na = 0;
    let undetermined = 0;

    questions.forEach(
      (question) => {

        const answer =
          safeText(
            question.answer,
            ""
          )
            .toUpperCase()
            .replace(/[\s-]+/g, "_");

        if (
          answer === "YES" ||
          answer === "PASS"
        ) {
          passed += 1;
        } else if (
          answer === "NO" ||
          answer === "FAIL"
        ) {
          failed += 1;
        } else if (
          answer === "N/A" ||
          answer === "NA" ||
          answer === "NOT_APPLICABLE"
        ) {
          na += 1;
        } else {
          undetermined += 1;
        }
      }
    );

    const score =
      getPercentage(this.result);

    this.section(
      "Performance Dashboard",
      "OVERALL PERFORMANCE"
    );

    const cards = [
      {
        label: "OVERALL SCORE",
        value: `${score.toFixed(0)}%`,
        bg: COLORS.blueLight,
        fg: COLORS.blue,
      },
      {
        label: "PASSED",
        value: String(passed),
        bg: COLORS.greenLight,
        fg: COLORS.green,
      },
      {
        label: "FAILED",
        value: String(failed),
        bg: COLORS.redLight,
        fg: COLORS.red,
      },
      {
        label: "N/A",
        value: String(na),
        bg: COLORS.slateLight,
        fg: COLORS.slate,
      },
    ];

    const gap = 3;

    const cardWidth =
      (this.contentWidth -
        gap * 3) / 4;

    const cardHeight = 27;

    cards.forEach(
      (card, index) => {

        const x =
          this.margin +
          index *
            (cardWidth + gap);

        this.fill(card.bg);

        this.doc.roundedRect(
          x,
          this.y,
          cardWidth,
          cardHeight,
          3,
          3,
          "F"
        );

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(6.5);

        this.textColor(
          COLORS.slate
        );

        this.doc.text(
          card.label,
          x + 4,
          this.y + 6
        );

        this.doc.setFontSize(17);

        this.textColor(
          card.fg
        );

        this.doc.text(
          card.value,
          x + 4,
          this.y + 19
        );
      }
    );

    this.y += cardHeight + 7;

    // Distribution chart
    const total =
      Math.max(
        1,
        passed +
        failed +
        na +
        undetermined
      );

    const chart = [
      {
        label: "Passed",
        value: passed,
        color: COLORS.green,
      },
      {
        label: "Failed",
        value: failed,
        color: COLORS.red,
      },
      {
        label: "N/A",
        value: na,
        color: COLORS.slate,
      },
      {
        label: "Undetermined",
        value: undetermined,
        color: COLORS.amber,
      },
    ];

    this.fill(
      COLORS.white
    );

    this.drawColor(
      COLORS.border
    );

    this.doc.roundedRect(
      this.margin,
      this.y,
      this.contentWidth,
      48,
      4,
      4,
      "FD"
    );

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(8);

    this.textColor(
      COLORS.navy
    );

    this.doc.text(
      "CRITERIA DISTRIBUTION",
      this.margin + 6,
      this.y + 8
    );

    // Horizontal stacked bar
    const barX =
      this.margin + 6;

    const barY =
      this.y + 13;

    const barWidth =
      this.contentWidth - 12;

    const barHeight = 8;

    let offset = 0;

    chart.forEach(
      (item) => {

        const width =
          barWidth *
          (item.value / total);

        if (width <= 0) {
          return;
        }

        this.fill(
          item.color
        );

        this.doc.rect(
          barX + offset,
          barY,
          width,
          barHeight,
          "F"
        );

        offset += width;
      }
    );

    // Legend
    chart.forEach(
      (item, index) => {

        const col =
          index % 2;

        const row =
          Math.floor(index / 2);

        const x =
          this.margin +
          7 +
          col *
            (this.contentWidth / 2);

        const y =
          this.y +
          28 +
          row * 8;

        this.fill(
          item.color
        );

        this.doc.circle(
          x + 2,
          y - 1.5,
          1.7,
          "F"
        );

        this.doc.setFont(
          "helvetica",
          "normal"
        );

        this.doc.setFontSize(7.5);

        this.textColor(
          COLORS.slate
        );

        const percent =
          (
            item.value /
            total *
            100
          ).toFixed(0);

        this.doc.text(
          `${item.label} • ${item.value} (${percent}%)`,
          x + 6,
          y
        );
      }
    );

    this.y += 55;

    // Executive summary
    const overall =
      getOverall(this.result);

    const summary =
      safeText(
        overall?.summary ||
        this.result?.summary,
        "No executive summary was returned by the AI evaluator."
      );

    const lines =
      this.doc.splitTextToSize(
        summary,
        this.contentWidth - 12
      );

    const height =
      Math.max(
        24,
        lines.length * 4.1 + 14
      );

    this.checkPage(
      height + 4
    );

    this.fill(
      COLORS.purpleLight
    );

    this.doc.roundedRect(
      this.margin,
      this.y,
      this.contentWidth,
      height,
      4,
      4,
      "F"
    );

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(7);

    this.textColor(
      COLORS.purple
    );

    this.doc.text(
      "EXECUTIVE SUMMARY",
      this.margin + 6,
      this.y + 7
    );

    this.wrappedText(
      summary,
      this.margin + 6,
      this.y + 13,
      this.contentWidth - 12,
      8.5,
      COLORS.black,
      "normal"
    );

    this.y +=
      height + 7;
  }

  // =======================================================
  // QUESTION CARD
  // =======================================================

  drawQuestion(question, index) {

    const answer =
      safeText(
        question.answer,
        "UNABLE_TO_DETERMINE"
      );

    const colors =
      answerColors(answer);

    const title =
      `Q${question.id || index + 1} • ${safeText(
        question.title,
        "QA Criterion"
      )}`;

    const evidence =
      safeText(
        question.evidence,
        "No evidence provided."
      );

    const confidence =
      safeText(
        question.confidence,
        "UNDETERMINED"
      );

    const leftWidth = 22;

    const rightWidth =
      this.contentWidth -
      leftWidth -
      12;

    const titleLines =
      this.doc.splitTextToSize(
        title,
        rightWidth - 28
      );

    const evidenceLines =
      this.doc.splitTextToSize(
        evidence,
        rightWidth
      );

    const titleHeight =
      Math.max(
        4.5,
        titleLines.length * 4
      );

    const evidenceHeight =
      Math.max(
        8,
        evidenceLines.length * 3.6
      );

    const height =
      Math.max(
        31,
        11 +
        titleHeight +
        evidenceHeight +
        10
      );

    // If one question is too large for the remaining
    // page, start it on the next page.
    this.checkPage(
      Math.min(
        height + 4,
        70
      )
    );

    this.fill(
      COLORS.white
    );

    this.drawColor(
      COLORS.border
    );

    this.doc.roundedRect(
      this.margin,
      this.y,
      this.contentWidth,
      height,
      3.5,
      3.5,
      "FD"
    );

    // Left status rail
    this.fill(
      colors.bg
    );

    this.doc.roundedRect(
      this.margin,
      this.y,
      leftWidth,
      height,
      3.5,
      3.5,
      "F"
    );

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(12);

    this.textColor(
      colors.fg
    );

    this.doc.text(
      `Q${question.id || index + 1}`,
      this.margin +
        leftWidth / 2,
      this.y + 11,
      {
        align: "center",
      }
    );

    this.doc.setFontSize(6.5);

    this.doc.text(
      safeText(
        answer,
        "—"
      ).toUpperCase(),
      this.margin +
        leftWidth / 2,
      this.y + 18,
      {
        align: "center",
      }
    );

    // Main title
    const contentX =
      this.margin +
      leftWidth +
      6;

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(8.5);

    this.textColor(
      COLORS.navy
    );

    this.doc.text(
      titleLines,
      contentX,
      this.y + 7
    );

    // Answer badge
    this.badge(
      answer,
      this.pageWidth -
        this.margin -
        30,
      this.y + 7
    );

    // Evidence label
    const evidenceLabelY =
      this.y +
      8 +
      titleHeight;

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(6.5);

    this.textColor(
      COLORS.slate
    );

    this.doc.text(
      "EVIDENCE",
      contentX,
      evidenceLabelY
    );

    // Evidence text
    this.wrappedText(
      evidence,
      contentX,
      evidenceLabelY + 5,
      rightWidth,
      7.5,
      COLORS.black,
      "normal"
    );

    // Confidence
    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(6.5);

    this.textColor(
      COLORS.slate
    );

    this.doc.text(
      `CONFIDENCE • ${confidence.toUpperCase()}`,
      contentX,
      this.y + height - 5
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
      ).map(normalizeQuestion);

    this.section(
      "Q1–Q17 Evaluation",
      "QA SCORECARD"
    );

    if (!questions.length) {

      this.fill(
        COLORS.slateLight
      );

      this.doc.roundedRect(
        this.margin,
        this.y,
        this.contentWidth,
        18,
        3,
        3,
        "F"
      );

      this.doc.setFont(
        "helvetica",
        "normal"
      );

      this.doc.setFontSize(8.5);

      this.textColor(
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
  // COACHING
  // =======================================================

  drawCoaching() {

    const feedback =
      getFeedback(this.result);

    const strengths =
      safeArray(
        feedback?.strengths
      );

    const coaching =
      safeArray(
        feedback?.coaching
      );

    const otis =
      safeArray(
        feedback?.otis ||
        feedback?.OTIs
      );

    const remarks =
      safeText(
        feedback?.remarks ||
        feedback?.finalRemarks,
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

    const blocks = [
      {
        title: "Strengths",
        items: strengths,
        color: COLORS.green,
        bg: COLORS.greenLight,
      },
      {
        title: "Coaching Priorities",
        items: coaching,
        color: COLORS.amber,
        bg: COLORS.amberLight,
      },
      {
        title: "Opportunities to Improve",
        items: otis,
        color: COLORS.purple,
        bg: COLORS.purpleLight,
      },
    ];

    blocks.forEach(
      (block) => {

        if (!block.items.length) {
          return;
        }

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(9);

        this.textColor(
          block.color
        );

        this.doc.text(
          block.title,
          this.margin,
          this.y
        );

        this.y += 5;

        block.items
          .slice(0, 8)
          .forEach(
            (item) => {

              const value =
                safeText(item);

              const lines =
                this.doc.splitTextToSize(
                  value,
                  this.contentWidth - 16
                );

              const height =
                Math.max(
                  13,
                  lines.length * 3.8 + 8
                );

              this.checkPage(
                height + 3
              );

              this.fill(
                block.bg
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

              this.fill(
                block.color
              );

              this.doc.circle(
                this.margin + 6,
                this.y + 6,
                2,
                "F"
              );

              this.wrappedText(
                value,
                this.margin + 12,
                this.y + 7,
                this.contentWidth - 18,
                8,
                COLORS.black,
                "normal"
              );

              this.y +=
                height + 3;
            }
          );

        this.y += 3;
      }
    );

    if (remarks) {

      this.checkPage(30);

      this.fill(
        COLORS.purpleLight
      );

      const lines =
        this.doc.splitTextToSize(
          remarks,
          this.contentWidth - 12
        );

      const height =
        Math.max(
          23,
          lines.length * 4 + 13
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
        "bold"
      );

      this.doc.setFontSize(7);

      this.textColor(
        COLORS.purple
      );

      this.doc.text(
        "FINAL REMARKS",
        this.margin + 6,
        this.y + 7
      );

      this.wrappedText(
        remarks,
        this.margin + 6,
        this.y + 13,
        this.contentWidth - 12,
        8,
        COLORS.black,
        "normal"
      );

      this.y +=
        height + 7;
    }
  }

  // =======================================================
  // AUDIT TRAIL
  // =======================================================

  drawAuditTrail() {

    const metadata =
      this.result?.metadata || {};

    const verification =
      this.result?.agentVerification || {};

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

    this.section(
      "Agent Verification Audit",
      "QUALITY CONTROL"
    );

    rows.forEach(
      ([label, value]) => {

        const valueText =
          safeText(value);

        const valueLines =
          this.doc.splitTextToSize(
            valueText,
            this.contentWidth - 62
          );

        const height =
          Math.max(
            12,
            valueLines.length * 3.8 + 7
          );

        this.checkPage(
          height + 3
        );

        this.fill(
          COLORS.slateLight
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

        this.doc.setFontSize(6.5);

        this.textColor(
          COLORS.slate
        );

        this.doc.text(
          safeText(label).toUpperCase(),
          this.margin + 5,
          this.y + 5
        );

        this.wrappedText(
          valueText,
          this.margin + 55,
          this.y + 5,
          this.contentWidth - 60,
          8,
          COLORS.navy,
          "normal"
        );

        this.y +=
          height + 3;
      }
    );
  }

  // =======================================================
  // BUILD
  // =======================================================

  build() {

    this.drawHero();

    this.drawMetadata();

    this.drawScoreDashboard();

    this.drawQuestions();

    this.drawCoaching();

    this.drawAuditTrail();

    this.drawFooter();

    return this.doc;
  }
}

// =========================================================
// PUBLIC EXPORT
// =========================================================

export function exportQAReportPDF(result = {}) {

  const pdf =
    new QAPDF(result);

  pdf.build();

  return pdf.doc.output("blob");
}

export default exportQAReportPDF;

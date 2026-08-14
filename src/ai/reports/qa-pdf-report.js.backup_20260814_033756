import { jsPDF } from "jspdf";

const COLORS = {
  navy: [15, 23, 42],
  blue: [37, 99, 235],
  blueLight: [239, 246, 255],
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

function text(value, fallback = "Not available") {
  if (value === null || value === undefined) return fallback;

  if (Array.isArray(value)) {
    return value
      .map((item) => text(item, ""))
      .filter(Boolean)
      .join(" • ") || fallback;
  }

  const result = String(value).trim();

  return result || fallback;
}

function array(value) {
  return Array.isArray(value) ? value : [];
}

function answerColor(answer) {
  const value = text(answer, "").toUpperCase();

  if (value === "YES") {
    return {
      bg: COLORS.greenLight,
      fg: COLORS.green,
    };
  }

  if (value === "NO") {
    return {
      bg: COLORS.redLight,
      fg: COLORS.red,
    };
  }

  if (value === "N/A" || value === "NA") {
    return {
      bg: COLORS.slateLight,
      fg: COLORS.slate,
    };
  }

  if (
    value === "UNABLE_TO_DETERMINE" ||
    value === "UNDETERMINED"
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

function safeNumber(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : fallback;
}

function extractQuestions(result) {
  if (Array.isArray(result?.questions)) {
    return result.questions;
  }

  if (Array.isArray(result?.criteria)) {
    return result.criteria;
  }

  const questions = [];

  for (let i = 1; i <= 17; i++) {
    const item =
      result?.[`q${i}`] ||
      result?.answers?.[`q${i}`] ||
      result?.results?.[`q${i}`];

    if (item !== undefined) {
      questions.push({
        id: i,
        key: `q${i}`,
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
      "",

    confidence:
      question?.confidence ||
      "UNDETERMINED",
  };
}

function getQ17(result) {
  return (
    result?.q17 ||
    result?.feedback ||
    {}
  );
}

function getOverall(result) {
  return (
    result?.overall ||
    result?.score ||
    result?.overallScore ||
    {}
  );
}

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

    this.margin = 15;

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
    this.doc.setTextColor(...color);
  }

  setDraw(color) {
    this.doc.setDrawColor(...color);
  }

  checkPage(height = 12) {
    if (
      this.y + height >
      this.pageHeight - 18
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
    const savedY = this.y;

    this.doc.setFont(
      "helvetica",
      "normal"
    );

    this.doc.setFontSize(7);

    this.setText(COLORS.slate);

    this.doc.text(
      "AI Service Desk Copilot • QA Evaluation Report",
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

  textBlock(
    value,
    x,
    y,
    width,
    fontSize = 9,
    color = COLORS.black,
    font = "normal"
  ) {
    this.doc.setFont(
      "helvetica",
      font
    );

    this.doc.setFontSize(fontSize);

    this.setText(color);

    const lines =
      this.doc.splitTextToSize(
        text(value),
        width
      );

    this.doc.text(
      lines,
      x,
      y
    );

    return lines.length *
      (fontSize * 0.42);
  }

  heading(title, kicker = "") {
    this.checkPage(18);

    if (kicker) {
      this.doc.setFont(
        "helvetica",
        "bold"
      );

      this.doc.setFontSize(7);

      this.setText(COLORS.blue);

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

    this.setText(COLORS.navy);

    this.doc.text(
      title,
      this.margin,
      this.y
    );

    this.y += 7;

    this.setDraw(COLORS.border);

    this.doc.setLineWidth(0.3);

    this.doc.line(
      this.margin,
      this.y,
      this.pageWidth - this.margin,
      this.y
    );

    this.y += 7;
  }

  badge(value, x, y) {
    const colors =
      answerColor(value);

    const label =
      text(value, "—").toUpperCase();

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(8);

    const width =
      Math.max(
        20,
        this.doc.getTextWidth(label) + 9
      );

    this.setFill(colors.bg);

    this.doc.roundedRect(
      x,
      y - 4.5,
      width,
      7,
      2,
      2,
      "F"
    );

    this.setText(colors.fg);

    this.doc.text(
      label,
      x + width / 2,
      y,
      {
        align: "center",
      }
    );

    return width;
  }

  drawHeader() {
    const height = 42;

    this.setFill(COLORS.navy);

    this.doc.roundedRect(
      this.margin,
      this.y,
      this.contentWidth,
      height,
      5,
      5,
      "F"
    );

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(21);

    this.setText(COLORS.white);

    this.doc.text(
      "AI CALL QA EVALUATION",
      this.margin + 8,
      this.y + 12
    );

    this.doc.setFont(
      "helvetica",
      "normal"
    );

    this.doc.setFontSize(9);

    this.setText([
      203,
      213,
      225,
    ]);

    this.doc.text(
      "Enterprise Service Desk Quality & Coaching Report",
      this.margin + 8,
      this.y + 19
    );

    const overall =
      getOverall(this.result);

    const percentage =
      safeNumber(
        overall?.percentage ??
        this.result?.percentage ??
        this.result?.score,
        0
      );

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(22);

    this.setText(COLORS.white);

    this.doc.text(
      `${percentage.toFixed(0)}%`,
      this.pageWidth - this.margin - 8,
      this.y + 15,
      {
        align: "right",
      }
    );

    this.doc.setFontSize(8);

    this.setText([
      203,
      213,
      225,
    ]);

    this.doc.text(
      text(
        overall?.rating,
        "Evaluation Complete"
      ),
      this.pageWidth - this.margin - 8,
      this.y + 23,
      {
        align: "right",
      }
    );

    this.y += height + 9;
  }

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

    this.heading(
      "Evaluation Details",
      "QA RECORD"
    );

    const rows = [
      ["Incident", incident],
      ["Assigned Agent", agent],
      ["Recording Agent", recordingAgent],
      ["Verification", verification],
      ["Reviewer Decision", decision],
      [
        "Evaluation Date",
        new Date().toLocaleString(),
      ],
    ];

    const colWidth =
      this.contentWidth / 2;

    rows.forEach(
      ([label, value], index) => {
        const column =
          index % 2;

        const row =
          Math.floor(index / 2);

        const x =
          this.margin +
          column * colWidth;

        const y =
          this.y +
          row * 16;

        this.setFill(
          index % 2
            ? COLORS.slateLight
            : COLORS.blueLight
        );

        this.doc.roundedRect(
          x,
          y,
          colWidth - 3,
          13,
          2,
          2,
          "F"
        );

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(7);

        this.setText(COLORS.slate);

        this.doc.text(
          label.toUpperCase(),
          x + 4,
          y + 4
        );

        this.doc.setFont(
          "helvetica",
          "normal"
        );

        this.doc.setFontSize(9);

        this.setText(COLORS.navy);

        this.doc.text(
          text(value),
          x + 4,
          y + 9
        );
      }
    );

    this.y +=
      Math.ceil(rows.length / 2) * 16 +
      5;
  }

  drawScoreDashboard() {
    const overall =
      getOverall(this.result);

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
          ).toUpperCase();

        if (value === "YES") passed += 1;
        else if (value === "NO") failed += 1;
        else if (
          value === "N/A" ||
          value === "NA"
        ) na += 1;
        else undetermined += 1;
      }
    );

    const percentage =
      safeNumber(
        overall?.percentage ??
        this.result?.percentage ??
        this.result?.score,
        0
      );

    this.heading(
      "Performance Dashboard",
      "OVERALL PERFORMANCE"
    );

    const cards = [
      {
        label: "OVERALL SCORE",
        value: `${percentage.toFixed(0)}%`,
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

    const width =
      this.contentWidth / 4 - 3;

    cards.forEach(
      (card, index) => {
        const x =
          this.margin +
          index * (width + 4);

        this.setFill(card.bg);

        this.doc.roundedRect(
          x,
          this.y,
          width,
          25,
          3,
          3,
          "F"
        );

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(7);

        this.setText(COLORS.slate);

        this.doc.text(
          card.label,
          x + 4,
          this.y + 6
        );

        this.doc.setFontSize(17);

        this.setText(card.fg);

        this.doc.text(
          card.value,
          x + 4,
          this.y + 17
        );
      }
    );

    this.y += 32;

    const summary =
      text(
        overall?.summary,
        "No executive summary was returned."
      );

    this.setFill(COLORS.slateLight);

    const summaryLines =
      this.doc.splitTextToSize(
        summary,
        this.contentWidth - 10
      );

    const height =
      Math.max(
        20,
        summaryLines.length * 4.2 + 12
      );

    this.checkPage(height + 3);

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

    this.doc.setFontSize(8);

    this.setText(COLORS.purple);

    this.doc.text(
      "EXECUTIVE SUMMARY",
      this.margin + 5,
      this.y + 6
    );

    this.doc.setFont(
      "helvetica",
      "normal"
    );

    this.doc.setFontSize(9);

    this.setText(COLORS.black);

    this.doc.text(
      summaryLines,
      this.margin + 5,
      this.y + 12
    );

    this.y += height + 7;
  }

  drawQuestion(question, index) {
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

    const confidence =
      text(
        question.confidence,
        "UNDETERMINED"
      );

    const answer =
      text(
        question.answer,
        "UNABLE_TO_DETERMINE"
      );

    const titleLines =
      this.doc.splitTextToSize(
        title,
        this.contentWidth - 35
      );

    const evidenceLines =
      this.doc.splitTextToSize(
        evidence,
        this.contentWidth - 12
      );

    const height =
      Math.max(
        28,
        10 +
        titleLines.length * 4 +
        evidenceLines.length * 3.8 +
        10
      );

    this.checkPage(
      Math.min(height, 40)
    );

    const colors =
      answerColor(answer);

    this.setFill(
      COLORS.white
    );

    this.setDraw(
      COLORS.border
    );

    this.doc.roundedRect(
      this.margin,
      this.y,
      this.contentWidth,
      height,
      3,
      3,
      "FD"
    );

    this.setFill(colors.bg);

    this.doc.roundedRect(
      this.margin,
      this.y,
      27,
      height,
      3,
      3,
      "F"
    );

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(11);

    this.setText(colors.fg);

    this.doc.text(
      `Q${question.id || index + 1}`,
      this.margin + 13.5,
      this.y + 11,
      {
        align: "center",
      }
    );

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(8.5);

    this.setText(COLORS.navy);

    this.doc.text(
      titleLines,
      this.margin + 32,
      this.y + 7
    );

    const badgeWidth =
      this.badge(
        answer,
        this.pageWidth -
          this.margin -
          32,
        this.y + 7
      );

    void badgeWidth;

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(7);

    this.setText(COLORS.slate);

    this.doc.text(
      "EVIDENCE",
      this.margin + 32,
      this.y + 15 +
      (titleLines.length - 1) * 4
    );

    this.doc.setFont(
      "helvetica",
      "normal"
    );

    this.doc.setFontSize(8);

    this.setText(COLORS.black);

    this.doc.text(
      evidenceLines,
      this.margin + 32,
      this.y + 20 +
      (titleLines.length - 1) * 4
    );

    this.doc.setFont(
      "helvetica",
      "bold"
    );

    this.doc.setFontSize(7);

    this.setText(COLORS.slate);

    this.doc.text(
      `CONFIDENCE: ${confidence.toUpperCase()}`,
      this.margin + 32,
      this.y + height - 5
    );

    this.y += height + 5;
  }

  drawQuestions() {
    const questions =
      extractQuestions(
        this.result
      ).map(
        normalizeQuestion
      );

    this.heading(
      "Q1–Q17 Evaluation",
      "QA SCORECARD"
    );

    if (!questions.length) {
      this.textBlock(
        "No individual QA criteria were returned.",
        this.margin,
        this.y,
        this.contentWidth
      );

      this.y += 12;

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

  drawListSection(
    title,
    kicker,
    items,
    color
  ) {
    this.heading(
      title,
      kicker
    );

    const values =
      array(items);

    if (!values.length) {
      this.setFill(
        COLORS.slateLight
      );

      this.doc.roundedRect(
        this.margin,
        this.y,
        this.contentWidth,
        15,
        3,
        3,
        "F"
      );

      this.doc.setFont(
        "helvetica",
        "normal"
      );

      this.doc.setFontSize(9);

      this.setText(COLORS.slate);

      this.doc.text(
        "No items were identified.",
        this.margin + 5,
        this.y + 9
      );

      this.y += 21;

      return;
    }

    values.forEach(
      (item, index) => {
        const value =
          text(item);

        const lines =
          this.doc.splitTextToSize(
            value,
            this.contentWidth - 18
          );

        const height =
          Math.max(
            14,
            lines.length * 4 + 8
          );

        this.checkPage(height + 3);

        this.setFill(
          COLORS.white
        );

        this.setDraw(
          COLORS.border
        );

        this.doc.roundedRect(
          this.margin,
          this.y,
          this.contentWidth,
          height,
          2.5,
          2.5,
          "FD"
        );

        this.setFill(color);

        this.doc.circle(
          this.margin + 6,
          this.y + 7,
          2.2,
          "F"
        );

        this.doc.setFont(
          "helvetica",
          "normal"
        );

        this.doc.setFontSize(8.5);

        this.setText(COLORS.black);

        this.doc.text(
          lines,
          this.margin + 12,
          this.y + 7
        );

        this.y += height + 4;
      }
    );

    this.y += 2;
  }

  drawCoaching() {
    const q17 =
      getQ17(this.result);

    this.drawListSection(
      "Strengths",
      "WHAT WENT WELL",
      q17?.strengths,
      COLORS.green
    );

    this.drawListSection(
      "Coaching Priorities",
      "AGENT DEVELOPMENT",
      q17?.coaching,
      COLORS.amber
    );

    this.drawListSection(
      "Opportunities to Improve",
      "OTIs",
      q17?.otis,
      COLORS.purple
    );

    this.heading(
      "Final Remarks",
      "COACHING FEEDBACK"
    );

    const remarks =
      text(
        q17?.remarks,
        "No final remarks were provided."
      );

    const lines =
      this.doc.splitTextToSize(
        remarks,
        this.contentWidth - 12
      );

    const height =
      Math.max(
        22,
        lines.length * 4.2 + 12
      );

    this.checkPage(height);

    this.setFill(
      COLORS.purpleLight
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

    this.doc.setFontSize(9);

    this.setText(COLORS.black);

    this.doc.text(
      lines,
      this.margin + 6,
      this.y + 8
    );

    this.y += height + 7;
  }

  drawActionPlan() {
    const q17 =
      getQ17(this.result);

    const actions = [
      ...array(q17?.coaching),
      ...array(q17?.otis),
    ];

    if (!actions.length) {
      return;
    }

    this.heading(
      "Coaching Action Plan",
      "NEXT STEPS"
    );

    actions
      .slice(0, 8)
      .forEach(
        (action, index) => {
          const value =
            text(action);

          const lines =
            this.doc.splitTextToSize(
              value,
              this.contentWidth - 18
            );

          const height =
            Math.max(
              14,
              lines.length * 4 + 8
            );

          this.checkPage(height);

          this.setFill(
            COLORS.blueLight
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

          this.setFill(
            COLORS.blue
          );

          this.doc.circle(
            this.margin + 7,
            this.y + 7,
            3.5,
            "F"
          );

          this.doc.setFont(
            "helvetica",
            "bold"
          );

          this.doc.setFontSize(7);

          this.setText(
            COLORS.white
          );

          this.doc.text(
            String(index + 1),
            this.margin + 7,
            this.y + 9,
            {
              align: "center",
            }
          );

          this.doc.setFont(
            "helvetica",
            "normal"
          );

          this.doc.setFontSize(8.5);

          this.setText(COLORS.black);

          this.doc.text(
            lines,
            this.margin + 14,
            this.y + 7
          );

          this.y += height + 4;
        }
      );

    this.y += 3;
  }

  drawAuditTrail() {
    const metadata =
      this.result?.metadata ||
      {};

    const verification =
      this.result?.agentVerification ||
      {};

    this.heading(
      "Agent Verification Audit",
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
          "UNKNOWN",
      ],
    ];

    rows.forEach(
      ([label, value]) => {
        this.checkPage(13);

        this.setFill(
          COLORS.slateLight
        );

        this.doc.roundedRect(
          this.margin,
          this.y,
          this.contentWidth,
          11,
          2,
          2,
          "F"
        );

        this.doc.setFont(
          "helvetica",
          "bold"
        );

        this.doc.setFontSize(7);

        this.setText(COLORS.slate);

        this.doc.text(
          label.toUpperCase(),
          this.margin + 5,
          this.y + 4.5
        );

        this.doc.setFont(
          "helvetica",
          "normal"
        );

        this.doc.setFontSize(8.5);

        this.setText(COLORS.navy);

        this.doc.text(
          text(value),
          this.margin + 55,
          this.y + 4.5
        );

        this.y += 14;
      }
    );
  }

  build() {
    this.drawFooter();

    this.drawHeader();

    this.drawMetadata();

    this.drawScoreDashboard();

    this.drawQuestions();

    this.drawCoaching();

    this.drawActionPlan();

    this.drawAuditTrail();

    this.drawFooter();

    return this.doc;
  }
}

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

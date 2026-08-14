import { jsPDF } from "jspdf";

const COLORS = {
  navy: [15, 23, 42],
  navy2: [30, 41, 59],
  blue: [37, 99, 235],
  blue2: [59, 130, 246],
  cyan: [6, 182, 212],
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
  gray: [100, 116, 139],
  border: [226, 232, 240],
  white: [255, 255, 255],
  black: [15, 23, 42],
};

function text(value, fallback = "Not available") {
  if (value === null || value === undefined) return fallback;

  if (Array.isArray(value)) {
    const result = value
      .map((item) => text(item, ""))
      .filter(Boolean)
      .join(" • ");

    return result || fallback;
  }

  const result = String(value).trim();

  return result || fallback;
}

function array(value) {
  return Array.isArray(value) ? value : [];
}

function number(value, fallback = 0) {
  const n = Number(value);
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

function getQ17(result) {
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
      "No evidence provided.",

    confidence:
      question?.confidence ||
      "UNDETERMINED",
  };
}

function answerTheme(answer) {
  const value = text(answer, "").toUpperCase();

  if (value === "YES") {
    return {
      fg: COLORS.green,
      bg: COLORS.greenLight,
    };
  }

  if (value === "NO") {
    return {
      fg: COLORS.red,
      bg: COLORS.redLight,
    };
  }

  if (value === "N/A" || value === "NA") {
    return {
      fg: COLORS.slate,
      bg: COLORS.slateLight,
    };
  }

  return {
    fg: COLORS.amber,
    bg: COLORS.amberLight,
  };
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

    this.margin = 14;

    this.contentWidth =
      this.pageWidth -
      this.margin * 2;

    this.bottomMargin = 18;

    this.y = this.margin;

    this.pageNumber = 1;
  }

  fill(color) {
    this.doc.setFillColor(...color);
  }

  textColor(color) {
    this.doc.setTextColor(...color);
  }

  drawColor(color) {
    this.doc.setDrawColor(...color);
  }

  font(size, style = "normal") {
    this.doc.setFont(
      "helvetica",
      style
    );

    this.doc.setFontSize(size);
  }

  safePage(height = 10) {
    if (
      this.y + height >
      this.pageHeight - this.bottomMargin
    ) {
      this.addPage();
    }
  }

  addPage() {

    this.doc.addPage();

    this.pageNumber += 1;

    this.y = this.margin;

    this.drawPageFooter();
  }

  drawPageFooter() {

    this.font(7, "normal");

    this.textColor(COLORS.gray);

    this.doc.text(
      "AI Service Desk Copilot • Enterprise QA Evaluation",
      this.margin,
      this.pageHeight - 8
    );

    this.doc.text(
      `Page ${this.pageNumber}`,
      this.pageWidth - this.margin,
      this.pageHeight - 8,
      { align: "right" }
    );
  }

  wrapped(value, x, y, width, size = 8.5, color = COLORS.black, style = "normal") {

    this.font(size, style);

    this.textColor(color);

    const lines =
      this.doc.splitTextToSize(
        text(value),
        Math.max(width, 10)
      );

    this.doc.text(
      lines,
      x,
      y
    );

    return {
      lines,
      height:
        lines.length *
        (size * 0.42),
    };
  }

  sectionTitle(title, kicker = "") {

    this.safePage(18);

    if (kicker) {

      this.font(7, "bold");

      this.textColor(COLORS.blue);

      this.doc.text(
        kicker.toUpperCase(),
        this.margin,
        this.y
      );

      this.y += 4;
    }

    this.font(15, "bold");

    this.textColor(COLORS.navy);

    this.doc.text(
      title,
      this.margin,
      this.y
    );

    this.y += 5;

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

  badge(answer, x, y) {

    const theme =
      answerTheme(answer);

    const label =
      text(answer, "—").toUpperCase();

    this.font(7.5, "bold");

    const width =
      Math.max(
        18,
        this.doc.getTextWidth(label) + 8
      );

    this.fill(theme.bg);

    this.doc.roundedRect(
      x,
      y - 4.5,
      width,
      7,
      2,
      2,
      "F"
    );

    this.textColor(theme.fg);

    this.doc.text(
      label,
      x + width / 2,
      y,
      { align: "center" }
    );

    return width;
  }

  drawHero() {

    const overall =
      getOverall(this.result);

    const percentage =
      number(
        overall?.percentage ??
        this.result?.percentage ??
        this.result?.score,
        0
      );

    const rating =
      text(
        overall?.rating,
        "Evaluation Complete"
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

    const height = 55;

    this.fill(COLORS.navy);

    this.doc.roundedRect(
      this.margin,
      this.y,
      this.contentWidth,
      height,
      6,
      6,
      "F"
    );

    this.fill(COLORS.blue);

    this.doc.roundedRect(
      this.margin,
      this.y,
      5,
      height,
      3,
      3,
      "F"
    );

    this.font(20, "bold");

    this.textColor(COLORS.white);

    this.doc.text(
      "AI CALL QA",
      this.margin + 10,
      this.y + 13
    );

    this.font(20, "bold");

    this.doc.text(
      "EVALUATION REPORT",
      this.margin + 10,
      this.y + 22
    );

    this.font(8.5, "normal");

    this.textColor([203, 213, 225]);

    this.doc.text(
      "Enterprise Service Desk Quality & Coaching",
      this.margin + 10,
      this.y + 30
    );

    this.font(7.5, "normal");

    this.doc.text(
      `Incident: ${text(incident)} • Agent: ${text(agent)}`,
      this.margin + 10,
      this.y + 40
    );

    this.font(27, "bold");

    this.textColor(COLORS.white);

    this.doc.text(
      `${percentage.toFixed(0)}%`,
      this.pageWidth - this.margin - 10,
      this.y + 20,
      { align: "right" }
    );

    this.font(8.5, "bold");

    this.textColor(
      percentage >= 80
        ? [134, 239, 172]
        : percentage >= 60
          ? [253, 224, 71]
          : [252, 165, 165]
    );

    this.doc.text(
      rating,
      this.pageWidth - this.margin - 10,
      this.y + 30,
      { align: "right" }
    );

    this.y += height + 8;
  }

  drawMetadata() {

    const metadata =
      this.result?.metadata || {};

    this.sectionTitle(
      "Evaluation Details",
      "QA RECORD"
    );

    const rows = [
      [
        "Incident",
        metadata?.ticketNumber ||
        this.result?.ticketNumber ||
        "Not available",
      ],
      [
        "Assigned Agent",
        metadata?.agentName ||
        this.result?.agentName ||
        "Not available",
      ],
      [
        "Recording Agent",
        metadata?.recordingAgent ||
        this.result?.agentVerification?.recordingAgent ||
        "Not available",
      ],
      [
        "Verification",
        metadata?.agentVerificationStatus ||
        this.result?.agentVerification?.status ||
        "UNKNOWN",
      ],
      [
        "Reviewer Decision",
        metadata?.agentVerificationDecision ||
        "UNKNOWN",
      ],
      [
        "Evaluation Date",
        new Date().toLocaleString(),
      ],
    ];

    const gap = 4;

    const cardWidth =
      (this.contentWidth - gap) / 2;

    for (let i = 0; i < rows.length; i += 2) {

      this.safePage(22);

      const pair =
        rows.slice(i, i + 2);

      pair.forEach(
        ([label, value], column) => {

          const x =
            this.margin +
            column *
            (cardWidth + gap);

          const y =
            this.y;

          this.fill(
            column === 0
              ? COLORS.blueLight
              : COLORS.slateLight
          );

          this.doc.roundedRect(
            x,
            y,
            cardWidth,
            18,
            3,
            3,
            "F"
          );

          this.font(6.5, "bold");

          this.textColor(COLORS.slate);

          this.doc.text(
            label.toUpperCase(),
            x + 5,
            y + 6
          );

          this.font(8.5, "bold");

          this.textColor(COLORS.navy);

          const valueLines =
            this.doc.splitTextToSize(
              text(value),
              cardWidth - 10
            );

          this.doc.text(
            valueLines.slice(0, 2),
            x + 5,
            y + 12
          );
        }
      );

      this.y += 22;
    }

    this.y += 2;
  }

  drawDashboard() {

    const overall =
      getOverall(this.result);

    const questions =
      extractQuestions(this.result)
        .map(normalizeQuestion);

    let passed = 0;
    let failed = 0;
    let na = 0;
    let undetermined = 0;

    questions.forEach(
      (q) => {

        const answer =
          text(q.answer, "")
            .toUpperCase();

        if (answer === "YES") {
          passed++;
        } else if (answer === "NO") {
          failed++;
        } else if (
          answer === "N/A" ||
          answer === "NA"
        ) {
          na++;
        } else {
          undetermined++;
        }
      }
    );

    const percentage =
      number(
        overall?.percentage ??
        this.result?.percentage ??
        this.result?.score,
        0
      );

    this.sectionTitle(
      "Performance Dashboard",
      "QUALITY SCORECARD"
    );

    const cards = [
      [
        "OVERALL SCORE",
        `${percentage.toFixed(0)}%`,
        COLORS.blue,
        COLORS.blueLight,
      ],
      [
        "PASSED",
        String(passed),
        COLORS.green,
        COLORS.greenLight,
      ],
      [
        "FAILED",
        String(failed),
        COLORS.red,
        COLORS.redLight,
      ],
      [
        "N/A / OTHER",
        String(na + undetermined),
        COLORS.slate,
        COLORS.slateLight,
      ],
    ];

    const gap = 3;

    const width =
      (this.contentWidth -
        gap * 3) / 4;

    cards.forEach(
      ([label, value, fg, bg], index) => {

        const x =
          this.margin +
          index *
          (width + gap);

        this.fill(bg);

        this.doc.roundedRect(
          x,
          this.y,
          width,
          28,
          3,
          3,
          "F"
        );

        this.font(6.5, "bold");

        this.textColor(COLORS.slate);

        this.doc.text(
          label,
          x + 4,
          this.y + 7
        );

        this.font(17, "bold");

        this.textColor(fg);

        this.doc.text(
          value,
          x + 4,
          this.y + 20
        );
      }
    );

    this.y += 35;

    this.drawScoreChart(
      passed,
      failed,
      na,
      undetermined,
      questions.length
    );

    const summary =
      text(
        overall?.summary,
        "No executive summary was returned."
      );

    const lines =
      this.doc.splitTextToSize(
        summary,
        this.contentWidth - 14
      );

    const boxHeight =
      Math.max(
        27,
        lines.length * 4.1 + 15
      );

    this.safePage(
      boxHeight + 4
    );

    this.fill(COLORS.purpleLight);

    this.doc.roundedRect(
      this.margin,
      this.y,
      this.contentWidth,
      boxHeight,
      4,
      4,
      "F"
    );

    this.font(7, "bold");

    this.textColor(COLORS.purple);

    this.doc.text(
      "EXECUTIVE SUMMARY",
      this.margin + 6,
      this.y + 7
    );

    this.font(8.5, "normal");

    this.textColor(COLORS.black);

    this.doc.text(
      lines,
      this.margin + 6,
      this.y + 14
    );

    this.y +=
      boxHeight + 7;
  }

  drawScoreChart(
    passed,
    failed,
    na,
    undetermined,
    total
  ) {

    this.safePage(52);

    const chartHeight = 42;

    const chartWidth =
      this.contentWidth * 0.58;

    const chartX =
      this.margin;

    const chartY =
      this.y;

    this.fill(COLORS.white);

    this.drawColor(COLORS.border);

    this.doc.roundedRect(
      chartX,
      chartY,
      chartWidth,
      chartHeight,
      4,
      4,
      "FD"
    );

    this.font(7.5, "bold");

    this.textColor(COLORS.navy);

    this.doc.text(
      "QA OUTCOME DISTRIBUTION",
      chartX + 6,
      chartY + 8
    );

    const entries = [
      ["Passed", passed, COLORS.green],
      ["Failed", failed, COLORS.red],
      ["N/A", na, COLORS.slate],
      ["Undetermined", undetermined, COLORS.amber],
    ];

    const max =
      Math.max(
        1,
        ...entries.map(
          (entry) => entry[1]
        )
      );

    entries.forEach(
      ([label, value, color], index) => {

        const rowY =
          chartY + 15 + index * 6;

        this.font(6.5, "normal");

        this.textColor(COLORS.slate);

        this.doc.text(
          label,
          chartX + 6,
          rowY
        );

        const barX =
          chartX + 34;

        const barWidth =
          chartWidth - 58;

        this.fill(COLORS.slateLight);

        this.doc.roundedRect(
          barX,
          rowY - 3.5,
          barWidth,
          3.5,
          1.5,
          1.5,
          "F"
        );

        const valueWidth =
          (value / max) *
          barWidth;

        this.fill(color);

        if (valueWidth > 0) {
          this.doc.roundedRect(
            barX,
            rowY - 3.5,
            Math.max(
              1.5,
              valueWidth
            ),
            3.5,
            1.5,
            1.5,
            "F"
          );
        }

        this.font(6.5, "bold");

        this.textColor(color);

        this.doc.text(
          String(value),
          chartX + chartWidth - 6,
          rowY,
          { align: "right" }
        );
      }
    );

    const sideX =
      chartX +
      chartWidth +
      5;

    const sideWidth =
      this.contentWidth -
      chartWidth -
      5;

    this.fill(COLORS.navy);

    this.doc.roundedRect(
      sideX,
      chartY,
      sideWidth,
      chartHeight,
      4,
      4,
      "F"
    );

    this.font(7, "bold");

    this.textColor(
      [203, 213, 225]
    );

    this.doc.text(
      "CRITERIA",
      sideX + 6,
      chartY + 8
    );

    this.font(20, "bold");

    this.textColor(COLORS.white);

    this.doc.text(
      String(total),
      sideX + 6,
      chartY + 23
    );

    this.font(6.5, "normal");

    this.textColor(
      [203, 213, 225]
    );

    this.doc.text(
      "evaluated",
      sideX + 6,
      chartY + 30
    );

    this.y += chartHeight + 7;
  }

  drawQuestion(question, index) {

    const answer =
      text(
        question.answer,
        "UNABLE_TO_DETERMINE"
      );

    const theme =
      answerTheme(answer);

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

    const titleWidth =
      this.contentWidth - 50;

    const titleLines =
      this.doc.splitTextToSize(
        title,
        titleWidth
      );

    const evidenceWidth =
      this.contentWidth - 44;

    const evidenceLines =
      this.doc.splitTextToSize(
        evidence,
        evidenceWidth
      );

    const titleHeight =
      titleLines.length * 3.8;

    const evidenceHeight =
      Math.min(
        evidenceLines.length,
        7
      ) * 3.5;

    const height =
      Math.max(
        31,
        18 +
        titleHeight +
        evidenceHeight
      );

    this.safePage(
      Math.min(height, 60) + 4
    );

    const x =
      this.margin;

    const y =
      this.y;

    this.fill(COLORS.white);

    this.drawColor(COLORS.border);

    this.doc.roundedRect(
      x,
      y,
      this.contentWidth,
      height,
      4,
      4,
      "FD"
    );

    this.fill(theme.bg);

    this.doc.roundedRect(
      x,
      y,
      27,
      height,
      4,
      4,
      "F"
    );

    this.font(11, "bold");

    this.textColor(theme.fg);

    this.doc.text(
      `Q${question.id || index + 1}`,
      x + 13.5,
      y + 13,
      { align: "center" }
    );

    this.font(8.5, "bold");

    this.textColor(COLORS.navy);

    this.doc.text(
      titleLines,
      x + 32,
      y + 8
    );

    this.badge(
      answer,
      this.pageWidth -
        this.margin -
        32,
      y + 8
    );

    const evidenceY =
      y +
      11 +
      titleHeight;

    this.font(6.5, "bold");

    this.textColor(COLORS.slate);

    this.doc.text(
      "EVIDENCE",
      x + 32,
      evidenceY
    );

    this.font(7.5, "normal");

    this.textColor(COLORS.black);

    const visibleEvidence =
      evidenceLines.slice(0, 7);

    this.doc.text(
      visibleEvidence,
      x + 32,
      evidenceY + 5
    );

    this.font(6.5, "bold");

    this.textColor(COLORS.slate);

    this.doc.text(
      `CONFIDENCE: ${confidence.toUpperCase()}`,
      x + 32,
      y + height - 5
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

    this.sectionTitle(
      "Q1–Q17 Evaluation",
      "DETAILED SCORECARD"
    );

    if (!questions.length) {

      this.fill(COLORS.slateLight);

      this.doc.roundedRect(
        this.margin,
        this.y,
        this.contentWidth,
        18,
        3,
        3,
        "F"
      );

      this.font(8.5);

      this.textColor(COLORS.slate);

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

  drawListCard(
    title,
    kicker,
    items,
    color,
    lightColor
  ) {

    const values =
      array(items);

    this.sectionTitle(
      title,
      kicker
    );

    if (!values.length) {

      this.fill(COLORS.slateLight);

      this.doc.roundedRect(
        this.margin,
        this.y,
        this.contentWidth,
        17,
        3,
        3,
        "F"
      );

      this.font(8);

      this.textColor(COLORS.slate);

      this.doc.text(
        "No items identified.",
        this.margin + 6,
        this.y + 10
      );

      this.y += 23;

      return;
    }

    values.forEach(
      (item, index) => {

        const lines =
          this.doc.splitTextToSize(
            text(item),
            this.contentWidth - 24
          );

        const height =
          Math.max(
            15,
            lines.length * 3.8 + 9
          );

        this.safePage(
          height + 4
        );

        this.fill(lightColor);

        this.doc.roundedRect(
          this.margin,
          this.y,
          this.contentWidth,
          height,
          3,
          3,
          "F"
        );

        this.fill(color);

        this.doc.circle(
          this.margin + 7,
          this.y + 7,
          2.2,
          "F"
        );

        this.font(7.8);

        this.textColor(COLORS.black);

        this.doc.text(
          lines,
          this.margin + 13,
          this.y + 7
        );

        this.y +=
          height + 4;
      }
    );

    this.y += 2;
  }

  drawCoaching() {

    const q17 =
      getQ17(this.result);

    this.drawListCard(
      "Strengths",
      "WHAT WENT WELL",
      q17?.strengths,
      COLORS.green,
      COLORS.greenLight
    );

    this.drawListCard(
      "Coaching Priorities",
      "AGENT DEVELOPMENT",
      q17?.coaching,
      COLORS.amber,
      COLORS.amberLight
    );

    this.drawListCard(
      "Opportunities to Improve",
      "OTIs",
      q17?.otis,
      COLORS.purple,
      COLORS.purpleLight
    );

    this.sectionTitle(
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
        this.contentWidth - 14
      );

    const height =
      Math.max(
        24,
        lines.length * 4 + 13
      );

    this.safePage(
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

    this.font(8.5);

    this.textColor(COLORS.black);

    this.doc.text(
      lines,
      this.margin + 7,
      this.y + 9
    );

    this.y +=
      height + 7;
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

    this.sectionTitle(
      "Coaching Action Plan",
      "NEXT STEPS"
    );

    actions
      .slice(0, 8)
      .forEach(
        (action, index) => {

          const lines =
            this.doc.splitTextToSize(
              text(action),
              this.contentWidth - 24
            );

          const height =
            Math.max(
              16,
              lines.length * 3.8 + 10
            );

          this.safePage(
            height + 4
          );

          this.fill(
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

          this.fill(
            COLORS.blue
          );

          this.doc.circle(
            this.margin + 7,
            this.y + 8,
            3.2,
            "F"
          );

          this.font(7, "bold");

          this.textColor(COLORS.white);

          this.doc.text(
            String(index + 1),
            this.margin + 7,
            this.y + 10,
            { align: "center" }
          );

          this.font(8);

          this.textColor(COLORS.black);

          this.doc.text(
            lines,
            this.margin + 14,
            this.y + 8
          );

          this.y +=
            height + 4;
        }
      );

    this.y += 3;
  }

  drawAuditTrail() {

    const metadata =
      this.result?.metadata || {};

    const verification =
      this.result?.agentVerification || {};

    this.sectionTitle(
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

        const lines =
          this.doc.splitTextToSize(
            text(value),
            this.contentWidth - 62
          );

        const height =
          Math.max(
            13,
            lines.length * 3.8 + 8
          );

        this.safePage(
          height + 4
        );

        this.fill(
          COLORS.slateLight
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

        this.font(6.5, "bold");

        this.textColor(COLORS.slate);

        this.doc.text(
          label.toUpperCase(),
          this.margin + 5,
          this.y + 7
        );

        this.font(8);

        this.textColor(COLORS.navy);

        this.doc.text(
          lines,
          this.margin + 55,
          this.y + 7
        );

        this.y +=
          height + 4;
      }
    );
  }

  build() {

    this.drawHero();

    this.drawMetadata();

    this.drawDashboard();

    this.drawQuestions();

    this.drawCoaching();

    this.drawActionPlan();

    this.drawAuditTrail();

    this.drawPageFooter();

    return this.doc;
  }
}

export function exportQAReportPDF(result = {}) {

  const pdf =
    new QAPDF(result);

  pdf.build();

  return pdf.doc.output("blob");
}

export default exportQAReportPDF;

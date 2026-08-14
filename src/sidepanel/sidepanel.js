// =========================================
// AI SERVICE DESK COPILOT V2
// SIDEPANEL
// =========================================

"use strict";
import { analyzeQAAudio } from "../ai/qa/qa-audio.js";
import { evaluateQA } from "../ai/qa/qa-evaluator.js";
import { validateQAAgentIdentity } from "../ai/qa/qa-engine.js";
import { generateIncidentReportAI } from "../ai/reports/report-engine.js";

import { exportIncidentReportPDF } from "../ai/reports/pdf-report.js";

import { generateIncidentReportDOCX } from "../ai/reports/docx-report.js";

import { downloadExcelReport } from "../ai/reports/excel-report.js";
import { exportQAReportPDF } from "../ai/reports/qa-pdf-report.js";

import { renderIncidentReport } from "../ai/reports/report-ui.js";
import { normalizeAttachment } from "../ai/normalize-attachment.js";
import { compareAttachments } from "../ai/attachment-comparison.js";
import {
  saveEmailTemplate,
  getEmailTemplates,
  deleteEmailTemplate,
} from "../storage/emailTemplates.js";

import {
  analyzeIncidentWithAI,
  analyzeDocumentWithAI,
  askIncidentChatAI,
  generateCloseNotesAI,
  generateEmailAI,
  generateRootCauseAI,
  generateWorkNotesAI,
} from "../ai/providers/openrouter.js";

import { deleteIncident, getIncidentHistory, saveIncident } from "../storage/history.js";

import { parseAIResponse } from "../ai/parser.js";
import { AttachmentService } from "../attachments/attachment-service.js";
import { AttachmentDownloader } from "../attachments/attachment-downloader.js";
import { parseFile } from "../parsers/dist/parser.bundle.js";
import { ComparisonEngine } from "../ai/comparison/comparison-engine.js";
// =========================================
// GLOBALS
// =========================================

let currentIncident = null;
let currentRecordModel = null;
let currentAttachments = [];
let currentContext = null;
let aiChatHistory = [];
let currentIncidentReport = null;
let reportGenerating = false;
const attachmentService = new AttachmentService();

const aiResponses = {
  summary: "",

  rootCause: "",

  workNotes: "",

  closeNotes: "",

  email: "",
};

let currentAIResponse = "";

let lastAIAction = "summary";
let currentAIType = "";
// =========================================
// AI CHAT STATE
// =========================================

let aiChatConversation = [];
let aiChatBusy = false;

// =========================================
// DOM
// =========================================

const dashboardSection = document.getElementById("dashboardSection");

const incidentSection = document.getElementById("incidentSection");

const aiSection = document.getElementById("aiSection");

const settingsSection = document.getElementById("settingsSection");

const incidentContainer = document.getElementById("incidentContainer");

const aiResponse = document.getElementById("aiResponse");

const currentPage = document.getElementById("currentPage");

const btnInsertWorkNotes = document.getElementById("btnInsertWorkNotes");

const btnInsertCloseNotes = document.getElementById("btnInsertCloseNotes");

const btnMemory = document.getElementById("btnMemory");

const memoryContainer = document.getElementById("memoryContainer");
const memorySection = document.getElementById("memorySection");
const memorySearch = document.getElementById("memorySearch");
const emailTemplatesSection = document.getElementById("emailTemplatesSection");

const emailTemplatesContainer = document.getElementById("emailTemplatesContainer");

const emailSearch = document.getElementById("emailSearch");
const memoryCount = document.getElementById("memoryCount");

const templateCount = document.getElementById("templateCount");

const favoriteCount = document.getElementById("favoriteCount");
const memoryStat = document.getElementById("memoryStat");

const templateStat = document.getElementById("templateStat");

const favoriteStat = document.getElementById("favoriteStat");
const recentTemplatesContainer = document.getElementById("recentTemplatesContainer");

const btnViewAllTemplates = document.getElementById("btnViewAllTemplates");
const toast = document.getElementById("toast");
const aiActionBar = document.getElementById("aiActionBar");
const btnDiscoverFields = document.getElementById("btnDiscoverFields");

const fieldDiscoveryResults = document.getElementById("fieldDiscoveryResults");
const discoverStats = document.getElementById("discoverStats");

const discoverSearch = document.getElementById("discoverSearch");

const discoverTable = document.getElementById("discoverTable");
const attachmentDownloader = new AttachmentDownloader();
const comparisonEngine = new ComparisonEngine();

let downloadedAttachments = [];
// =========================================
// TOAST
// =========================================

function showToast(message) {
  toast.textContent = message;

  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2000);
}
// =========================================
// LOAD DASHBOARD STATS
// =========================================

async function loadDashboardStats() {
  const history = await getIncidentHistory();

  const templates = await getEmailTemplates();

  memoryCount.textContent = history.length;

  templateCount.textContent = templates.length;

  favoriteCount.textContent = "0";
}
// =========================================
// INIT
// =========================================

document.addEventListener("DOMContentLoaded", initialize);

async function initialize() {
  console.log("STEP 1");

  try {
    console.log("STEP 2");

    registerEvents();
    aiActionBar?.classList.add("hidden");

    console.log("STEP 3");

    await loadCurrentTab();
    await loadDashboardStats();
    await loadRecentTemplates();
    await loadAttachmentDashboard();
    /* ==========================================
   COMPARISON WORKSPACE
========================================== */

    initializeComparisonTabs();

    // Load saved theme
    await loadTheme();

    console.log("STEP 4");
  } catch (e) {
    console.error("INITIALIZE FAILED", e);
  }
}
async function loadAttachmentDashboard() {
  const container = document.getElementById("attachmentDashboard");

  if (!container) return;

  try {
    const attachments = await attachmentService.load();

    if (!attachments.length) {
      container.innerHTML = `
        <div class="dashboard-empty">
          No attachments found.
        </div>
      `;
      return;
    }

    container.innerHTML = attachments
      .map(
        (a) => `
          <label class="attachmentRow">
            <input type="checkbox" data-attachment="${a.name}">
            <span>${a.name}</span>
          </label>
        `
      )
      .join("");
  } catch (err) {
    console.error(err);

    container.innerHTML = `
      <div class="dashboard-empty">
        Failed to load attachments.
      </div>
    `;
  }
}
// =========================================
// AI INCIDENT CHAT
// =========================================

const aiChatLauncher = document.getElementById("aiChatLauncher");

const aiChatWindow = document.getElementById("aiChatWindow");

const closeAIChat = document.getElementById("closeAIChat");

const aiChatInput = document.getElementById("aiChatInput");
const sendAIChat = document.getElementById("sendAIChat");

const aiChatMessages = document.getElementById("aiChatMessages");

// -----------------------------------------
// OPEN CHAT
// -----------------------------------------

aiChatLauncher?.addEventListener("click", () => {
  if (!aiChatWindow) return;

  aiChatWindow.classList.remove("hidden");

  aiChatWindow.setAttribute("aria-hidden", "false");

  // Focus the input automatically
  setTimeout(() => {
    aiChatInput?.focus();
  }, 100);
});

// -----------------------------------------
// CLOSE CHAT
// -----------------------------------------

closeAIChat?.addEventListener("click", () => {
  if (!aiChatWindow) return;

  aiChatWindow.classList.add("hidden");

  aiChatWindow.setAttribute("aria-hidden", "true");
});

// -----------------------------------------
// ESCAPE TO CLOSE
// -----------------------------------------

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && aiChatWindow && !aiChatWindow.classList.contains("hidden")) {
    aiChatWindow.classList.add("hidden");

    aiChatWindow.setAttribute("aria-hidden", "true");
  }
});
// -----------------------------------------
// ADD CHAT MESSAGE
// -----------------------------------------

function addAIChatMessage(text, type = "ai") {
  if (!aiChatMessages) return;

  const message = document.createElement("div");

  message.className = `ai-chat-message ${type}`;

  const avatar = document.createElement("div");

  avatar.className = "ai-chat-message-avatar";

  avatar.textContent = type === "user" ? "👤" : "🤖";

  const content = document.createElement("div");

  content.className = "ai-chat-message-content";

  const bubble = document.createElement("div");

  bubble.className = "ai-chat-message-bubble";

  /*
   * textContent is intentional here.
   * It prevents user-entered text from
   * being interpreted as HTML.
   */
  bubble.textContent = text;

  const time = document.createElement("div");

  time.className = "ai-chat-message-time";

  time.textContent = type === "user" ? "You" : "AI Assistant";

  content.appendChild(bubble);
  content.appendChild(time);

  message.appendChild(avatar);
  message.appendChild(content);

  aiChatMessages.appendChild(message);

  aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
}
// =========================================
// AI CHAT UI HELPERS
// =========================================

function getAIChatMessagesContainer() {
  return document.getElementById("aiChatMessages");
}

function showAIChatTyping() {
  const container = getAIChatMessagesContainer();

  if (!container) return;

  if (document.getElementById("aiChatTyping")) {
    return;
  }

  const typing = document.createElement("div");

  typing.id = "aiChatTyping";

  typing.className = "ai-chat-message ai";

  typing.innerHTML = `

    <div class="ai-chat-message-avatar">
      🤖
    </div>

    <div class="ai-chat-message-content">

      <div class="ai-chat-typing-bubble">

        <span></span>
        <span></span>
        <span></span>

      </div>

    </div>

  `;

  container.appendChild(typing);

  container.scrollTop = container.scrollHeight;
}

function hideAIChatTyping() {
  document.getElementById("aiChatTyping")?.remove();
}

// =========================================
// BUILD CHAT INCIDENT CONTEXT
// =========================================

function buildAIChatIncidentContext() {
  // -------------------------------------------------------
  // Prefer populated context arrays.
  //
  // IMPORTANT:
  // An empty JavaScript array [] is truthy, so using:
  //
  // currentContext?.workNotes || window.currentWorkNotes
  //
  // can incorrectly keep an empty array and ignore the
  // populated fallback.
  // -------------------------------------------------------

  const populatedArray = (...candidates) => {
    for (const candidate of candidates) {
      if (Array.isArray(candidate) && candidate.length > 0) {
        return candidate;
      }
    }

    return [];
  };

  const workNotes = populatedArray(
    currentContext?.workNotes,
    window.currentWorkNotes
  );

  const timeline = populatedArray(
    currentContext?.timeline,
    window.currentTimeline
  );

  const emails = populatedArray(
    currentContext?.communications,
    window.currentEmails
  );

  const fieldChanges = populatedArray(
    currentContext?.fieldChanges,
    window.currentFieldChanges
  );

  const knowledge = populatedArray(
    currentContext?.knowledge,
    window.currentKnowledge
  );

  console.log("========== CHAT AI CONTEXT ==========");
  console.log("Work Notes:", workNotes.length);
  console.log("Timeline:", timeline.length);
  console.log("Emails:", emails.length);
  console.log("Field Changes:", fieldChanges.length);
  console.log("Knowledge:", knowledge.length);
  console.log("=====================================");

  return {
    fields: currentIncident?.fields || [],

    timeline,

    workNotes,

    emails,

    fieldChanges,

    attachments:
      Array.isArray(currentAttachments) && currentAttachments.length
        ? currentAttachments
        : Array.isArray(currentContext?.attachments)
          ? currentContext.attachments
          : [],

    knowledge,
  };
}

// =========================================
// SEND CHAT MESSAGE
// =========================================

// =========================================
// CHAT REPORT RENDERER
// =========================================

function escapeAIChatHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function chatReportString(value, fallback = "Not available") {
  if (value === null || value === undefined) {
    return fallback;
  }

  const text = String(value).trim();

  return text || fallback;
}

function chatReportArray(value) {
  return Array.isArray(value) ? value : [];
}

function renderChatReportList(items) {
  const values = chatReportArray(items).filter(
    (item) => item !== null && item !== undefined && String(item).trim() !== ""
  );

  if (!values.length) {
    return `
      <div class="ai-chat-report-empty">
        No information available.
      </div>
    `;
  }

  return `
    <ul class="ai-chat-report-list">
      ${values
        .map(
          (item) => `
            <li>
              ${escapeAIChatHtml(typeof item === "string" ? item : JSON.stringify(item))}
            </li>
          `
        )
        .join("")}
    </ul>
  `;
}

function renderChatReportParagraph(value, fallback = "Not available.") {
  const text = chatReportString(value, "");

  if (!text) {
    return `
      <div class="ai-chat-report-empty">
        ${escapeAIChatHtml(fallback)}
      </div>
    `;
  }

  return `
    <div class="ai-chat-report-text">
      ${escapeAIChatHtml(text).replace(/\n/g, "<br>")}
    </div>
  `;
}

// =========================================
// ADD COMPLETE REPORT TO CHAT
// =========================================

// =========================================
// BUILD CHAT INCIDENT CONTEXT
// =========================================
// =========================================
// CHAT FILE ATTACHMENT
// =========================================

// AI CHAT FILE ATTACHMENT
// =========================================

function addAIChatFileAttachment({ blob, fileName, fileType, icon = "📄" }) {
  if (!aiChatMessages || !blob) {
    return;
  }

  const url = URL.createObjectURL(blob);

  const message = document.createElement("div");

  message.className = "ai-chat-message ai";

  const avatar = document.createElement("div");

  avatar.className = "ai-chat-message-avatar";

  avatar.textContent = "🤖";

  const content = document.createElement("div");

  content.className = "ai-chat-message-content";

  const bubble = document.createElement("div");

  bubble.className = "ai-chat-message-bubble ai-chat-file-bubble";

  bubble.innerHTML = `
    <div class="ai-chat-file-card">

      <div class="ai-chat-file-icon">
        ${icon}
      </div>

      <div class="ai-chat-file-info">

        <div class="ai-chat-file-name">
          ${escapeAIChatHtml(fileName)}
        </div>

        <div class="ai-chat-file-type">
          ${escapeAIChatHtml(fileType)}
        </div>

      </div>

      <a
        class="ai-chat-file-action"
        href="${url}"
        download="${escapeAIChatHtml(fileName)}"
      >
        Open
      </a>

    </div>
  `;

  const time = document.createElement("div");

  time.className = "ai-chat-message-time";

  time.textContent = "AI Assistant";

  content.appendChild(bubble);
  content.appendChild(time);

  message.appendChild(avatar);
  message.appendChild(content);

  aiChatMessages.appendChild(message);

  aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
}
async function sendAIChatMessage() {
  if (aiChatBusy) return;

  const input = document.getElementById("aiChatInput");

  if (!input) return;

  const question = input.value.trim();

  if (!question) return;

  // =======================================
  // CHECK INCIDENT
  // =======================================

  if (!currentIncident) {
    addAIChatMessage(
      "Please analyze the current ServiceNow incident first so I can access its incident data.",
      "ai"
    );

    return;
  }

  // =======================================
  // NORMALIZE REQUEST
  // =======================================

  const normalizedQuestion = question.toLowerCase().replace(/\s+/g, " ").trim();

  // =======================================
  // DETECT REPORT REQUEST
  // =======================================

  const isReportRequest =
    normalizedQuestion.includes("complete report") ||
    normalizedQuestion.includes("generate report") ||
    normalizedQuestion.includes("incident report") ||
    normalizedQuestion.includes("investigation report") ||
    normalizedQuestion.includes("full report") ||
    normalizedQuestion.includes("complete incident");

  // =======================================
  // DETECT FORMAT REQUEST
  // =======================================

  const wantsPDF =
    normalizedQuestion.includes("pdf") ||
    normalizedQuestion.includes("pdf form") ||
    normalizedQuestion.includes("in pdf") ||
    normalizedQuestion.includes("export pdf") ||
    normalizedQuestion.includes("download pdf");

  const wantsWord =
    normalizedQuestion.includes("word") ||
    normalizedQuestion.includes("docx") ||
    normalizedQuestion.includes("word form") ||
    normalizedQuestion.includes("in word") ||
    normalizedQuestion.includes("export word") ||
    normalizedQuestion.includes("download word");

  const wantsExcel =
    normalizedQuestion.includes("excel") ||
    normalizedQuestion.includes("xlsx") ||
    normalizedQuestion.includes("excel form") ||
    normalizedQuestion.includes("in excel") ||
    normalizedQuestion.includes("export excel") ||
    normalizedQuestion.includes("download excel");

  const wantsExport = wantsPDF || wantsWord || wantsExcel;

  // =======================================
  // ADD USER MESSAGE
  // =======================================

  addAIChatMessage(question, "user");

  aiChatConversation.push({
    role: "user",
    content: question,
  });

  input.value = "";

  aiChatBusy = true;

  try {
    // =====================================
    // COMPLETE REPORT REQUEST
    // =====================================

    if (isReportRequest && !wantsExport) {
      showAIChatTyping();

      try {
        if (!currentIncidentReport) {
          const incidentContext = buildAIChatIncidentContext();

          const report = await generateIncidentReportAI(incidentContext);

          currentIncidentReport = report;
        }

        hideAIChatTyping();
      } catch (error) {
        hideAIChatTyping();

        console.error("CHAT REPORT GENERATION ERROR:", error);

        addAIChatMessage(
          `I was unable to generate the incident report.\n${error?.message || "Unknown error."}`,
          "ai"
        );
      }

      return;
    }

    // =====================================
    // FORMAT REQUEST
    // =====================================

    // =======================================
// REPORT FILE REQUEST
// =======================================

if (wantsExport) {

  showAIChatTyping();

  try {

    // -------------------------------------
    // GENERATE REPORT IF NEEDED
    // -------------------------------------

    if (!currentIncidentReport) {

      const incidentContext =
        buildAIChatIncidentContext();

      const report =
        await generateIncidentReportAI(
          incidentContext
        );

      currentIncidentReport =
        report;
    }

    // -------------------------------------
    // PDF
    // -------------------------------------

    if (wantsPDF) {

      const blob =
        await exportIncidentReportPDF(
          currentIncidentReport
        );

      hideAIChatTyping();

      addAIChatFileAttachment({
        blob,
        fileName:
          `${currentIncidentReport?.metadata?.incidentNumber || "Incident"}-AI-Incident-Report.pdf`,
        fileType:
          "PDF • Incident Investigation Report",
        icon: "📄",
      });

      return;
    }

    // -------------------------------------
    // WORD / DOCX
    // -------------------------------------

    if (wantsWord) {

      const blob =
        await generateIncidentReportDOCX(
          currentIncidentReport
        );

      hideAIChatTyping();

      addAIChatFileAttachment({
        blob,
        fileName:
          `${currentIncidentReport?.metadata?.incidentNumber || "Incident"}-AI-Incident-Report.docx`,
        fileType:
          "Word Document • Incident Investigation Report",
        icon: "📝",
      });

      return;
    }

    // -------------------------------------
    // EXCEL
    // -------------------------------------

    if (wantsExcel) {

      const blob =
        await downloadExcelReport(
          currentIncidentReport
        );

      hideAIChatTyping();

      addAIChatFileAttachment({
        blob,
        fileName:
          `${currentIncidentReport?.metadata?.incidentNumber || "Incident"}-AI-Incident-Report.xlsx`,
        fileType:
          "Excel Workbook • Incident Investigation Report",
        icon: "📊",
      });

      return;
    }

  } catch (error) {

    hideAIChatTyping();

    console.error(
      "CHAT REPORT FILE ERROR:",
      error
    );

    addAIChatMessage(
      `I was unable to create the requested report file.\n${
        error?.message ||
        "Unknown error."
      }`,
      "ai"
    );
  }

  return;
}
    // =====================================
    // NORMAL AI CHAT
    // =====================================

    showAIChatTyping();

    const incidentContext = buildAIChatIncidentContext();

    const answer = await askIncidentChatAI({
      question,
      incidentContext,
      conversationHistory: aiChatConversation,
    });

    hideAIChatTyping();

    const cleanAnswer =
      answer?.trim() || "I could not generate an answer from the available incident data.";

    addAIChatMessage(cleanAnswer, "ai");

    aiChatConversation.push({
      role: "assistant",
      content: cleanAnswer,
    });
  } catch (error) {
    hideAIChatTyping();

    console.error("AI CHAT ERROR:", error);

    addAIChatMessage(
      `I was unable to process that request.\n${error?.message || "Unknown error."}`,
      "ai"
    );
  } finally {
    aiChatBusy = false;

    input.focus();
  }
}

// =========================================
// CHAT SEND EVENTS
// =========================================

document.getElementById("sendAIChat")?.addEventListener("click", sendAIChatMessage);

document.getElementById("aiChatInput")?.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();

    sendAIChatMessage();
  }
});
// =========================================
// CHAT SEND EVENTS
// =========================================
// =========================================
// AI INCIDENT REPORT CENTER
// =========================================


// =========================================================
// AI INCIDENT REPORT DOWNLOAD HELPERS
// =========================================================
// Generators create files/blobs.
// These functions are responsible ONLY for downloading them.
// =========================================================

function downloadReportBlob(blob, fileName) {

  if (!blob) {
    throw new Error("The report generator returned an empty file.");
  }

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = fileName;

  document.body.appendChild(anchor);

  anchor.click();

  anchor.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}


// =========================================================
// PDF
// =========================================================

async function exportCurrentReportPDF() {

  if (!currentIncidentReport) {
    showToast(
      "Please generate the AI incident report first."
    );
    return;
  }

  try {

    showToast(
      "Preparing professional PDF report..."
    );

    const blob =
      await exportIncidentReportPDF(
        currentIncidentReport
      );

    const incidentNumber =
      String(
        currentIncidentReport?.metadata?.incidentNumber ||
        "Incident"
      ).replace(
        /[^a-z0-9_-]/gi,
        "_"
      );

    downloadReportBlob(
      blob,
      `${incidentNumber}-AI-Incident-Investigation-Report.pdf`
    );

    showToast(
      "PDF report downloaded successfully."
    );

  } catch (error) {

    console.error(
      "PDF REPORT EXPORT ERROR:",
      error
    );

    showToast(
      error?.message ||
      "Unable to export PDF report."
    );

    throw error;
  }
}


// =========================================================
// WORD / DOCX
// =========================================================

async function exportCurrentReportDOCX() {

  if (!currentIncidentReport) {
    showToast(
      "Please generate the AI incident report first."
    );
    return;
  }

  try {

    showToast(
      "Preparing professional Word report..."
    );

    const blob =
      await generateIncidentReportDOCX(
        currentIncidentReport
      );

    const incidentNumber =
      String(
        currentIncidentReport?.metadata?.incidentNumber ||
        "Incident"
      ).replace(
        /[^a-z0-9_-]/gi,
        "_"
      );

    downloadReportBlob(
      blob,
      `Incident_Report_${incidentNumber}.docx`
    );

    showToast(
      "Word report downloaded successfully."
    );

  } catch (error) {

    console.error(
      "DOCX REPORT EXPORT ERROR:",
      error
    );

    showToast(
      error?.message ||
      "Unable to export Word report."
    );

    throw error;
  }
}


// =========================================================
// EXCEL / XLSX
// =========================================================

async function exportCurrentReportExcel() {

  if (!currentIncidentReport) {
    showToast(
      "Please generate the AI incident report first."
    );
    return;
  }

  try {

    showToast(
      "Preparing professional Excel report..."
    );

    const blob =
      await downloadExcelReport(
        currentIncidentReport
      );

    const incidentNumber =
      String(
        currentIncidentReport?.metadata?.incidentNumber ||
        "Incident"
      ).replace(
        /[^a-z0-9_-]/gi,
        "_"
      );

    downloadReportBlob(
      blob,
      `AI-Incident-Report-${incidentNumber}.xlsx`
    );

    showToast(
      "Excel report downloaded successfully."
    );

  } catch (error) {

    console.error(
      "EXCEL REPORT EXPORT ERROR:",
      error
    );

    showToast(
      error?.message ||
      "Unable to export Excel report."
    );

    throw error;
  }
}



// =========================================================
// REPORT CENTER EXPORT BUTTONS
// =========================================================
// Generate AI Report does NOT display the complete report.
// These buttons directly create and download the selected file.
// =========================================================

document
  .getElementById("btnExportReportPDF")
  ?.addEventListener(
    "click",
    exportCurrentReportPDF
  );

document
  .getElementById("btnExportReportDOCX")
  ?.addEventListener(
    "click",
    exportCurrentReportDOCX
  );

document
  .getElementById("btnExportReportExcel")
  ?.addEventListener(
    "click",
    exportCurrentReportExcel
  );

async function generateIncidentReport() {
  if (reportGenerating) return;

  if (!currentIncident) {
    showToast("Please analyze the current incident first.");
    return;
  }

  reportGenerating = true;

  const loading = document.getElementById("reportLoading");

  const result = document.getElementById("reportResult");

  const loadingStatus = document.getElementById("reportLoadingStatus");

  try {
    // -----------------------------------------
    // SHOW LOADING
    // -----------------------------------------

    loading?.classList.remove("hidden");
    result?.classList.add("hidden");

    if (loadingStatus) {
      loadingStatus.textContent = "Collecting incident evidence...";
    }

    // -----------------------------------------
    // BUILD COMPLETE INCIDENT CONTEXT
    // -----------------------------------------

    const incidentContext = buildAIChatIncidentContext();

    console.log("=========================================");

    console.log("GENERATING COMPLETE INCIDENT REPORT");

    console.log("REPORT CONTEXT:", incidentContext);

    console.log("=========================================");

    // -----------------------------------------
    // UPDATE STATUS
    // -----------------------------------------

    if (loadingStatus) {
      loadingStatus.textContent = "AI is correlating incident evidence...";
    }

    // -----------------------------------------
    // GENERATE REPORT
    // -----------------------------------------

    const report = await generateIncidentReportAI(incidentContext);

    currentIncidentReport = report;

    console.log("AI INCIDENT REPORT:", report);

    // -----------------------------------------
    // RENDER REPORT
    // -----------------------------------------

    if (loadingStatus) {
      loadingStatus.textContent = "Building professional incident report...";
    }

    // Do NOT render the complete report inside the Report Center.
// The report is generated and kept in memory for export only.

if (loadingStatus) {
  loadingStatus.textContent =
    "AI incident report generated successfully.";
}

showToast(
  "AI incident report is ready. Choose PDF, Word, or Excel."
);
    // =========================================
    // INCIDENT REPORT EXPORTS


    // =========================================
    // WORD EXPORT


    // =========================================
    // EXCEL EXPORT


    // -----------------------------------------
    // SHOW RESULT
    // -----------------------------------------

    loading?.classList.add("hidden");
    result?.classList.remove("hidden");

    showToast("AI incident report generated successfully.");
  } catch (error) {
    console.error("INCIDENT REPORT GENERATION ERROR:", error);

    loading?.classList.add("hidden");

    showToast(error?.message || "Unable to generate incident report.");
  } finally {
    reportGenerating = false;
  }
}
// =========================================
// REGISTER EVENTS
// =========================================

function registerEvents() {
  document

    .getElementById("btnDashboard")

    ?.addEventListener(
      "click",

      () => showSection("dashboard")
    );
  btnDiscoverFields?.addEventListener("click", discoverFields);
  document.getElementById("btnEmailTemplates")?.addEventListener(
    "click",

    showEmailTemplates
  );
  document

    .getElementById("btnIncident")

    ?.addEventListener(
      "click",

      () => showSection("incident")
    );
  document
    .getElementById("btnCompareAttachments")
    ?.addEventListener("click", compareSelectedAttachments);

  document.getElementById("btnAI")?.addEventListener("click", showAISection);

  document

    .getElementById("btnSettings")

    ?.addEventListener(
      "click",

      () => showSection("settings")
    );

  document

    .getElementById("btnAnalyze")

    ?.addEventListener(
      "click",

      analyzeIncident
    );

  document

    .getElementById("btnSummary")

    ?.addEventListener(
      "click",

      summarizeIncident
    );

  document

    .getElementById("btnRootCause")

    ?.addEventListener(
      "click",

      generateRootCause
    );

  document

    .getElementById("btnWorkNotes")

    ?.addEventListener(
      "click",

      generateWorkNotes
    );

  document

    .getElementById("btnCloseNotes")

    ?.addEventListener(
      "click",

      generateCloseNotes
    );
  btnViewAllTemplates?.addEventListener(
    "click",

    () => showEmailTemplates()
  );
  document.getElementById("btnSave")?.addEventListener("click", saveSettings);
  document

    .getElementById("themeSelect")

    ?.addEventListener(
      "change",

      changeTheme
    );
  document.getElementById("btnCopyAI")?.addEventListener("click", copyAIResponse);

  document.getElementById("btnRegenerateAI")?.addEventListener("click", regenerateAI);

  document.getElementById("btnInsertWorkNotes")?.addEventListener("click", insertWorkNotes);

  document.getElementById("btnInsertCloseNotes")?.addEventListener("click", insertCloseNotes);

  btnMemory?.addEventListener("click", showMemory);
  document.getElementById("viewSummary")?.addEventListener("click", showSummaryCache);

  document.getElementById("viewRootCause")?.addEventListener("click", showRootCauseCache);

  document.getElementById("viewWorkNotes")?.addEventListener("click", showWorkNotesCache);

  document.getElementById("viewCloseNotes")?.addEventListener("click", showCloseNotesCache);
  document
    .getElementById("btnGenerateIncidentReport")
    ?.addEventListener("click", generateIncidentReport);
  // =========================================
  // REPORT EXPORT BUTTONS
  // =========================================


  document

  document
  document.getElementById("btnGenerateEmail")?.addEventListener("click", generateEmail);
  memoryStat?.addEventListener(
    "click",

    () => showMemory()
  );

  templateStat?.addEventListener(
    "click",

    () => showEmailTemplates()
  );

  favoriteStat?.addEventListener(
    "click",

    () => {
      showToast("Favorites coming soon.");
    }
  );

  document
    .getElementById("btnSaveEmailTemplate")
    ?.addEventListener("click", saveCurrentEmailTemplate);

  memorySearch?.addEventListener("input", async (e) => {
    const keyword = e.target.value.trim().toLowerCase();

    const history = await getIncidentHistory();

    if (!keyword) {
      showMemory(history);
      return;
    }

    const filtered = history.filter((item) => {
      return (
        (item.number || "").toLowerCase().includes(keyword) ||
        (item.shortDescription || "").toLowerCase().includes(keyword) ||
        (item.assignmentGroup || "").toLowerCase().includes(keyword) ||
        (item.assignedTo || "").toLowerCase().includes(keyword) ||
        (item.category || "").toLowerCase().includes(keyword) ||
        (item.subcategory || "").toLowerCase().includes(keyword)
      );
    });

    showMemory(filtered);
  });
  emailSearch?.addEventListener(
    "input",

    async (e) => {
      const keyword = e.target.value.trim().toLowerCase();

      const templates = await getEmailTemplates();

      const filtered = templates.filter((item) =>
        JSON.stringify(item)

          .toLowerCase()

          .includes(keyword)
      );

      showEmailTemplates(filtered);
    }
  );
}
// =========================================
// LOAD RECENT EMAIL TEMPLATES
// =========================================

async function loadRecentTemplates() {
  const templates = await getEmailTemplates();

  recentTemplatesContainer.innerHTML = "";

  if (!templates.length) {
    recentTemplatesContainer.innerHTML = `

            <div class="empty-state">

                No saved templates.

            </div>

        `;

    return;
  }

  templates
    .slice(-3)
    .reverse()
    .forEach((item) => {
      recentTemplatesContainer.innerHTML += `

                <div
                    class="recentTemplate"
                    data-id="${item.id}">

                    📧 ${item.title}

                </div>

            `;
    });
  document.querySelectorAll(".recentTemplate").forEach((card) => {
    card.addEventListener(
      "click",

      () => {
        copyRecentTemplate(card.dataset.id);
      }
    );
  });
}
// =========================================
// AI DOCUMENT COMPARISON WORKSPACE
// =========================================

function updateComparisonWorkspace(documents = [], comparison = null) {
  console.log("==========================================");
  console.log("AI DOCUMENT COMPARISON");
  console.log("Documents:", documents);
  console.log("Comparison:", comparison);
  console.log("==========================================");

  const viewer = document.getElementById("documentComparisonViewer");

  const status = document.getElementById("comparisonStatus");

  const summary = document.getElementById("comparisonSummaryContent");

  if (!viewer) {
    console.warn("documentComparisonViewer not found.");
    return;
  }

  if (!Array.isArray(documents) || documents.length < 2) {
    if (status) {
      status.textContent = "Select two or more documents to compare.";
    }

    viewer.innerHTML = `
            <div class="comparisonEmptyState">

                <div class="comparisonEmptyIcon">
                    ⚖
                </div>

                <div class="comparisonEmptyTitle">
                    Document Comparison
                </div>

                <div class="comparisonEmptyText">
                    At least two documents are required.
                </div>

            </div>
        `;

    if (summary) {
      summary.innerHTML = "Compare two or more documents to generate a detailed AI summary.";
    }

    return;
  }

  if (status) {
    status.textContent = `${documents.length} documents compared`;
  }

  // =====================================================
  // BUILD DOCUMENT DATA
  // =====================================================

  const profiles = documents.map((doc, index) => {
    const name = doc.fileName || doc.metadata?.fileName || doc.name || `Document ${index + 1}`;

    const type = doc.type || doc.metadata?.type || "document";

    const ai = doc.aiAnalysis || {};

    const content = doc.content || "";

    return {
      index,

      name,

      type,

      ai,

      content,

      facts: extractComparisonFacts(doc),
    };
  });

  console.log("COMPARISON PROFILES:", profiles);

  // =====================================================
  // CREATE COMPARISON FIELDS
  // =====================================================

  const fields = buildComparisonFields(profiles);

  // =====================================================
  // RENDER
  // =====================================================

  renderDocumentComparison(profiles, fields, viewer);

  // =====================================================
  // SUMMARY
  // =====================================================

  renderDetailedComparisonSummary(profiles, fields, comparison, summary);
}
// =========================================
// EXTRACT COMPARISON FACTS
// =========================================

function extractComparisonFacts(document) {
  const ai = document.aiAnalysis || {};

  const facts = [];

  const add = (label, value) => {
    if (value === undefined || value === null || value === "") {
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null && String(item).trim()) {
          facts.push({
            label,
            value: String(item).trim(),
          });
        }
      });

      return;
    }

    facts.push({
      label,

      value: String(value).trim(),
    });
  };

  // =====================================================
  // AI DOCUMENT INFORMATION
  // =====================================================

  add("Summary", ai.summary);

  add("Purpose", ai.purpose);

  add("People", ai.people);

  add("Service Desk Information", ai.serviceDeskInformation);

  add("Technical Information", ai.technicalInformation);

  add("Errors", ai.errors);

  add("Emails", ai.emails);

  add("Servers", ai.servers);

  add("Applications", ai.applications);

  add("Ticket Numbers", ai.ticketNumbers);

  add("URLs", ai.urls);

  add("Important Findings", ai.importantFindings);

  add("Image Description", ai.imageDescription);

  add("Relevant Evidence", ai.relevantEvidence);

  add("Incident Relevance", ai.incidentRelevance);

  // =====================================================
  // NORMALIZED SERVICE DESK DATA
  // =====================================================

  const normalized = document.data || {};

  const normalizedFields = [
    ["Incident Number", "incidentNumber"],

    ["User", "user"],

    ["Email", "email"],

    ["Company", "company"],

    ["Assignment Group", "assignmentGroup"],

    ["Assigned To", "assignedTo"],

    ["Priority", "priority"],

    ["Impact", "impact"],

    ["Urgency", "urgency"],

    ["State", "state"],

    ["Category", "category"],

    ["Subcategory", "subcategory"],

    ["Business Service", "businessService"],

    ["Server", "server"],

    ["Hostname", "hostname"],

    ["Device", "device"],

    ["Application", "application"],

    ["Configuration Item", "ci"],

    ["Knowledge Article", "kb"],
  ];

  normalizedFields.forEach(([label, key]) => {
    add(label, normalized[key]);
  });

  // =====================================================
  // RAW CONTENT FALLBACK
  // =====================================================

  if (!facts.length && document.content) {
    add("Document Content", document.content);
  }

  return facts;
}
// =========================================
// BUILD COMPARISON FIELDS
// =========================================

function buildComparisonFields(profiles) {
  const map = new Map();

  profiles.forEach((profile) => {
    profile.facts.forEach((fact) => {
      const key = fact.label.toLowerCase();

      if (!map.has(key)) {
        map.set(key, {
          label: fact.label,
          values: profiles.map(() => []),
        });
      }

      const field = map.get(key);

      field.values[profile.index].push(fact.value);
    });
  });

  return Array.from(map.values());
}
// =========================================
// RENDER DOCUMENT COMPARISON
// =========================================

// =========================================
// SIDE-BY-SIDE DOCUMENT COMPARISON
// =========================================

function renderDocumentComparison(profiles, fields, container) {
  if (!container) {
    return;
  }

  if (!profiles || profiles.length < 2) {
    container.innerHTML = `
            <div class="comparisonEmptyState">
                Select at least two documents.
            </div>
        `;

    return;
  }

  // =====================================================
  // BUILD UNIQUE CONTENT FOR EACH DOCUMENT
  // =====================================================

  const documentContents = profiles.map((profile) => {
    const seen = new Set();

    const values = [];

    profile.facts.forEach((fact) => {
      const value = String(fact.value || "").trim();

      if (!value) {
        return;
      }

      const normalized = normalizeComparisonText(value);

      if (!normalized) {
        return;
      }

      if (seen.has(normalized)) {
        return;
      }

      seen.add(normalized);

      values.push(value);
    });

    return values;
  });

  // =====================================================
  // ALL VALUES FROM ALL DOCUMENTS
  // =====================================================

  const allValues = documentContents.flat();

  // =====================================================
  // DOCUMENT COMPARISON CONTAINER
  // =====================================================

  let html = `

        <div
            class="comparisonSideBySide"
            style="
                grid-template-columns:
                repeat(${profiles.length}, minmax(0, 1fr));
            "
        >
    `;

  // =====================================================
  // DOCUMENT COLUMNS
  // =====================================================

  profiles.forEach((profile, documentIndex) => {
    const values = documentContents[documentIndex];

    html += `

                <div class="comparisonDocumentColumn">

                    <div class="comparisonDocumentHeader">

                        <div class="comparisonDocumentName">

                            ${escapeComparisonHTML(profile.name)}

                        </div>

                        <div class="comparisonDocumentType">

                            ${escapeComparisonHTML(profile.type)}

                        </div>

                    </div>


                    <div class="comparisonDocumentContent">

            `;

    if (!values.length) {
      html += `

                    <div class="comparisonUnavailable">
                        No readable content found.
                    </div>

                `;
    } else {
      values.forEach((value) => {
        const classification = classifyDocumentText(value, allValues);

        const highlighted = highlightDocumentText(value, allValues, documentIndex);

        html += `

                        <div
                            class="
                                comparisonTextBlock
                                ${classification}
                            "
                        >

                            ${highlighted}

                        </div>

                    `;
      });
    }

    html += `

                    </div>

                </div>

            `;
  });

  html += `

        </div>

    `;

  container.innerHTML = html;
}
// =========================================
// DOCUMENT TEXT CLASSIFICATION
// =========================================

function classifyDocumentText(value, allValues) {
  const normalized = normalizeComparisonText(value);

  if (!normalized) {
    return "";
  }

  const exactMatches = allValues.filter((other) => normalizeComparisonText(other) === normalized);

  if (exactMatches.length > 1) {
    return "comparisonTextMatch";
  }

  const related = allValues.some((other) => {
    const otherNormalized = normalizeComparisonText(other);

    if (otherNormalized === normalized) {
      return false;
    }

    return isRelatedComparisonText(value, other);
  });

  if (related) {
    return "comparisonTextRelated";
  }

  return "comparisonTextDifferent";
}

// =========================================
// CLASSIFY VALUE
// =========================================

function classifyComparisonValue(value, allValues) {
  const normalized = normalizeComparisonText(value);

  const others = allValues.filter((x) => normalizeComparisonText(x) !== normalized);

  const exact = allValues.some((x) => normalizeComparisonText(x) === normalized);

  if (exact) {
    return {
      className: "comparisonMatch",
    };
  }

  const related = others.some((x) => isRelatedComparisonText(value, x));

  if (related) {
    return {
      className: "comparisonRelated",
    };
  }

  return {
    className: "comparisonDifference",
  };
}
// =========================================
// TEXT SIMILARITY
// =========================================

function normalizeComparisonText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\w\s@.-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isRelatedComparisonText(left, right) {
  const a = new Set(normalizeComparisonText(left).split(" ").filter(Boolean));

  const b = new Set(normalizeComparisonText(right).split(" ").filter(Boolean));

  if (!a.size || !b.size) {
    return false;
  }

  let common = 0;

  a.forEach((word) => {
    if (b.has(word)) {
      common++;
    }
  });

  const ratio = common / Math.max(1, Math.min(a.size, b.size));

  return ratio >= 0.5;
}
// =========================================
// HIGHLIGHT COMPARISON TEXT
// =========================================

// =========================================
// WORD-LEVEL COMPARISON HIGHLIGHTING
// =========================================

function highlightComparisonText(value, allValues) {
  const text = String(value || "");

  if (!text.trim()) {
    return "";
  }

  const words = text.split(/(\s+)/);

  return words
    .map((word) => {
      if (!word.trim()) {
        return word;
      }

      const normalizedWord = normalizeComparisonText(word);

      if (!normalizedWord) {
        return escapeComparisonHTML(word);
      }

      let foundExact = false;
      let foundRelated = false;

      allValues.forEach((other) => {
        const otherWords = normalizeComparisonText(other).split(" ").filter(Boolean);

        if (otherWords.includes(normalizedWord)) {
          foundExact = true;
        }
      });

      if (foundExact) {
        return `

                <span class="comparisonWordMatch">

                    ${escapeComparisonHTML(word)}

                </span>

            `;
      }

      // Check whether this word is related
      // to content elsewhere.

      allValues.forEach((other) => {
        if (isRelatedComparisonText(word, other)) {
          foundRelated = true;
        }
      });

      if (foundRelated) {
        return `

                <span class="comparisonWordRelated">

                    ${escapeComparisonHTML(word)}

                </span>

            `;
      }

      return `

            <span class="comparisonWordDifferent">

                ${escapeComparisonHTML(word)}

            </span>

        `;
    })
    .join("");
}
// =========================================
// DOCUMENT TEXT HELPER
// =========================================

function highlightDocumentText(value, allValues, documentIndex) {
  return highlightComparisonText(value, allValues);
}
// =========================================
// HTML ESCAPE
// =========================================

function escapeComparisonHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
// =========================================
// DETAILED COMPARISON SUMMARY
// =========================================

function renderDetailedComparisonSummary(profiles, fields, comparison, container) {
  if (!container) {
    return;
  }

  const common = [];

  const different = [];

  const unique = [];

  fields.forEach((field) => {
    const populated = field.values
      .map((values, index) => ({
        index,
        values,
      }))
      .filter((x) => x.values.length);

    if (!populated.length) {
      return;
    }

    const uniqueValues = [
      ...new Set(populated.flatMap((x) => x.values.map(normalizeComparisonText))),
    ];

    if (uniqueValues.length === 1 && populated.length >= 2) {
      common.push({
        label: field.label,

        value: populated[0].values[0],
      });
    } else {
      different.push({
        label: field.label,

        values: populated.map((x) => ({
          document: profiles[x.index].name,

          values: x.values,
        })),
      });
    }

    populated.forEach((item) => {
      if (populated.length < profiles.length) {
        unique.push({
          document: profiles[item.index].name,

          label: field.label,

          values: item.values,
        });
      }
    });
  });

  const comparisonCount = comparison
    ? (comparison.similarities?.length || 0) + (comparison.differences?.length || 0)
    : 0;

  container.innerHTML = `

        <div class="comparisonSummarySection">

            <div class="comparisonSummarySectionTitle">
                🔎 Overview
            </div>

            <div class="comparisonSummaryText">

                ${profiles.length}
                documents were analyzed and compared.

                ${
                  comparisonCount
                    ? `<br>
                       ${comparisonCount}
                       comparison results were detected.`
                    : ""
                }

            </div>

        </div>


        <div class="comparisonSummarySection">

            <div class="comparisonSummarySectionTitle">
                🟢 Common Information
            </div>

            <div class="comparisonSummaryText">

                ${
                  common.length
                    ? common
                        .map(
                          (item) => `

                        <div>
                            <span class="comparisonMatch">
                                ${escapeComparisonHTML(item.value)}
                            </span>

                            —
                            ${escapeComparisonHTML(item.label)}
                        </div>

                    `
                        )
                        .join("")
                    : "No common structured information detected."
                }

            </div>

        </div>


        <div class="comparisonSummarySection">

            <div class="comparisonSummarySectionTitle">
                🔴 Differences
            </div>

            <div class="comparisonSummaryText">

                ${
                  different.length
                    ? different
                        .map(
                          (item) => `

                        <div style="margin-bottom:10px">

                            <b>
                                ${escapeComparisonHTML(item.label)}
                            </b>

                            ${item.values
                              .map(
                                (entry) => `

                                    <div>

                                        <span class="comparisonDifference">

                                            ${escapeComparisonHTML(entry.values.join(", "))}

                                        </span>

                                        —
                                        ${escapeComparisonHTML(entry.document)}

                                    </div>

                                `
                              )
                              .join("")}

                        </div>

                    `
                        )
                        .join("")
                    : "No major differences detected."
                }

            </div>

        </div>


        <div class="comparisonSummarySection">

            <div class="comparisonSummarySectionTitle">
                📌 Unique Information
            </div>

            <div class="comparisonSummaryText">

                ${
                  unique.length
                    ? unique
                        .map(
                          (item) => `

                        <div>

                            <b>
                                ${escapeComparisonHTML(item.document)}
                            </b>

                            —
                            ${escapeComparisonHTML(item.label)}

                            :

                            <span class="comparisonRelated">

                                ${escapeComparisonHTML(item.values.join(", "))}

                            </span>

                        </div>

                    `
                        )
                        .join("")
                    : "No unique structured information detected."
                }

            </div>

        </div>


        <div class="comparisonSummarySection">

            <div class="comparisonSummarySectionTitle">
                🧠 AI Investigation Summary
            </div>

            <div class="comparisonSummaryText">

                The compared documents were analyzed for
                common information, differences, related
                information and document-specific findings.

                ${
                  common.length
                    ? ` ${common.length}
                       common information groups were identified.`
                    : ""
                }

                ${
                  different.length
                    ? ` ${different.length}
                       information groups contain differences.`
                    : ""
                }

                ${
                  unique.length
                    ? ` ${unique.length}
                       document-specific findings were identified.`
                    : ""
                }

            </div>

        </div>

    `;
}

function renderComparisonPanel(id, items) {
  console.log("==========================================");
  console.log("Rendering Panel :", id);
  console.log(items);
  console.log("==========================================");

  const panel = document.getElementById(id);

  if (!panel) {
    console.warn("Panel not found:", id);
    return;
  }

  panel.innerHTML = "";

  if (!items || items.length === 0) {
    panel.innerHTML = `
            <div class="dashboard-empty">
                Nothing found.
            </div>
        `;

    return;
  }

  items.forEach((item, index) => {
    let title = "";
    let score = "";
    let reason = "";

    // =========================================
    // PAIR COMPARISON
    // =========================================

    if (item.left && item.right) {
      const leftName =
        item.left.fileName || item.left.metadata?.fileName || item.left.name || "File 1";

      const rightName =
        item.right.fileName || item.right.metadata?.fileName || item.right.name || "File 2";

      title = `${leftName} ↔ ${rightName}`;

      score = typeof item.score === "number" ? item.score : "";

      reason = item.reason || "No detailed comparison explanation available.";
    }

    // =========================================
    // FIELD / EVIDENCE RESULT
    // =========================================
    else if (item.title) {
      title = item.title;

      reason = item.reason || buildLocalComparisonReason(item, id);
    }

    // =========================================
    // FALLBACK
    // =========================================
    else {
      title = item.name || "Unknown";

      reason = item.reason || item.value || item.status || "No details available.";
    }

    // =========================================
    // LABEL
    // =========================================

    let matchLabel = "";

    if (typeof item.score === "number") {
      if (item.score >= 80) {
        matchLabel = "★★★★ High Match";
      } else if (item.score >= 50) {
        matchLabel = "★★★ Medium Match";
      } else {
        matchLabel = "★★ Low Match";
      }
    } else if (id === "comparisonSimilarities") {
      matchLabel = "★★★★ Match";
    } else if (id === "comparisonDifferences") {
      matchLabel = "⚠ Difference";
    } else if (id === "comparisonConflicts") {
      matchLabel = "❌ Conflict";
    } else if (id === "comparisonMissing") {
      matchLabel = "⚠ Missing";
    } else {
      matchLabel = "Evidence";
    }

    // =========================================
    // CARD
    // =========================================

    const detailsId = `${id}-details-${index}`;

    const card = document.createElement("div");

    card.className = "comparisonCard";

    card.innerHTML = `

            <div class="compareHeader">

                <div class="compareHeaderInfo">

                    <div class="compareTitle">

                        ${title}

                    </div>

                    <div class="compareScore">

                        ${score !== "" ? `${score}% ` : ""}

                        ${matchLabel}

                    </div>

                </div>

                <button
                    type="button"
                    class="viewAIButton"
                    data-details-id="${detailsId}">

                    View

                </button>

            </div>

            <div
                id="${detailsId}"
                class="compareDetails hidden">

                ${reason}

            </div>

        `;

    panel.appendChild(card);
  });

  // =========================================
  // VIEW BUTTON EVENTS
  // =========================================

  panel.querySelectorAll(".viewAIButton").forEach((button) => {
    button.addEventListener("click", () => {
      const details = document.getElementById(button.dataset.detailsId);

      if (!details) {
        console.warn("Details element not found:", button.dataset.detailsId);

        return;
      }

      details.classList.toggle("hidden");

      button.textContent = details.classList.contains("hidden") ? "View" : "Hide";
    });
  });
}

// =========================================
// LOCAL DETAIL BUILDER
// =========================================

function buildLocalComparisonReason(item, panelId) {
  const files = Array.isArray(item.files) ? item.files : [];

  const label = String(item.title || "")
    .replace("✅", "")
    .replace("⚠", "")
    .replace("❌", "")
    .trim();

  // =========================================
  // FILE-BY-FILE INFORMATION
  // =========================================

  let fileDetails = "";

  if (files.length) {
    fileDetails = files
      .map((file) => {
        const fileName = file.file || file.name || "Unknown file";

        const value = file.value || "(No value detected)";

        return `

                    <div class="comparisonFileRow">

                        <div class="comparisonFileName">

                            📄 ${escapeComparisonHTML(fileName)}

                        </div>

                        <div class="comparisonFileValue">

                            ${escapeComparisonHTML(value)}

                        </div>

                    </div>

                `;
      })
      .join("");
  } else {
    fileDetails = `

            <div class="comparisonFileValue">

                No file-by-file data was provided.

            </div>

        `;
  }

  // =========================================
  // TYPE
  // =========================================

  let explanation = "";

  if (panelId === "comparisonSimilarities") {
    explanation = `

            <div class="comparisonConclusion match">

                <b>✅ Why is this similar?</b>

                <br><br>

                The same
                <b>${escapeComparisonHTML(label)}</b>
                value was detected in multiple
                documents.

            </div>

        `;
  } else if (panelId === "comparisonDifferences") {
    explanation = `

            <div class="comparisonConclusion difference">

                <b>⚠ Why is this different?</b>

                <br><br>

                Different
                <b>${escapeComparisonHTML(label)}</b>
                values were detected across the
                documents.

                <br><br>

                This means the documents do not completely
                agree on this information.

            </div>

        `;
  } else if (panelId === "comparisonMissing") {
    explanation = `

            <div class="comparisonConclusion missing">

                <b>📌 Missing / Unique Information</b>

                <br><br>

                This information was detected in one
                document but was not detected in the
                other compared documents.

            </div>

        `;
  } else if (panelId === "comparisonConflicts") {
    explanation = `

            <div class="comparisonConclusion conflict">

                <b>❌ Conflict Detected</b>

                <br><br>

                The documents contain conflicting
                information.

            </div>

        `;
  } else {
    explanation = `

            <div class="comparisonConclusion">

                <b>🔎 Evidence</b>

                <br><br>

                This information was extracted from
                the source document.

            </div>

        `;
  }

  // =========================================
  // FINAL DETAIL
  // =========================================

  return `

        <div class="comparisonDetailBlock">

            <div class="detailSectionTitle">

                🔍 What was compared?

            </div>

            <div class="comparisonExplanation">

                ${escapeComparisonHTML(label)}

            </div>

            <br>

            <div class="detailSectionTitle">

                📄 File-by-file evidence

            </div>

            <div class="comparisonFileList">

                ${fileDetails}

            </div>

            <br>

            ${explanation}

        </div>

    `;
}

// =========================================
// HTML ESCAPE
// =========================================

// ==========================================
// UPDATE INCIDENT INFORMATION
// ==========================================

function updateIncidentInformation(data = {}) {
  console.log("updateIncidentInformation data:", data);

  const attachments = data.attachments || [];
  const knowledge = data.knowledge || [];
  const tags = data.tags || [];
  const emails = data.context?.communications || [];
  console.log("===== UPDATE INCIDENT INFO =====");
  console.log({
    attachments,
    knowledge,
    tags,
    emails,
  });

  // -------------------------
  // KB
  // -------------------------
  console.log("KB:", knowledge);
  console.log("Emails:", emails);
  console.log("Attachments:", attachments);
  setStatus(
    "kbStatus",
    knowledge.length ? knowledge.map((k) => k.number).join(", ") : "None",
    knowledge.length > 0
  );

  // -------------------------
  // Tags
  // -------------------------

  setStatus(
    "tagStatus",
    tags.length ? tags.map((t) => t.name).join(", ") : "None",
    tags.length > 0
  );

  // -------------------------
  // Reset
  // -------------------------

  setStatus("emailStatus", emails.length ? `${emails.length} Email(s)` : "None", emails.length > 0);
  setStatus("pdfStatus", "None", false);
  setStatus("wordStatus", "None", false);
  setStatus("excelStatus", "None", false);
  setStatus("imageStatus", "None", false);
  setStatus("logStatus", "None", false);

  attachments.forEach((file) => {
    const type = (file.parsed?.type || file.type || "").toLowerCase();

    const filename = (file.name || "").toLowerCase();

    // Email
    if (
      ["email", "eml", "msg"].includes(type) ||
      filename.endsWith(".eml") ||
      filename.endsWith(".msg")
    ) {
      setStatus("emailStatus", file.name, true);
    }

    // PDF
    if (type === "pdf" || filename.endsWith(".pdf")) {
      setStatus("pdfStatus", file.name, true);
    }

    // Word
    if (type === "word" || filename.endsWith(".docx") || filename.endsWith(".doc")) {
      setStatus("wordStatus", file.name, true);
    }

    // Excel
    if (type === "excel" || filename.endsWith(".xlsx") || filename.endsWith(".xls")) {
      setStatus("excelStatus", file.name, true);
    }

    // Images
    if (
      type === "image" ||
      filename.endsWith(".png") ||
      filename.endsWith(".jpg") ||
      filename.endsWith(".jpeg")
    ) {
      const images = attachments.filter((file) => {
        const name = (file.name || "").toLowerCase();

        return name.endsWith(".png") || name.endsWith(".jpg") || name.endsWith(".jpeg");
      });

      setStatus(
        "imageStatus",
        images.length ? images.map((x) => x.name).join(", ") : "None",
        images.length > 0
      );

      return;
    }

    // Logs
    if (type === "text" || filename.endsWith(".log") || filename.endsWith(".txt")) {
      setStatus("logStatus", file.name, true);
    }
  });
}
// ==========================================
// SET INCIDENT STATUS
// ==========================================

function setStatus(id, value, found = true) {
  const el = document.getElementById(id);

  if (!el) return;

  if (found) {
    el.classList.remove("red");
    el.classList.add("green");

    el.textContent = value;
  } else {
    el.classList.remove("green");
    el.classList.add("red");

    el.textContent = value || "None";
  }
}
// =========================================
// COPY RECENT TEMPLATE
// =========================================

async function copyRecentTemplate(id) {
  const templates = await getEmailTemplates();

  const template = templates.find((item) => item.id === id);

  if (!template) {
    return;
  }

  await navigator.clipboard.writeText(template.email);

  showToast("📋 Template copied to clipboard");
}
// =========================================
// LOAD CURRENT TAB
// =========================================

async function loadCurrentTab() {
  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });

  if (!tab) return;

  currentPage.textContent = tab.url;

  chrome.runtime.sendMessage(
    {
      type: "ENSURE_CONTENT_SCRIPT",
      tabId: tab.id,
    },
    (result) => {
      if (!result?.success) {
        console.error("Unable to initialize content script.");
        return;
      }

      chrome.tabs.sendMessage(
        tab.id,
        {
          type: "GET_ATTACHMENTS",
        },
        (response) => {
          console.log("FULL RESPONSE");
          console.log(JSON.stringify(response, null, 2));
          if (chrome.runtime.lastError) {
            console.error(chrome.runtime.lastError);
            return;
          }

          const container = document.getElementById("attachmentDashboard");

          if (!container) return;

          const attachments = response?.attachments || [];

          const knowledge = response?.knowledge || [];

          const tags = response?.tags || [];

          currentAttachments = attachments;

          window.currentKnowledge = knowledge;

          window.currentTags = tags;

          console.log("Knowledge:", knowledge);
          console.log("Tags:", tags);
          const compareButton = document.getElementById("btnCompareAttachments");

          if (compareButton) {
            compareButton.disabled = attachments.length < 2;
          }

          if (!attachments.length) {
            container.innerHTML = '<div class="dashboard-empty">No attachments found.</div>';
            return;
          }

          container.innerHTML = attachments
            .map(
              (a, index) => `
                <label class="attachmentRow">
    <input
        type="checkbox"
        class="attachmentCheckbox"
        data-index="${index}">
    <span>📎 ${a.name}</span>
</label>
              `
            )
            .join("");
        }
      );
    }
  );
}
// =========================================
// TOP NAVIGATION
// =========================================

function setActiveNavigation(buttonId) {
  document.querySelectorAll(".tab").forEach((btn) => btn.classList.remove("active"));

  document.getElementById(buttonId)?.classList.add("active");
}
function showComparisonTab(tab) {
  document.querySelectorAll(".comparisonPanel").forEach((p) => p.classList.add("hidden"));

  document.getElementById(tab)?.classList.remove("hidden");
}
function loadComparisonDemo() {
  document.getElementById("comparisonSimilarities").innerHTML = `

<div class="compareCard">

<div class="compareTitle">
✅ Similar Incident Information
</div>

<div class="compareValue">

Incident Number matched

<br>

User matched

<br>

Server matched

<br>

Priority matched

</div>

</div>

`;

  document.getElementById("comparisonDifferences").innerHTML = `

<div class="compareCard">

<div class="compareTitle">
⚠ Differences
</div>

<div class="compareValue">

PDF says Priority High

<br>

Email says Priority Medium

</div>

</div>

`;

  document.getElementById("comparisonConflicts").innerHTML = `

<div class="compareCard">

<div class="compareTitle">
❌ Conflict
</div>

<div class="compareValue">

Screenshot shows Error 500

<br>

Log shows Error 403

</div>

</div>

`;

  document.getElementById("comparisonMissing").innerHTML = `

<div class="compareCard">

<div class="compareTitle">
📄 Missing Information
</div>

<div class="compareValue">

KB Article

<br>

Logs

<br>

Root Cause

</div>

</div>

`;

  document.getElementById("comparisonEvidence").innerHTML = `

<div class="compareCard">

<div class="compareTitle">
🔍 Evidence
</div>

<div class="compareValue">

OCR detected

0x80070005

<br>

Confidence 98%

</div>

</div>

`;
}
// ==========================================
// COMPARISON TAB EVENTS
// ==========================================

function initializeComparisonTabs() {
  document.querySelectorAll(".dashboard-tab").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".dashboard-tab").forEach((tab) => tab.classList.remove("active"));

      button.classList.add("active");

      document
        .querySelectorAll(".comparisonPanel")
        .forEach((panel) => panel.classList.add("hidden"));

      document.getElementById(button.dataset.target)?.classList.remove("hidden");
    });
  });
}
// =========================================
// SHOW SECTION
// =========================================

function showSection(section) {
  dashboardSection?.classList.add("hidden");
  incidentSection?.classList.add("hidden");
  aiSection?.classList.add("hidden");
  memorySection?.classList.add("hidden");
  settingsSection?.classList.add("hidden");
  emailTemplatesSection?.classList.add("hidden");

  switch (section) {
    case "dashboard":
      dashboardSection?.classList.remove("hidden");
      setActiveNavigation("btnDashboard");
      break;

    case "incident":
      incidentSection?.classList.remove("hidden");
      setActiveNavigation("btnIncident");
      break;

    case "ai":
      aiSection?.classList.remove("hidden");
      setActiveNavigation("btnAI");
      break;

    case "memory":
      memorySection?.classList.remove("hidden");
      setActiveNavigation("btnMemory");
      break;

    case "emailTemplates":
      emailTemplatesSection?.classList.remove("hidden");
      setActiveNavigation("btnEmailTemplates");
      break;

    case "settings":
      settingsSection?.classList.remove("hidden");
      setActiveNavigation("btnSettings");
      break;
  }
}
// =========================================
// SET CURRENT AI TYPE
// =========================================

function setCurrentAIType(type) {
  currentAIType = type;

  updateAIButtons();
}
// =========================================
// UPDATE AI ACTION BUTTONS
// =========================================

function updateAIButtons() {
  const btnInsertWork = document.getElementById("btnInsertWorkNotes");
  const btnInsertClose = document.getElementById("btnInsertCloseNotes");
  const btnSaveTemplate = document.getElementById("btnSaveEmailTemplate");

  btnInsertWork?.classList.add("hidden");
  btnInsertClose?.classList.add("hidden");
  btnSaveTemplate?.classList.add("hidden");

  switch (currentAIType) {
    case "workNotes":
      btnInsertWork?.classList.remove("hidden");
      break;

    case "closeNotes":
      btnInsertClose?.classList.remove("hidden");
      break;

    case "email":
      btnSaveTemplate?.classList.remove("hidden");
      break;
  }
}
// =========================================
// SHOW AI ACTION BAR
// =========================================

function showAIActionBar() {
  aiActionBar?.classList.remove("hidden");

  updateAIButtons();
}

// =========================================
// HIDE AI ACTION BAR
// =========================================

function hideAIActionBar() {
  aiActionBar?.classList.add("hidden");
}
// =========================================
// SHOW AI SECTION
// =========================================

function showAISection() {
  showSection("ai");

  if (currentAIResponse) {
    renderAIResponse(currentAIResponse);

    showAIActionBar();
  } else {
    hideAIActionBar();
  }
}

// =========================================
// ANALYZE INCIDENT
// =========================================

async function analyzeIncident() {
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });

    if (!tab) {
      alert("No active tab found.");

      return;
    }

    // ---------------------------------
    // Ensure content script is injected
    // ---------------------------------

    const ensure = await chrome.runtime.sendMessage({
      type: "ENSURE_CONTENT_SCRIPT",

      tabId: tab.id,
    });

    if (!ensure || !ensure.success) {
      alert("Unable to inject content script.");

      return;
    }

    // Give Chrome a moment after injection
    await new Promise((resolve) => setTimeout(resolve, 1500));

    // ---------------------------------
    // Read ServiceNow page
    // ---------------------------------

    const response = await chrome.tabs.sendMessage(
      tab.id,

      {
        type: "ANALYZE_PAGE",
      }
    );

    console.log("Incident Response:", response);
    // ==========================================
    // SAVE INCIDENT CONTEXT DATA
    // ==========================================

    // =========================================
    // LOAD ATTACHMENTS FOR AI
    // =========================================

    const incidentAttachments = response?.context?.attachments || [];

    console.log("SERVICE NOW ATTACHMENTS:", incidentAttachments);

    currentAttachments = await prepareAttachmentsForAI(incidentAttachments);

    console.log("AI READY ATTACHMENTS:", currentAttachments);

    console.log("========== SIDE PANEL RESPONSE ==========");
    console.log(response);
    console.log("success:", response?.success);
    console.log("parsedRecord:", response?.parsedRecord);
    console.log("record:", response?.record);
    console.log("incident:", response?.incident);
    console.log("context:", response?.context);
    console.log("========================================");
    console.log("========== RESPONSE ==========");
    console.log(response);
    console.log("response.record =", response.record);
    console.log("response.parsedRecord =", response.parsedRecord);
    console.log("response.incident =", response.incident);
    console.log("==============================");

    if (!response || !response.success) {
      alert("Unable to read ServiceNow record.");
      return;
    }

    if (!response.parsedRecord && !response.record) {
      alert("No supported ServiceNow record found.");
      return;
    }
    console.log("========== FULL RESPONSE ==========");
    console.log(response);
    console.log("==================================");

    // Use the new architecture if available,
    // otherwise fall back to the existing one.
    const parsedRecord = response.parsedRecord || {
      record: response.record,
      incident: response.incident,
      page: response.page,
      text: response.text,
      extractedFields: response.extractedFields || [],
      fieldCount: response.fieldCount || 0,
    };
    // =========================================
    // RESET AI CHAT FOR NEW INCIDENT
    // =========================================

    aiChatHistory = [];

    if (aiChatMessages) {
      aiChatMessages.innerHTML = "";
    }

    currentIncident = {
      ...(parsedRecord.incident || {}),
      fields: response.context?.fields?.length
        ? response.context.fields
        : parsedRecord.extractedFields || [],
      fieldCount:
        response.context?.fieldCount ??
        parsedRecord.fieldCount ??
        parsedRecord.extractedFields?.length ??
        0,
    };
    // Reset AI chat for the new incident
    aiChatConversation = [];
    aiChatBusy = false;
    // =========================================
    // Universal Record Model
    // =========================================

    currentRecordModel = response.recordModel;
    currentContext = response.context;
    console.log("Communications:");
    console.log(response.context.communications);
    console.log("========== CURRENT CONTEXT ==========");
    console.log(currentContext);
    window.currentContext = response.context || {};

    window.currentTimeline = response.context?.timeline || [];
    window.currentEmails = response.context?.communications || [];
    window.currentWorkNotes = response.context?.workNotes || [];
    window.currentFieldChanges = response.context?.fieldChanges || [];

    console.log("Emails:", window.currentEmails.length);

    console.log("TIMELINE");
    console.log(currentContext.timeline);

    console.log("WORK NOTES");
    console.log(currentContext.workNotes);

    console.log("EMAILS");
    console.log(currentContext.communications);

    console.log("FIELD CHANGES");
    console.log(currentContext.fieldChanges);

    console.log("========== RECORD MODEL ==========");
    console.log(currentRecordModel);

    window.recordModel = currentRecordModel;

    console.log("========== PARSED RECORD ==========");
    console.log(parsedRecord);
    console.log("parsedRecord keys:", Object.keys(parsedRecord));
    console.log("record:", parsedRecord.record);
    console.log("context:", response.context);
    console.log("context.fields:", response.context.fields);
    console.log("context.fieldCount:", response.context.fieldCount);
    console.log("========== AI CONTEXT ==========");
    console.log(response.context);

    console.log("========== INCIDENT FIELDS ==========");

    console.table(
      parsedRecord.extractedFields.map((field) => ({
        name: field.name,
        value: field.value,
      }))
    );

    console.log("====================================");

    console.log("Current Incident:", currentIncident);

    if (currentIncident) {
      console.log("Incident Fields:", currentIncident.fields);
    } else {
      console.log("No incident object returned.");
    }

    renderIncident();
    updateIncidentInformation({
      attachments: currentAttachments || [],
      knowledge: window.currentKnowledge || [],
      tags: window.currentTags || [],
      context: currentContext || {},
    });

    showSection("incident");
  } catch (error) {
    console.error(error);

    alert(error.message);
  }
}
async function discoverActivity() {
  const [tab] = await chrome.tabs.query({
    active: true,

    currentWindow: true,
  });

  await chrome.tabs.sendMessage(tab.id, {
    type: "DISCOVER_ACTIVITY",
  });
}

// =========================================
// FIND FIELD BY ALIASES
// =========================================
function escapeHtml(text) {
  if (!text) return "";

  return text

    .replace(/&/g, "&amp;")

    .replace(/</g, "&lt;")

    .replace(/>/g, "&gt;")

    .replace(/"/g, "&quot;")

    .replace(/'/g, "&#039;");
}
function createAccordion(title, subtitle, body) {
  return `

<div class="itemAccordion">

    <div class="itemHeader">

        <div>

            <div class="itemTitle">

                ${title}

            </div>

            ${
              subtitle
                ? `

            <div class="itemSubTitle">

                ${subtitle}

            </div>

            `
                : ""
            }

        </div>

        <div class="itemArrow">

            ▶

        </div>

    </div>

    <div class="itemContent">

        ${body}

    </div>

</div>

`;
}

function findFieldByAliases(aliases) {
  const normalize = (text) =>
    (text || "")
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace(/[()/_.-]/g, "")
      .trim();

  const normalizeValue = (value) => {
    if (value === null || value === undefined) {
      return "";
    }

    if (typeof value === "object") {
      return String(
        value.displayValue ??
        value.display_value ??
        value.name ??
        value.label ??
        value.value ??
        ""
      ).trim();
    }

    return String(value).trim();
  };

  /*
   * ServiceNow reference fields commonly contain:
   *
   *   value        = sys_id
   *   displayValue = human-readable value
   *
   * The Incident Information panel must display the
   * human-readable value, not the sys_id.
   */
  const isLikelySysId = (value) => {
    const normalized = normalizeValue(value);

    return /^[a-f0-9]{32}$/i.test(normalized);
  };

  const getDisplayValue = (field) => {
    if (!field || typeof field !== "object") {
      return "";
    }

    const directDisplay =
      field.displayValue ??
      field.display_value ??
      field.display ??
      field.text ??
      field.label ??
      "";

    const display = normalizeValue(directDisplay);

    if (display && !isLikelySysId(display) && display.toLowerCase() !== "on") {
      return display;
    }

    const value = normalizeValue(field.value);

    if (value && !isLikelySysId(value) && value.toLowerCase() !== "on") {
      return value;
    }

    return "";
  };

  const matches = currentIncident.fields.filter((field) => {
    const candidates = [
      field.name,
      field.id,
      field.originalName,
      field.label,
      field.fieldName,
      field.field_name,
    ]
      .filter(Boolean)
      .map(normalize);

    return aliases.some((alias) =>
      candidates.includes(normalize(alias))
    );
  });

  if (!matches.length) {
    return null;
  }

  /*
   * Prefer the real incident description field.
   */
  const preferred = matches.find(
    (field) =>
      field.id === "incident.description" &&
      getDisplayValue(field)
  );

  if (preferred) {
    return {
      ...preferred,
      value: getDisplayValue(preferred),
      displayValue: getDisplayValue(preferred),
    };
  }

  /*
   * CRITICAL:
   *
   * Prefer a ServiceNow field that has an actual display
   * value over one whose value is only a 32-character sys_id.
   *
   * This fixes reference fields such as:
   *
   * Caller
   * Assignment Group
   * Assigned To
   * Configuration Item
   * Opened By
   */
  const displayMatch = matches.find((field) => {
    const display = getDisplayValue(field);

    return Boolean(display);
  });

  if (displayMatch) {
    const display = getDisplayValue(displayMatch);

    console.log(
      "INCIDENT UI DISPLAY VALUE:",
      {
        name: displayMatch.name,
        id: displayMatch.id,
        rawValue: displayMatch.value,
        displayValue:
          displayMatch.displayValue ??
          displayMatch.display_value ??
          "",
        renderedValue: display,
      }
    );

    return {
      ...displayMatch,
      value: display,
      displayValue: display,
    };
  }

  /*
   * Last fallback:
   * preserve the existing behavior for fields that are not
   * ServiceNow reference fields.
   */
  const valid = matches.find((field) => {
    const value = normalizeValue(field.value);

    return (
      value &&
      value.toLowerCase() !== "on"
    );
  });

  if (valid) {
    return valid;
  }

  return matches[0];
}

// =========================================
// RENDER INCIDENT
// =========================================

function renderIncident() {
  document.querySelectorAll(".accordionHeader").forEach((header) => {
    header.onclick = () => {
      const body = header.nextElementSibling;

      body.style.display = body.style.display === "block" ? "none" : "block";

      header.innerHTML =
        body.style.display === "block"
          ? header.innerHTML.replace("▶", "▼")
          : header.innerHTML.replace("▼", "▶");
    };
  });
  incidentContainer.innerHTML = "";

  if (!currentIncident || !currentIncident.fields || currentIncident.fields.length === 0) {
    incidentContainer.innerHTML = `
            <div class="empty-state">
                No incident information found.
            </div>
        `;

    return;
  }

  const groups = [
    {
      title: "📋 General Information",
      fields: [
        {
          title: "Number",
          aliases: ["number"],
        },
        {
          title: "Caller",
          aliases: ["caller", "caller id", "requested by", "requested for", "requestedFor"],
        },
        {
          title: "Company",
          aliases: ["company"],
        },
        {
          title: "Location",
          aliases: ["location", "site"],
        },
        {
          title: "Department",
          aliases: ["department"],
        },
        {
          title: "Country",
          aliases: ["country"],
        },
        {
          title: "Time Zone",
          aliases: ["time zone", "timezone", "timeZone"],
        },
      ],
    },

    {
      title: "👨‍💻 Assignment",
      fields: [
        {
          title: "Opened",
          aliases: ["opened", "opened at", "requested by date", "openedAt"],
        },
        {
          title: "Opened By",
          aliases: ["opened by", "openedBy"],
        },
        {
          title: "Assignment Group",
          aliases: ["assignment group", "assignmentGroup"],
        },
        {
          title: "Assigned To",
          aliases: ["assigned to", "assignedTo"],
        },
        {
          title: "State",
          aliases: ["state"],
        },
        {
          title: "Substate",
          aliases: ["substate", "subState"],
        },
      ],
    },

    {
      title: "⚡ Priority & Classification",
      fields: [
        {
          title: "Priority",
          aliases: ["priority"],
        },
        {
          title: "Impact",
          aliases: ["impact", "risk"],
        },
        {
          title: "Urgency",
          aliases: ["urgency"],
        },
        {
          title: "Business Service",
          aliases: ["business service", "businessService"],
        },
        {
          title: "Configuration Item",
          aliases: ["configuration item", "configurationItem", "cmdb ci"],
        },
        {
          title: "Category",
          aliases: ["category", "change type", "catalog item", "catalogItem"],
        },
        {
          title: "Subcategory",
          aliases: ["subcategory", "sub category", "category type", "subCategory"],
        },
      ],
    },

    {
      title: "📝 Description",
      fields: [
        {
          title: "Short Description",
          aliases: ["short description", "shortDescription"],
        },
        {
          title: "Description",
          aliases: ["description"],
        },
      ],
    },

    {
      title: "📒 Notes",
      fields: [
        {
          title: "Work Notes",
          aliases: ["work notes", "workNotes"],
        },
      ],
    },
    {
      title: "📧 Email History",
      fields: [
        {
          title: "Email History",
          aliases: ["emailHistory"],
        },
      ],
    },
    {
      title: "🔄 Field Changes",
      fields: [
        {
          title: "Field Changes",
          aliases: ["fieldChanges"],
        },
      ],
    },
    {
      title: "✅ Closure",
      fields: [
        {
          title: "Close Code",
          aliases: ["close code", "completion code", "closure code", "closeCode"],
        },
        {
          title: "Close Notes",
          aliases: ["close notes", "closeNotes"],
        },
      ],
    },
  ];

  console.log("========== ALL FIELD NAMES ==========");

  currentIncident.fields.forEach((field) => {
    console.log(field.name, "=>", field.value);
  });

  console.log("=====================================");

  groups.forEach((group) => {
    console.log("Rendering group:", group.title);

    const card = document.createElement("div");

    card.className = "incident-card";

    card.innerHTML = `
            <div class="incident-card-title">
                ${group.title}
            </div>
        `;

    let hasFields = false;

    group.fields.forEach((item) => {
      console.log("Looking for:", item.title);

      // ==========================================
      // EMAIL HISTORY
      // ==========================================

      if (item.title === "Email History") {
        const emails = window.currentEmails || [];

        if (!emails.length) {
          return;
        }

        hasFields = true;

        card.innerHTML += `

<div class="incidentField">

    <div class="fieldHeader">

        <div class="fieldIcon">📧</div>

        <div class="fieldTitle">

            Email History (${emails.length})

        </div>

    </div>

    ${(() => {
      const sent = emails.filter((e) => e.type === "Email sent");
      const received = emails.filter((e) => e.type === "Email received");

      return `

<div class="accordion">

    <div class="accordionHeader">

        ▶ Sent Emails (${sent.length})

    </div>

    <div class="accordionBody">

        <div class="emailTimeline">

            ${sent
              .map(
                (email) => `

            <div class="emailCard">

                <div class="emailType">
                    ${email.type}
                </div>

                <div class="emailDate">
                    ${email.date}
                </div>

                <div class="emailSubject">
                    ${email.subject || "(No Subject)"}
                </div>

                <div class="emailFrom">
                    <b>From:</b> ${email.from || "-"}
                </div>

                <div class="emailTo">
                    <b>To:</b> ${email.to || "-"}
                </div>

                ${
                  email.cc
                    ? `
                <div class="emailCc">
                    <b>CC:</b> ${email.cc}
                </div>
                `
                    : ""
                }

                <div class="emailBody">
                    ${email.body || "(No Body)"}
                </div>

            </div>

            `
              )
              .join("")}

        </div>

    </div>

</div>

<br>

<div class="accordion">

    <div class="accordionHeader">

        ▶ Received Emails (${received.length})

    </div>

    <div class="accordionBody">

        <div class="emailTimeline">

            ${received
              .map(
                (email) => `

            <div class="emailCard">

                <div class="emailType">
                    ${email.type}
                </div>

                <div class="emailDate">
                    ${email.date}
                </div>

                <div class="emailSubject">
                    ${email.subject || "(No Subject)"}
                </div>

                <div class="emailFrom">
                    <b>From:</b> ${email.from || "-"}
                </div>

                <div class="emailTo">
                    <b>To:</b> ${email.to || "-"}
                </div>

                ${
                  email.cc
                    ? `
                <div class="emailCc">
                    <b>CC:</b> ${email.cc}
                </div>
                `
                    : ""
                }

                <div class="emailBody">
                    ${email.body || "(No Body)"}
                </div>

            </div>

            `
              )
              .join("")}

        </div>

    </div>

</div>

`;
    })()}

</div>

`;

        return;
      }
      // ==========================================
      // FIELD CHANGES
      // ==========================================

      if (item.title === "Field Changes") {
        const changes = window.currentFieldChanges || [];

        if (!changes.length) {
          return;
        }

        hasFields = true;

        card.innerHTML += `

<div class="incidentField">

    <div class="fieldHeader">

        <div class="fieldIcon">🔄</div>

        <div class="fieldTitle">

            Field Changes (${changes.length})

        </div>

    </div>

    <div class="accordion">

    <div class="accordionHeader">

        ▶ Click to View

    </div>

    <div class="accordionBody">

        <div class="fieldChangesTimeline">

            ${changes
              .map(
                (change) => `

            <div class="timelineCard">

                <div class="timelineDate">

                    ${change.date || ""}

                </div>

                <div class="timelineAuthor">

                    ${change.author || ""}

                </div>

                ${change.fields
                  .map(
                    (field) => `

                    <div class="fieldChangeRow">

                        <div class="changeName">

                            <b>${escapeHtml(field.field)}</b>

                        </div>

                        ${
                          field.oldValue !== undefined
                            ? `
                            <div class="oldValue">

                                ${escapeHtml(field.oldValue || "(empty)")}

                            </div>

                            <div class="changeArrow">

                                ↓

                            </div>

                            <div class="newValue">

                                ${escapeHtml(field.newValue || "(empty)")}

                            </div>
                            `
                            : `
                            <div class="newValue">

                                ${escapeHtml(field.value || "(empty)")}

                            </div>
                            `
                        }

                    </div>

                `
                  )
                  .join("")}

            </div>

            `
              )
              .join("")}

        </div>

    </div>

</div>

</div>

`;

        return;
      }
      // ==========================================
      // NORMAL FIELD
      // ==========================================

      // ==========================================
      // WORK NOTES
      // ==========================================

      if (item.title === "Work Notes" && currentContext?.workNotes?.length) {
        hasFields = true;

        card.innerHTML += `

<div class="incidentField">

    <div class="fieldHeader">

        <div class="fieldIcon">📝</div>

        <div class="fieldTitle">

            Work Notes (${currentContext.workNotes.length})

        </div>

    </div>

    <div class="accordion">

   <div class="accordionHeader">

    ▶ Click to View

</div>

    <div class="accordionBody">

        <div class="workNotesTimeline">

          ${currentContext.workNotes
            .map(
              (note, index) => `

<div class="itemAccordion">

    <div class="itemHeader">

        <div>

            <div class="itemTitle">

                ${note.date}

            </div>

            <div class="itemSubTitle">

                ${note.author}

            </div>

        </div>

        <div class="itemArrow">▶</div>

    </div>

    <div class="itemContent">

        ${escapeHtml(note.body || "(No text)")}

    </div>

</div>

`
            )
            .join("")}

        </div>

    </div>

</div>

`;

        return;
      }

      // ==========================================
      // NORMAL FIELD
      // ==========================================

      const field = findFieldByAliases(item.aliases);

      console.log("Matched:", field);

      if (!field) return;

      hasFields = true;

      card.innerHTML += `

<div class="incidentField">

    <div class="fieldHeader">

        <div class="fieldIcon">📌</div>

        <div class="fieldTitle">
            ${item.title}
        </div>

    </div>

    <div class="fieldContent">
        ${escapeHtml(field.value)}
    </div>

</div>

`;
    });

    if (hasFields) {
      incidentContainer.appendChild(card);
    }
  });
  document.querySelectorAll(".accordionHeader").forEach((header) => {
    header.onclick = () => {
      const body = header.nextElementSibling;

      body.style.display = body.style.display === "block" ? "none" : "block";

      header.innerHTML =
        body.style.display === "block"
          ? header.innerHTML.replace("▶", "▼")
          : header.innerHTML.replace("▼", "▶");
    };
  });
  document.querySelectorAll(".itemHeader").forEach((header) => {
    header.onclick = () => {
      const accordion = header.parentElement;

      accordion.classList.toggle("open");
    };
  });
}

// =========================================
// BUILD INCIDENT HISTORY RECORD
// =========================================

function buildIncidentHistoryRecord() {
  if (!currentIncident || !currentIncident.fields) {
    return null;
  }

  // Create a fast lookup table
  const fieldMap = {};

  currentIncident.fields.forEach((field) => {
    fieldMap[field.name] = field.value;
  });

  return {
    number: fieldMap.number || "",

    shortDescription: fieldMap.shortDescription || "",

    description: fieldMap.description || "",

    caller: fieldMap.caller || "",

    category: fieldMap.category || "",

    subcategory: fieldMap.subcategory || "",

    priority: fieldMap.priority || "",

    impact: fieldMap.impact || "",

    urgency: fieldMap.urgency || "",

    state: fieldMap.state || "",

    assignmentGroup: fieldMap.assignmentGroup || "",

    assignedTo: fieldMap.assignedTo || "",

    summary: aiResponses.summary || "",

    businessImpact: aiResponses.businessImpact || "",

    rootCause: aiResponses.rootCause || "",

    resolutionSteps: aiResponses.resolutionSteps || "",

    workNotes: aiResponses.workNotes || "",

    closeNotes: aiResponses.closeNotes || "",

    priorityRecommendation: aiResponses.priorityRecommendation || "",
  };
}

// =========================================
// SUMMARY
// =========================================

async function summarizeIncident() {
  if (!currentIncident) {
    await analyzeIncident();
  }

  if (!currentIncident) return;

  lastAIAction = "summary";

  showSection("ai");
  showLoading();

  try {
    // Build complete incident context for AI
    const incidentContext = {
      fields: currentIncident?.fields || [],
      timeline: currentContext?.timeline || [],
      workNotes: currentContext?.workNotes || window.currentWorkNotes || [],
      emails: currentContext?.communications || window.currentEmails || [],
      fieldChanges: currentContext?.fieldChanges || window.currentFieldChanges || [],
      attachments: currentAttachments || currentContext?.attachments || [],
      knowledge: currentContext?.knowledge || window.currentKnowledge || [],
    };

    console.log("AI INCIDENT SUMMARY CONTEXT:", incidentContext);

    const result = await analyzeIncidentWithAI(incidentContext);

    currentAIResponse = result;

    // Parse AI sections
    const sections = parseAIResponse(result);

    sections.forEach((section) => {
      switch (section.title.toLowerCase().trim()) {
        case "incident summary":
          aiResponses.summary = section.content;
          break;

        case "business impact":
        case "impact":
          aiResponses.businessImpact = section.content;
          break;

        case "root cause":
          aiResponses.rootCause = section.content;
          break;

        case "resolution steps":
          aiResponses.resolutionSteps = section.content;
          break;

        case "suggested assignment group":
          aiResponses.assignmentGroup = section.content;
          break;

        case "work notes":
          aiResponses.workNotes = section.content;
          break;

        case "close notes":
          aiResponses.closeNotes = section.content;
          break;

        case "priority recommendation":
          aiResponses.priorityRecommendation = section.content;
          break;
      }
    });

    console.log("AI Parsed Sections:", aiResponses);

    hideLoading();

    setCurrentAIType("summary");

    renderAIResponse(result);

    showAIActionBar();

    setWorkspaceTab("viewSummary");
  } catch (error) {
    hideLoading();

    console.error("AI INCIDENT SUMMARY ERROR:", error);

    aiResponse.innerHTML = `
      <div class="ai-card error">
        <h3>AI Error</h3>
        <p>
          ${escapeHtml(error.message || "Unable to generate incident summary.")}
        </p>
      </div>
    `;
  }
}

// =========================================
// ROOT CAUSE
// =========================================

async function generateRootCause() {
  if (!currentIncident) {
    await analyzeIncident();
  }

  if (!currentIncident) return;

  lastAIAction = "root";

  // -------------------------------------
  // Use cached response if available
  // -------------------------------------

  if (aiResponses.rootCause) {
    showRootCauseCache();

    return;
  }

  showSection("ai");

  showLoading();

  try {
    const result = await generateRootCauseAI(currentIncident.fields);

    aiResponses.rootCause = result;

    currentAIResponse = result;

    hideLoading();
    setCurrentAIType("summary");

    renderAIResponse(result);

    showAIActionBar();
  } catch (error) {
    hideLoading();

    console.error(error);
  }
}
// =========================================
// WORK NOTES
// =========================================

async function generateWorkNotes() {
  if (!currentIncident) {
    await analyzeIncident();
  }

  if (!currentIncident) return;

  lastAIAction = "worknotes";
  if (aiResponses.workNotes) {
    showWorkNotesCache();
    return;
  }

  showSection("ai");

  showLoading();

  try {
    const result = await generateWorkNotesAI(currentIncident.fields);

    aiResponses.workNotes = result;

    currentAIResponse = result;

    hideLoading();
    setCurrentAIType("summary");

    renderAIResponse(result);

    showAIActionBar();
  } catch (error) {
    hideLoading();

    console.error(error);
  }
}

// =========================================
// CUSTOMER UPDATE
// =========================================

async function generateCloseNotes() {
  if (!currentIncident) {
    await analyzeIncident();
  }

  if (!currentIncident) return;

  lastAIAction = "closeNotes";
  if (aiResponses.closeNotes) {
    showCloseNotesCache();
    return;
  }

  showSection("ai");

  showLoading();

  try {
    const result = await generateCloseNotesAI(currentIncident.fields);

    aiResponses.closeNotes = result;

    currentAIResponse = result;

    hideLoading();
    setCurrentAIType("summary");

    renderAIResponse(result);

    showAIActionBar();
  } catch (error) {
    hideLoading();

    console.error(error);
  }
}

// =========================================
// LOADING
// =========================================

function showLoading() {
  aiResponse.innerHTML = `

        <div class="loading-box">

            <div class="loader"></div>

            <p>AI is analyzing the incident...</p>

        </div>

    `;
}

function hideLoading() {}

// =========================================
// RENDER AI RESPONSE
// =========================================

function renderAIResponse(text) {
  console.log(JSON.stringify(text));

  // Normalize AI response
  text = text
    .replace(/\r/g, "")
    .replace(/\uFEFF/g, "")
    .replace(/^\s+/, "")
    .replace(/\n{3,}/g, "\n\n");

  const lines = text.split("\n");

  let html = "";
  let inSection = false;

  for (let line of lines) {
    line = escapeHtml(line.replace(/\uFEFF/g, "").trim());

    if (!line) {
      continue;
    }

    // ------------------------------
    // Section Heading (# ...)
    // ------------------------------
    if (/^#+\s/.test(line)) {
      if (inSection) {
        html += `
                    </div>
                </div>
                `;
      }

      html += `
                <div class="aiSection">

                    <div class="aiSectionTitle">

                        ${line.replace(/^#+\s*/, "")}

                    </div>

                    <div class="aiSectionContent">
            `;

      inSection = true;

      continue;
    }

    // ------------------------------
    // Bold (**text**)
    // ------------------------------
    line = line.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");

    // ------------------------------
    // Numbered list
    // ------------------------------
    if (/^\d+\./.test(line)) {
      html += `
                <div class="aiStep">

                    ${line}

                </div>
            `;

      continue;
    }

    // ------------------------------
    // Bullet list
    // ------------------------------
    if (line.startsWith("- ") || line.startsWith("* ")) {
      html += `
                <div class="aiBullet">

                    ✔ ${line.substring(2)}

                </div>
            `;

      continue;
    }

    // ------------------------------
    // Normal paragraph
    // ------------------------------
    html += `
            <p>

                ${line}

            </p>
        `;
  }

  if (inSection) {
    html += `
                </div>
            </div>
        `;
  }

  aiResponse.innerHTML = `
        <div class="aiResultCard">

            <div class="aiResultHeader">

                🤖 AI Copilot Response

            </div>

            <div class="aiResultBody">

                ${html}

            </div>

        </div>
    `;
}

// =========================================
// INSERT WORK NOTES
// =========================================

async function insertWorkNotes() {
  const [tab] = await chrome.tabs.query({
    active: true,

    currentWindow: true,
  });

  if (!tab) {
    return;
  }
  console.log("Work Notes to insert:");
  console.log(aiResponses.workNotes);

  chrome.tabs.sendMessage(
    tab.id,

    {
      type: "INSERT_WORK_NOTES",

      text: aiResponses.workNotes,
    },

    async (response) => {
      console.log(response);

      if (!response || !response.success) {
        alert(response?.error || "Unable to insert Close Notes.");

        return;
      }

      try {
        const historyRecord = buildIncidentHistoryRecord();

        if (historyRecord) {
          await saveIncident(historyRecord);

          console.log("Incident saved to AI Memory:", historyRecord.number);
        }
      } catch (error) {
        console.error("Unable to save incident history", error);
      }

      showToast("Work Notes inserted successfully.");
    }
  );
}

// =========================================
// INSERT CUSTOMER REPLY
// =========================================

async function insertCloseNotes() {
  const [tab] = await chrome.tabs.query({
    active: true,

    currentWindow: true,
  });

  if (!tab) {
    return;
  }
  console.log("Close Notes to insert:");
  console.log(aiResponses.closeNotes);
  chrome.tabs.sendMessage(
    tab.id,

    {
      type: "INSERT_CLOSE_NOTES",

      text: aiResponses.closeNotes,
    },

    (response) => {
      console.log(response);

      if (!response || !response.success) {
        alert(response?.error || "Unable to insert Close Notes.");

        return;
      }

      showToast("Close Notes inserted successfully.");
    }
  );
}
// =========================================
// COPY AI RESPONSE
// =========================================

async function copyAIResponse() {
  if (!currentAIResponse) return;

  try {
    await navigator.clipboard.writeText(currentAIResponse);

    showToast("AI response copied.");
  } catch (e) {
    console.error(e);
  }
}

// =========================================
// REGENERATE
// =========================================

async function regenerateAI() {
  switch (lastAIAction) {
    case "summary":
      await summarizeIncident();

      break;

    case "root":
      await generateRootCause();

      break;

    case "worknotes":
      await generateWorkNotes();

      break;

    case "closeNotes":
      await generateCloseNotes();

      break;
  }
}
// =========================================
// GENERATE EMAIL
// =========================================

async function generateEmail() {
  const prompt = document.getElementById("emailPrompt").value.trim();

  if (!prompt) {
    alert("Please enter an email request.");

    return;
  }

  showSection("ai");

  showLoading();

  try {
    const result = await generateEmailAI(prompt);

    currentAIResponse = result;

    hideLoading();

    setCurrentAIType("email");

    renderAIResponse(result);

    showAIActionBar();
  } catch (error) {
    hideLoading();

    console.error(error);

    alert(error.message);
  }
}
// =========================================
// SAVE EMAIL TEMPLATE
// =========================================

async function saveCurrentEmailTemplate() {
  if (!currentAIResponse) {
    alert("Generate an email first.");

    return;
  }

  const category = prompt("Enter Category:", "General");

  if (!category) {
    return;
  }

  const title = prompt("Template Name:", "New Email Template");

  if (!title) {
    return;
  }

  await saveEmailTemplate({
    id: Date.now().toString(),

    title,

    category,

    prompt: document.getElementById("emailPrompt").value,

    email: currentAIResponse,

    created: new Date().toISOString(),
  });

  showToast("✅ Template saved");
}
// =========================================
// SHOW AI MEMORY
// =========================================

async function showMemory(memoryList = null) {
  showSection("memory");

  const history = memoryList || (await getIncidentHistory());
  const filteredHistory = history;

  memoryContainer.innerHTML = "";

  if (!history || history.length === 0) {
    memoryContainer.innerHTML = `

            <div class="empty-state">

                No AI Memory available.

            </div>

        `;

    return;
  }

  filteredHistory.forEach((item) => {
    memoryContainer.innerHTML += `

            <div class="historyCard">

                <div class="historyNumber">

                    ${item.number}

                </div>

                <div class="historyTitle">

                    ${item.shortDescription || "No Description"}

                </div>

                <div class="historyMeta">

                    ${item.assignmentGroup || "Unassigned"}
                    •
                    Priority ${item.priority || "-"}

                </div>

                <div class="historyButtons">

                    <button
    class="actionButton viewMemory"
    data-number="${item.number}">

    👁 View

</button>

                <button
    class="actionButton reuseMemory"
    data-number="${item.number}">

    ♻ Reuse

</button>

                    <button
    class="actionButton deleteMemory"
    data-number="${item.number}">

    🗑 Delete

</button>

                </div>

            </div>

        `;
  });

  document.querySelectorAll(".viewMemory").forEach((button) => {
    button.addEventListener("click", () => {
      viewMemoryIncident(button.dataset.number);
    });
  });

  document.querySelectorAll(".reuseMemory").forEach((button) => {
    button.addEventListener("click", () => {
      reuseMemoryIncident(button.dataset.number);
    });
  });
  document.querySelectorAll(".deleteMemory").forEach((button) => {
    button.addEventListener("click", () => {
      deleteMemoryIncident(button.dataset.number);
    });
  });
}
// =========================================
// SHOW EMAIL TEMPLATES
// =========================================

async function showEmailTemplates(templateList = null) {
  showSection("emailTemplates");

  const templates = templateList || (await getEmailTemplates());

  emailTemplatesContainer.innerHTML = "";

  if (!templates.length) {
    emailTemplatesContainer.innerHTML = `

            <div class="empty-state">

                No saved email templates.

            </div>

        `;

    return;
  }

  templates.forEach((item) => {
    emailTemplatesContainer.innerHTML += `

            <div class="historyCard">

                <div class="historyNumber">

                    ${item.category}

                </div>

                <div class="historyTitle">

                    ${item.title}

                </div>

                <div class="historyMeta">

                    ${new Date(item.created).toLocaleString()}

                </div>

                <div class="historyButtons">

                    <button
                        class="actionButton copyEmailTemplate"
                        data-id="${item.id}">

                        📋 Copy

                    </button>

                    <button
                        class="actionButton deleteEmailTemplate"
                        data-id="${item.id}">

                        🗑 Delete

                    </button>

                </div>

            </div>

        `;
  });
  document.querySelectorAll(".copyEmailTemplate").forEach((button) => {
    button.addEventListener("click", () => {
      copyEmailTemplate(button.dataset.id);
    });
  });
  document.querySelectorAll(".deleteEmailTemplate").forEach((button) => {
    button.addEventListener("click", () => {
      deleteEmailTemplateConfirm(button.dataset.id);
    });
  });
}
// =========================================
// COPY EMAIL TEMPLATE
// =========================================

async function copyEmailTemplate(id) {
  const templates = await getEmailTemplates();

  const template = templates.find((item) => item.id === id);

  if (!template) {
    showToast("⚠️ Template not found.");

    return;
  }

  await navigator.clipboard.writeText(template.email);

  showToast("📋 Email copied");
}
// =========================================
// DELETE EMAIL TEMPLATE
// =========================================

async function deleteEmailTemplateConfirm(id) {
  const ok = confirm("Delete this email template?");

  if (!ok) {
    return;
  }

  await deleteEmailTemplate(id);

  await showEmailTemplates();

  await loadRecentTemplates();

  await loadDashboardStats();

  showToast("🗑 Template deleted");
}
// =========================================
// VIEW MEMORY INCIDENT
// =========================================

async function viewMemoryIncident(number) {
  const history = await getIncidentHistory();

  const incident = history.find((item) => item.number === number);

  if (!incident) {
    return;
  }

  currentAIResponse = incident.summary || "";

  aiResponse.innerHTML = "";

  if (incident.summary) {
    aiResponse.innerHTML += `

            <div class="ai-card">

                <h3>Incident Summary</h3>

                <p>${escapeHtml(incident.summary)}</p>

            </div>

        `;
  }

  if (incident.rootCause) {
    aiResponse.innerHTML += `

            <div class="ai-card">

                <h3>Root Cause</h3>

                <p>${escapeHtml(incident.rootCause)}</p>

            </div>

        `;
  }

  if (incident.workNotes) {
    aiResponse.innerHTML += `

            <div class="ai-card">

                <h3>Work Notes</h3>

                <pre>${escapeHtml(incident.workNotes)}</pre>

            </div>

        `;
  }

  if (incident.closeNotes) {
    aiResponse.innerHTML += `

            <div class="ai-card">

                <h3>Close Notes</h3>

                <pre>${escapeHtml(incident.closeNotes)}</pre>

            </div>

        `;
  }

  showSection("ai");
}
// =========================================
// REUSE MEMORY INCIDENT
// =========================================

async function reuseMemoryIncident(number) {
  const history = await getIncidentHistory();

  const incident = history.find((item) => item.number === number);

  if (!incident) return;

  // Restore AI cache

  aiResponses.summary = incident.summary || "";

  aiResponses.rootCause = incident.rootCause || "";

  aiResponses.workNotes = incident.workNotes || "";

  aiResponses.closeNotes = incident.closeNotes || "";

  // Restore current response

  currentAIResponse = `# Incident Summary

${aiResponses.summary}`;

  // Open AI Workspace

  showSection("ai");

  // Display Summary

  showSummaryCache();
}
// =========================================
// DELETE MEMORY INCIDENT
// =========================================

async function deleteMemoryIncident(number) {
  const confirmed = confirm(`Delete AI Memory for ${number} ?`);

  if (!confirmed) {
    return;
  }

  await deleteIncident(number);

  await showMemory();
}
// =========================================
// SAVE SETTINGS
// =========================================

async function saveSettings() {
  const apiKey = document

    .getElementById("apiKey")

    ?.value?.trim();

  const model = document

    .getElementById("modelName")

    ?.value?.trim();

  await chrome.storage.local.set({
    openRouterApiKey: apiKey,

    openRouterModel: model,
  });

  showToast("Settings Saved.");
}

// =========================================
// LOAD SETTINGS
// =========================================

async function loadSettings() {
  const settings = await chrome.storage.local.get(["openRouterApiKey", "openRouterModel"]);

  if (document.getElementById("apiKey")) {
    document.getElementById("apiKey").value = settings.openRouterApiKey || "";
  }

  if (document.getElementById("modelName")) {
    document.getElementById("modelName").value =
      settings.openRouterModel || "openai/gpt-oss-20b:free";
  }
}

// =========================================
// HTML ESCAPE
// =========================================

function beautifyField(name) {
  return name

    .replace(/([A-Z])/g, " $1")

    .replace(/\b\w/g, (c) => c.toUpperCase())

    .trim();
}

// =========================================
// APPLY THEME
// =========================================

async function applyTheme(theme) {
  document.documentElement.setAttribute(
    "data-theme",

    theme
  );

  await chrome.storage.local.set({
    selectedTheme: theme,
  });
}
// =========================================
// CHANGE THEME
// =========================================

async function changeTheme(e) {
  const theme = e.target.value;

  await applyTheme(theme);
}

// =========================================
// LOAD THEME
// =========================================

async function loadTheme() {
  const settings = await chrome.storage.local.get(["selectedTheme"]);

  const theme = settings.selectedTheme || "microsoft";

  const selector = document.getElementById("themeSelect");

  if (selector) {
    selector.value = theme;
  }

  await applyTheme(theme);
}
// =========================================
// WORKSPACE TABS
// =========================================

function setWorkspaceTab(buttonId) {
  document
    .querySelectorAll(".aiViewTabs .secondaryButton")
    .forEach((btn) => btn.classList.remove("active"));

  document.getElementById(buttonId)?.classList.add("active");
}
// =========================================
// SHOW SUMMARY CACHE
// =========================================

function showSummaryCache() {
  setCurrentAIType("summary");

  setWorkspaceTab("viewSummary");

  if (!aiResponses.summary) return;

  currentAIResponse = `# Incident Summary

${aiResponses.summary}`;

  renderAIResponse(currentAIResponse);
  showAIActionBar();
}

// =========================================
// SHOW ROOT CAUSE CACHE
// =========================================

function showRootCauseCache() {
  setCurrentAIType("rootCause");

  setWorkspaceTab("viewRootCause");

  if (!aiResponses.rootCause) return;

  currentAIResponse = `# Root Cause

${aiResponses.rootCause}`;

  renderAIResponse(currentAIResponse);
  showAIActionBar();
}

// =========================================
// SHOW WORK NOTES CACHE
// =========================================

function showWorkNotesCache() {
  setCurrentAIType("workNotes");

  setWorkspaceTab("viewWorkNotes");

  if (!aiResponses.workNotes) return;

  currentAIResponse = `# Work Notes

${aiResponses.workNotes}`;

  renderAIResponse(currentAIResponse);
  showAIActionBar();
}

// =========================================
// SHOW CLOSE NOTES CACHE
// =========================================

function showCloseNotesCache() {
  setCurrentAIType("closeNotes");

  setWorkspaceTab("viewCloseNotes");

  if (!aiResponses.closeNotes) return;

  currentAIResponse = `# Close Notes

${aiResponses.closeNotes}`;

  renderAIResponse(currentAIResponse);
  showAIActionBar();
}
// =========================================
// EXTRACT AI SECTION
// =========================================

function extractSection(text, title) {
  const regex = new RegExp(
    `#\\s*${title}\\s*([\\s\\S]*?)(?=\\n#\\s|$)`,

    "i"
  );

  const match = text.match(regex);

  return match ? match[1].trim() : "";
}
// =========================================
// STARTUP
// =========================================

(async () => {
  await loadSettings();

  await loadTheme();
})();
// =========================================
// DISCOVER SERVICENOW FIELDS
// =========================================

async function discoverFields() {
  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });

  if (!tab) {
    showToast("No active tab.");
    return;
  }

  // Ensure content script is injected
  const ensure = await chrome.runtime.sendMessage({
    type: "ENSURE_CONTENT_SCRIPT",
    tabId: tab.id,
  });

  if (!ensure || !ensure.success) {
    showToast("Unable to inject content script.");
    return;
  }

  // Small delay after injection
  await new Promise((resolve) => setTimeout(resolve, 300));

  try {
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: "DISCOVER_FIELDS",
    });
    console.log("DISCOVER RESPONSE:");
    console.log(response);
    console.log("FIELDS:");
    console.log(response.fields);
    console.log("COUNT:");
    console.log(response.fields?.length);

    renderDiscoveredFields(response.fields);

    showToast(`Found ${response.fields.length} fields`);
  } catch (error) {
    console.error(error);

    showToast(error.message);
  }
}
// =========================================
// RENDER DISCOVERED FIELDS
// =========================================

function renderDiscoveredFields(fields) {
  console.log("RENDER RECEIVED:");
  console.log(fields);

  console.log("RENDER COUNT:");
  console.log(fields?.length);

  discoverStats.innerHTML = `
        <b>Total Fields:</b> ${fields.length}
    `;

  discoverTable.innerHTML = "";

  fields.forEach((field) => {
    discoverTable.innerHTML += `

            <div class="discoverRow">

                <div class="discoverLabel">
                    ${field.name || field.id}
                </div>

                <div class="discoverValue">
                    ${field.value}
                </div>

            </div>

        `;
  });
}
// =========================================
// COMPARE SELECTED ATTACHMENTS
// =========================================
// =========================================
// AI ATTACHMENT INTELLIGENCE
// =========================================

async function prepareAttachmentsForAI(attachments = []) {
  if (!Array.isArray(attachments) || !attachments.length) {
    console.log("No attachments available for AI.");
    return [];
  }

  console.log("=========================================");
  console.log("PREPARING ATTACHMENTS FOR AI");
  console.log("TOTAL ATTACHMENTS:", attachments.length);
  console.log("=========================================");

  const results = [];

  for (const attachment of attachments) {
    try {
      console.log("Processing attachment:", attachment?.name);

      // -----------------------------------------
      // Download
      // -----------------------------------------

      const downloadResult = await attachmentDownloader.download(attachment);

      console.log("DOWNLOAD RESULT:", downloadResult);

      if (!downloadResult?.success || !downloadResult?.file) {
        console.warn("Unable to download attachment:", attachment?.name);

        results.push({
          fileName: attachment?.name || "Unknown Attachment",

          type: attachment?.type || "",

          content: "",

          summary: "",

          error: "Attachment could not be downloaded.",
        });

        continue;
      }

      // -----------------------------------------
      // Parse file
      // -----------------------------------------

      const parsed = await parseFile(downloadResult.file);

      console.log("PARSED ATTACHMENT:", attachment?.name);

      console.log(parsed);

      if (!parsed?.success) {
        console.warn("Unable to parse attachment:", attachment?.name);

        results.push({
          fileName: attachment?.name || "Unknown Attachment",

          type: parsed?.type || attachment?.type || "",

          content: "",

          summary: "",

          error: "Attachment could not be parsed.",
        });

        continue;
      }

      // -----------------------------------------
      // Normalize
      // -----------------------------------------

      const normalized = normalizeAttachment({
        type: parsed.type || attachment?.type || "",

        content: parsed.content || "",

        metadata: {
          fileName: attachment?.name || attachment?.fileName || "Unknown Attachment",
        },
      });

      results.push(normalized);

      console.log("AI READY ATTACHMENT:", normalized);
    } catch (error) {
      console.error("ATTACHMENT AI PROCESSING ERROR:", attachment?.name, error);

      results.push({
        fileName: attachment?.name || "Unknown Attachment",

        type: attachment?.type || "",

        content: "",

        summary: "",

        error: error?.message || "Unknown attachment processing error.",
      });
    }
  }

  console.log("=========================================");
  console.log("AI ATTACHMENTS READY");
  console.log(results);
  console.log("=========================================");

  return results;
}
async function compareSelectedAttachments() {
  const checked = document.querySelectorAll(".attachmentCheckbox:checked");

  const selected = [...checked].map((checkbox) => {
    const index = Number(checkbox.dataset.index);
    return currentAttachments[index];
  });

  if (selected.length < 2) {
    showToast("Select at least two attachments.");
    return;
  }

  downloadedAttachments = [];

  showToast("Downloading attachments...");

  for (const attachment of selected) {
    console.log("Downloading:", attachment.name);
    console.log("ATTACHMENT OBJECT");
    console.log(attachment);
    console.log("ATTACHMENT URL:", attachment.url);
    const result = await attachmentDownloader.download(attachment);

    let parsed = null;

    if (result.success) {
      parsed = await parseFile(result.file);
    }

    downloadedAttachments.push({
      attachment,
      result,
      parsed,
    });

    console.log(result);
  }

  console.log("=================================");
  console.log("DOWNLOADED ATTACHMENTS");
  console.table(downloadedAttachments);
  downloadedAttachments.forEach((item) => {
    console.log("=================================");
    console.log("FILE:", item.attachment.name);

    console.log("DOWNLOAD RESULT");
    console.dir(item.result);

    console.log("====================================");
    console.log("FILE:", item.attachment.name);

    console.log("PARSED JSON");
    console.log(JSON.stringify(item.parsed, null, 2));

    console.log("====================================");

    console.log("=================================");
  });
  console.log("=================================");

  showToast("Preparing comparison...");

  const parsedDocuments = downloadedAttachments
    .filter((x) => x.parsed?.success)
    .map((x) => {
      return normalizeAttachment({
        type: x.parsed.type,

        content: x.parsed.content || "",

        metadata: {
          fileName: x.attachment.name,
        },
      });
    });

  console.log("==========================================");
  console.log("PARSED DOCUMENTS");
  console.table(parsedDocuments);
  console.log("==========================================");

  // =========================================
  // AI DOCUMENT INTELLIGENCE
  // =========================================

  showToast("Analyzing attachments with AI...");

  for (const document of parsedDocuments) {
    try {
      console.log("==========================================");
      console.log("AI ANALYZING DOCUMENT:", document.fileName);
      console.log("==========================================");

      const aiAnalysis = await analyzeDocumentWithAI(document);

      document.aiAnalysis = aiAnalysis || {};

      console.log("AI ANALYSIS RESULT:", document.fileName);

      console.log(aiAnalysis);
    } catch (error) {
      console.error("AI DOCUMENT ANALYSIS FAILED:", document.fileName, error);

      document.aiAnalysis = {
        documentName: document.fileName || "",

        documentType: document.type || "",

        summary: "",

        purpose: "",

        people: [],

        serviceDeskInformation: [],

        technicalInformation: [],

        errors: [],

        emails: [],

        servers: [],

        applications: [],

        ticketNumbers: [],

        urls: [],

        importantFindings: [],

        imageDescription: "",

        relevantEvidence: [],

        incidentRelevance: "",

        confidence: 0,
      };
    }
  }

  console.log("==========================================");
  console.log("AI ENRICHED DOCUMENTS");
  console.log(parsedDocuments);
  console.log("==========================================");

  console.log("PARSED DOCUMENTS");
  console.table(parsedDocuments);

  const comparison = await comparisonEngine.compare(parsedDocuments);
  updateComparisonWorkspace(parsedDocuments, comparison);

  /* ==========================================
   DEBUG COMPARISON
========================================== */

  console.log("==========================================");
  console.log("COMPARISON RESULT");
  console.log(comparison);

  console.log("------------------------------------------");
  console.log("Similarity Count :", comparison.similarities?.length || 0);
  console.log(comparison.similarities);

  console.log("------------------------------------------");
  console.log("Difference Count :", comparison.differences?.length || 0);
  console.log(comparison.differences);

  console.log("------------------------------------------");
  console.log("Conflict Count :", comparison.conflicts?.length || 0);
  console.log(comparison.conflicts);

  console.log("------------------------------------------");
  console.log("Missing Count :", comparison.missing?.length || 0);
  console.log(comparison.missing);

  console.log("------------------------------------------");
  console.log("Evidence Count :", comparison.evidence?.length || 0);
  console.log(comparison.evidence);

  console.log("==========================================");

  /* ==========================================
   UPDATE DASHBOARD
========================================== */

  /* ==========================================
   UPDATE COMPARISON DASHBOARD
========================================== */

  renderComparisonPanel("comparisonSimilarities", comparison.similarities);

  renderComparisonPanel("comparisonDifferences", comparison.differences);

  renderComparisonPanel("comparisonConflicts", comparison.conflicts);

  renderComparisonPanel("comparisonMissing", comparison.missing);

  renderComparisonPanel("comparisonEvidence", comparison.evidence);

  console.log("========== COMPARISON UI UPDATED ==========");

  showToast("Comparison engine ready.");
}


// =========================================================
// AI CALL QA ANALYSIS
// =========================================================

let selectedQAAudioFile = null;
let currentQAAgentVerification = null;

// Latest audio-analysis result.
// Step 2 stores the result here so Step 3 can feed it into
// the existing Q1-Q17 QA engine.
let currentQAAudioAnalysis = null;

// Latest incident context used during QA analysis.
let currentQAIncidentContext = null;

function getCurrentQAIncidentContext() {
  /*
   * =======================================================
   * QA INCIDENT CONTEXT SOURCE
   * =======================================================
   *
   * IMPORTANT:
   *
   * analyzeIncident() stores the successfully parsed
   * ServiceNow incident in the module-level `currentIncident`.
   *
   * The previous QA pipeline only checked window.* copies.
   * That caused QA to receive an empty incident even though
   * the Incident screen already had the real fields.
   *
   * Therefore currentIncident is now the FIRST source.
   *
   * We preserve the existing fallback sources so nothing
   * else in the extension is removed or changed.
   */

  const candidates = [
    currentQAIncidentContext,
    currentIncident,

    window.currentContext,
    window.currentIncidentContext,
    window.incidentContext,
    window.currentIncident,
  ];

  for (const candidate of candidates) {
    if (
      candidate &&
      typeof candidate === "object" &&
      !Array.isArray(candidate)
    ) {
      /*
       * Prefer a candidate that actually contains incident
       * evidence. This prevents an empty global context from
       * hiding the real currentIncident.
       */
      const hasIncident =
        candidate.incident &&
        typeof candidate.incident === "object" &&
        !Array.isArray(candidate.incident) &&
        Object.keys(candidate.incident).length > 0;

      const hasFields =
        Array.isArray(candidate.fields) &&
        candidate.fields.length > 0;

      const hasDirectIncidentFields =
        Boolean(
          candidate.number ||
          candidate.shortDescription ||
          candidate.short_description ||
          candidate.configurationItem ||
          candidate.configuration_item ||
          candidate.cmdb_ci ||
          candidate.closeNotes ||
          candidate.close_notes
        );

      if (
        hasIncident ||
        hasFields ||
        hasDirectIncidentFields
      ) {
        console.log(
          "QA CONTEXT SOURCE SELECTED:",
          candidate === currentQAIncidentContext
            ? "currentQAIncidentContext"
            : candidate === currentIncident
              ? "currentIncident"
              : "window/fallback context"
        );

        return candidate;
      }
    }
  }

  /*
   * Preserve the previous behavior if no populated context
   * exists anywhere.
   */
  return {};
}

// ---------------------------------------------------------
// BUILD SAFE QA INCIDENT CONTEXT
// ---------------------------------------------------------
// Do not send unrelated browser/window state to the AI.
// Preserve the evidence already collected by the extension.

function buildQAIncidentContext() {
  const context = getCurrentQAIncidentContext();

  const incidentData =
    context?.incident &&
    typeof context.incident === "object" &&
    !Array.isArray(context.incident) &&
    Object.keys(context.incident).length
      ? context.incident
      : context;

  const rawFields =
    Array.isArray(context?.fields)
      ? context.fields
      : Array.isArray(incidentData?.fields)
        ? incidentData.fields
        : [];

  function normalizeKey(value = "") {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/[_\-]+/g, " ")
      .replace(/\s+/g, " ");
  }

  function normalizeText(value = "") {
    if (value === null || value === undefined) {
      return "";
    }

    if (typeof value === "string") {
      return value.trim();
    }

    if (
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      return String(value);
    }

    if (typeof value === "object") {
      return String(
        value.displayValue ??
        value.display_value ??
        value.name ??
        value.label ??
        value.value ??
        ""
      ).trim();
    }

    return String(value).trim();
  }

  function getFieldValue(...possibleNames) {
    const wanted = possibleNames.map(normalizeKey);

    const matchingFields = [];

    for (const field of rawFields) {
      if (!field || typeof field !== "object") {
        continue;
      }

      const candidates = [
        field.name,
        field.label,
        field.fieldName,
        field.field_name,
        field.originalName,
        field.original_name,
        field.id,
      ]
        .filter(Boolean)
        .map(normalizeKey);

      if (!candidates.some((candidate) => wanted.includes(candidate))) {
        continue;
      }

      matchingFields.push(field);
    }

    /*
     * ============================================================
     * SERVICE NOW REFERENCE FIELD HANDLING
     * ============================================================
     *
     * ServiceNow reference fields can expose:
     *
     *   value         = sys_id
     *   displayValue  = human-readable value
     *
     * Example:
     *
     *   cmdb_ci         = 60afae96dba57b046e4e73c58c961968
     *   configurationItem = NotaryCam
     *
     * Never allow a 32-character ServiceNow sys_id to win over
     * an available display/reference value.
     */

    function isServiceNowSysId(value) {
      return /^[0-9a-f]{32}$/i.test(
        String(value || "").trim()
      );
    }

    function getDisplayValue(field) {
      if (!field || typeof field !== "object") {
        return "";
      }

      const displayCandidates = [
        field.displayValue,
        field.display_value,
        field.display,
        field.text,
        field.labelValue,
        field.referenceDisplayValue,
        field.reference_display_value,
      ];

      for (const candidate of displayCandidates) {
        const value = normalizeText(candidate);

        if (value && !isServiceNowSysId(value)) {
          return value;
        }
      }

      return "";
    }

    /*
     * PASS 1
     *
     * Prefer explicit display/reference values.
     */
    for (const field of matchingFields) {
      const displayValue = getDisplayValue(field);

      if (displayValue) {
        console.log(
          "QA REFERENCE DISPLAY VALUE:",
          {
            requested: possibleNames,
            fieldName:
              field.name ||
              field.fieldName ||
              field.originalName ||
              field.id ||
              "",
            rawValue:
              field.value ||
              "",
            displayValue,
          }
        );

        return displayValue;
      }
    }

    /*
     * PASS 2
     *
     * Prefer fields whose name itself represents the normalized
     * ServiceNow display field, for example:
     *
     *   configurationItem = NotaryCam
     *
     * over:
     *
     *   cmdb_ci = sys_id
     */
    for (const field of matchingFields) {
      const fieldName = normalizeKey(
        field.name ||
        field.fieldName ||
        field.originalName ||
        field.id ||
        ""
      );

      const rawValue = normalizeText(
        field.value ??
        field.text ??
        field.content ??
        ""
      );

      if (
        rawValue &&
        !isServiceNowSysId(rawValue) &&
        (
          fieldName === "configuration item" ||
          fieldName === "configurationitem" ||
          fieldName === "caller" ||
          fieldName === "assignment group" ||
          fieldName === "assignmentgroup" ||
          fieldName === "assigned to" ||
          fieldName === "assignedto" ||
          fieldName === "opened by" ||
          fieldName === "openedby"
        )
      ) {
        return rawValue;
      }
    }

    /*
     * PASS 3
     *
     * Normal scalar field values.
     */
    for (const field of matchingFields) {
      const result = normalizeText(
        field.value ??
        field.text ??
        field.content ??
        field.defaultValue ??
        ""
      );

      if (result && !isServiceNowSysId(result)) {
        return result;
      }
    }

    /*
     * PASS 4
     *
     * Existing incident object remains the final fallback.
     */
    for (const name of possibleNames) {
      const result = normalizeText(
        incidentData?.[name]
      );

      if (result && !isServiceNowSysId(result)) {
        return result;
      }
    }

    /*
     * PASS 5
     *
     * If absolutely nothing else exists, return the sys_id.
     * This preserves data rather than silently dropping it.
     */
    for (const field of matchingFields) {
      const result = normalizeText(
        field.value ??
        field.text ??
        field.content ??
        ""
      );

      if (result) {
        return result;
      }
    }

    return "";
  }

  const number =
    getFieldValue(
      "Number",
      "incident.number",
      "number"
    );

  const caller =
    getFieldValue(
      "Caller",
      "incident.caller",
      "caller"
    );

  const shortDescription =
    getFieldValue(
      "Short Description",
      "short_description",
      "incident.short_description",
      "incident.shortDescription",
      "shortDescription"
    );

  const description =
    getFieldValue(
      "Description",
      "incident.description",
      "description"
    );


  /*
   * =======================================================
   * CONFIGURATION ITEM — DEDICATED SERVICE NOW RESOLUTION
   * =======================================================
   *
   * ServiceNow can expose the Configuration Item in several
   * representations:
   *
   *   cmdb_ci                 -> sys_id
   *   configurationItem       -> display value
   *   configuration_item      -> display value
   *   sys_display.*           -> display value
   *
   * The sys_id is NOT useful for QA business rules.
   *
   * Example:
   *
   *   60afae96dba57b046e4e73c58c961968
   *
   * must resolve to:
   *
   *   NotaryCam
   *
   * Do NOT modify generic getFieldValue().
   * This resolver is intentionally limited to CI.
   */

  function getConfigurationItemValue() {
    const candidates = [];

    const normalize = (value = "") =>
      String(value || "")
        .trim();

    const isSysId = (value = "") =>
      /^[a-f0-9]{32}$/i.test(
        String(value || "").trim()
      );

    const addCandidate = (
      value,
      source,
      fieldName = "",
      fieldId = "",
      priority = 0
    ) => {
      const normalized =
        normalize(value);

      if (!normalized) {
        return;
      }

      candidates.push({
        value: normalized,
        source,
        fieldName,
        fieldId,
        priority,
      });
    };

    /*
     * Search ALL raw fields.
     *
     * Do not stop at the first match.
     */
    for (const field of rawFields) {
      if (!field || typeof field !== "object") {
        continue;
      }

      const identities = [
        field.name,
        field.label,
        field.fieldName,
        field.field_name,
        field.originalName,
        field.original_name,
        field.id,
      ]
        .filter(Boolean)
        .map((value) =>
          String(value)
            .trim()
            .toLowerCase()
            .replace(/[_\-]+/g, " ")
            .replace(/\s+/g, " ")
        );

      const isCI =
        identities.some(
          (identity) =>
            identity === "configuration item" ||
            identity === "configurationitem" ||
            identity === "cmdb ci" ||
            identity === "cmdb_ci" ||
            identity === "incident configuration item" ||
            identity === "incident.configuration item" ||
            identity.includes("configuration item")
        );

      if (!isCI) {
        continue;
      }

      /*
       * Prefer explicit display values first.
       */
      addCandidate(
        field.displayValue,
        "displayValue",
        field.name,
        field.id,
        1000
      );

      addCandidate(
        field.display_value,
        "display_value",
        field.name,
        field.id,
        1000
      );

      /*
       * Explicit ServiceNow recovery is highly trusted.
       */
      if (
        field.source ===
        "servicenow-explicit-recovery"
      ) {
        addCandidate(
          field.value,
          "servicenow-explicit-recovery",
          field.name,
          field.id,
          900
        );
      } else {
        addCandidate(
          field.value,
          "field.value",
          field.name,
          field.id,
          500
        );
      }

      addCandidate(
        field.text,
        "text",
        field.name,
        field.id,
        400
      );

      addCandidate(
        field.display,
        "display",
        field.name,
        field.id,
        400
      );
    }

    /*
     * Also inspect the normalized incident object.
     */
    const directValues = [
      incidentData?.configurationItem,
      incidentData?.configuration_item,
      incidentData?.cmdb_ci,
      incidentData?.["Configuration Item"],
    ];

    for (const value of directValues) {
      addCandidate(
        value,
        "incident-direct",
        "configurationItem",
        "",
        300
      );
    }

    /*
     * Remove duplicate values.
     */
    const unique = [];

    for (const candidate of candidates) {
      const alreadyExists =
        unique.some(
          (item) =>
            item.value ===
            candidate.value
        );

      if (!alreadyExists) {
        unique.push(candidate);
      }
    }

    /*
     * CRITICAL:
     *
     * A 32-character hexadecimal value is a ServiceNow
     * sys_id, not the display name.
     *
     * Never allow a sys_id to beat a real display value.
     */
    unique.sort((a, b) => {
      const aSysId =
        isSysId(a.value);

      const bSysId =
        isSysId(b.value);

      if (aSysId && !bSysId) {
        return 1;
      }

      if (!aSysId && bSysId) {
        return -1;
      }

      return (
        b.priority -
        a.priority
      );
    });

    console.log(
      "CONFIGURATION ITEM RESOLUTION CANDIDATES:",
      unique
    );

    const selected =
      unique[0]?.value ||
      "";

    console.log(
      "CONFIGURATION ITEM RESOLVED VALUE:",
      selected
    );

    console.log(
      "CONFIGURATION ITEM IS SYS_ID:",
      isSysId(selected)
    );

    return selected;
  }

  const configurationItem =
    getConfigurationItemValue();

  const assignmentGroup =
    getFieldValue(
      "Assignment Group",
      "assignment_group",
      "assignmentGroup",
      "incident.assignment_group",
      "incident.assignmentGroup"
    );

  const assignedTo =
    getFieldValue(
      "Assigned To",
      "assigned_to",
      "assignedTo"
    );

  const category =
    getFieldValue(
      "Category",
      "category"
    );

  const subcategory =
    getFieldValue(
      "Subcategory",
      "subcategory",
      "sub_category"
    );

  const closeCode =
    getFieldValue(
      "Close Code",
      "close_code",
      "closeCode"
    );


  /*
   * =======================================================
   * CLOSE NOTES — DEDICATED SERVICE NOW VALUE RESOLUTION
   * =======================================================
   *
   * IMPORTANT:
   *
   * ServiceNow may expose a control/state value such as
   * "on" for a rendered field/control.
   *
   * That value is NOT the actual Close Notes content.
   *
   * Do NOT change the generic getFieldValue() because it is
   * used by many other QA fields.
   *
   * This resolver intentionally handles Close Notes only.
   */

  function getCloseNotesValue() {
    const aliases = new Set([
      "close notes",
      "close_notes",
      "closenotes",
      "incident close notes",
      "incident.close_notes",
      "incident.closenotes",
    ]);

    const normalizeCandidateKey = (value = "") =>
      String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[_\-]+/g, " ")
        .replace(/\s+/g, " ");

    const isControlStateValue = (value = "") => {
      const normalized =
        String(value || "")
          .trim()
          .toLowerCase();

      return (
        normalized === "on" ||
        normalized === "off" ||
        normalized === "true" ||
        normalized === "false"
      );
    };

    const extractValue = (field) => {
      if (!field || typeof field !== "object") {
        return "";
      }

      const values = [
        field.value,
        field.displayValue,
        field.display_value,
        field.text,
        field.display,
        field.content,
        field.defaultValue,
      ];

      for (const candidate of values) {
        if (
          candidate !== null &&
          candidate !== undefined
        ) {
          const value =
            String(candidate).trim();

          if (value) {
            return value;
          }
        }
      }

      return "";
    };

    const matchesCloseNotes = (field) => {
      if (!field || typeof field !== "object") {
        return false;
      }

      const candidates = [
        field.name,
        field.label,
        field.fieldName,
        field.field_name,
        field.originalName,
        field.original_name,
        field.id,
      ]
        .filter(Boolean)
        .map(normalizeCandidateKey);

      return candidates.some(
        (candidate) =>
          aliases.has(candidate) ||
          candidate.endsWith(" close notes") ||
          candidate.endsWith(" close_notes")
      );
    };

    const candidates = [];

    /*
     * Search every raw field instead of returning the first
     * matching value.
     */
    for (const field of rawFields) {
      if (!matchesCloseNotes(field)) {
        continue;
      }

      const value = extractValue(field);

      if (!value) {
        continue;
      }

      const normalized =
        normalizeCandidateKey(value);

      let score = 0;

      /*
       * Real text is strongly preferred over UI state values.
       */
      if (!isControlStateValue(value)) {
        score += 100;
      }

      /*
       * Explicit ServiceNow recovery is the strongest
       * evidence source.
       */
      if (
        field.source ===
        "servicenow-explicit-recovery"
      ) {
        score += 1000;
      }

      /*
       * A real close_notes field id/name is stronger than
       * a generic wrapper/control.
       */
      const identity = [
        field.name,
        field.fieldName,
        field.field_name,
        field.originalName,
        field.original_name,
        field.id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (
        identity.includes("close_notes") ||
        identity.includes("close notes")
      ) {
        score += 200;
      }

      /*
       * Longer meaningful text is more likely to be the
       * actual Close Notes content than a UI state token.
       */
      score += Math.min(
        String(value).length,
        500
      );

      candidates.push({
        value,
        score,
        source: field.source || "",
        name: field.name || "",
        id: field.id || "",
        displayValue:
          field.displayValue ||
          field.display_value ||
          "",
      });
    }

    /*
     * Also inspect direct incident properties.
     */
    const directValues = [
      incidentData?.closeNotes,
      incidentData?.close_notes,
      incidentData?.["Close Notes"],
    ];

    for (const candidate of directValues) {
      if (
        candidate === null ||
        candidate === undefined
      ) {
        continue;
      }

      const value =
        String(candidate).trim();

      if (!value) {
        continue;
      }

      if (isControlStateValue(value)) {
        continue;
      }

      candidates.push({
        value,
        score:
          500 +
          Math.min(
            value.length,
            500
          ),
        source:
          "incident-direct",
        name:
          "closeNotes",
        id: "",
        displayValue: "",
      });
    }

    candidates.sort(
      (a, b) =>
        b.score - a.score
    );

    console.log(
      "CLOSE NOTES RESOLUTION CANDIDATES:",
      candidates
    );

    const selected =
      candidates[0]?.value ||
      "";

    console.log(
      "CLOSE NOTES RESOLVED VALUE:",
      selected
    );

    return selected;
  }

  const closeNotes =
    getCloseNotesValue();

  const workNotes =
    Array.isArray(context?.workNotes)
      ? context.workNotes
      : Array.isArray(window.currentWorkNotes)
        ? window.currentWorkNotes
        : [];

  const communications =
    Array.isArray(context?.communications)
      ? context.communications
      : Array.isArray(context?.emails)
        ? context.emails
        : Array.isArray(window.currentEmails)
          ? window.currentEmails
          : [];

  const fieldChanges =
    Array.isArray(context?.fieldChanges)
      ? context.fieldChanges
      : Array.isArray(window.currentFieldChanges)
        ? window.currentFieldChanges
        : [];

  const knowledgeData =
    Array.isArray(context?.knowledge)
      ? context.knowledge
      : Array.isArray(context?.kb)
        ? context.kb
        : Array.isArray(window.currentKnowledge)
          ? window.currentKnowledge
          : [];

  const attachmentData =
    Array.isArray(context?.attachments)
      ? context.attachments
      : Array.isArray(window.currentAttachments)
        ? window.currentAttachments
        : [];

  const tags =
    Array.isArray(context?.tags)
      ? context.tags
      : Array.isArray(window.currentTags)
        ? window.currentTags
        : [];

  /*
   * =======================================================
   * NOTARYCAM DETECTION
   * =======================================================
   *
   * Configuration Item is the authoritative identifier.
   *
   * If CI contains NotaryCam:
   *
   *   Q7 = YES
   *   Work Notes are NOT required
   *   Close Notes are the applicable documentation
   *
   * Other tickets continue through normal Q7 analysis.
   */

  const normalizedConfigurationItem =
    normalizeText(configurationItem)
      .toLowerCase();

  const isNotaryCam =
    normalizedConfigurationItem.includes("notarycam") ||
    normalizedConfigurationItem.includes("notary cam");

  const q7Rule = isNotaryCam
    ? {
        applicable: true,
        forcedResult: "YES",
        confidence: "HIGH",

        evidence:
          "Configuration Item is NotaryCam. " +
          "For NotaryCam calls, Work Notes are not mandatory. " +
          "Close Notes are the applicable incident documentation.",

        reason:
          "NotaryCam-specific Q7 documentation rule.",

        workNotesRequired: false,
        closeNotesApplicable: true,
      }
    : {
        applicable: true,
        forcedResult: null,
        confidence: "MEDIUM",

        evidence:
          "Configuration Item is not NotaryCam. " +
          "Q7 should be evaluated using the normal incident evidence.",

        reason:
          "Standard Q7 documentation rule.",

        workNotesRequired: true,
        closeNotesApplicable: true,
      };

  const normalizedIncident = {
    ...incidentData,

    number,

    caller,

    shortDescription,
    short_description: shortDescription,

    description,

    configurationItem,
    configuration_item: configurationItem,
    cmdb_ci: configurationItem,

    assignmentGroup,
    assignment_group: assignmentGroup,

    assignedTo,
    assigned_to: assignedTo,

    category,
    subcategory,

    closeCode,
    close_code: closeCode,

    closeNotes,
    close_notes: closeNotes,

    workNotes,

    communications,
    fieldChanges,

    tags,

    knowledge: knowledgeData,
    kb: knowledgeData,

    attachments: attachmentData,

    isNotaryCam,

    qaRules: {
      q7: q7Rule,
    },
  };

  console.log("========================================");
  console.log("QA NORMALIZED INCIDENT");
  console.log("Number:", normalizedIncident.number);
  console.log("Caller:", normalizedIncident.caller);
  console.log(
    "Short Description:",
    normalizedIncident.shortDescription
  );
  console.log(
    "Configuration Item:",
    normalizedIncident.configurationItem
  );
  console.log(
    "Assignment Group:",
    normalizedIncident.assignmentGroup
  );
  console.log(
    "Close Notes:",
    normalizedIncident.closeNotes
  );
  console.log(
    "Work Notes Count:",
    workNotes.length
  );
  console.log(
    "Knowledge Count:",
    knowledgeData.length
  );
  console.log(
    "Tags:",
    tags
  );
  console.log(
    "IS NOTARYCAM:",
    isNotaryCam
  );
  console.log(
    "Q7 RULE:",
    q7Rule
  );
  console.log("========================================");

  return {
    fields: rawFields,

    incident: normalizedIncident,

    metadata:
      context?.metadata ||
      incidentData?.metadata ||
      {},

    timeline:
      Array.isArray(context?.timeline)
        ? context.timeline
        : [],

    workNotes,

    communications,

    fieldChanges,

    knowledge: knowledgeData,

    kb: knowledgeData,

    attachments: attachmentData,

    tags,

    rules: {
      q7: q7Rule,

      isNotaryCam,

      configurationItem,

      closeNotes,

      workNotesRequired:
        q7Rule.workNotesRequired,
    },

    currentPage:
      context?.currentPage ||
      context?.url ||
      "",

    source:
      "AI Service Desk Copilot",
  };
}


function formatQAAudioFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "Unknown size";
  }

  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}


// =========================================================
// QA AGENT IDENTITY APPROVAL MODAL
// =========================================================
//
// IMPORTANT:
// This replaces browser window.confirm().
// The dialog is rendered directly inside the Chrome Side Panel.
//
// =========================================================

function showQAAgentIdentityApprovalModal({
  status = "UNKNOWN",
  expectedAgent = "",
  recordingAgent = "",
  confidence = "UNDETERMINED",
  evidence = "",
} = {}) {
  return new Promise((resolve) => {

    // -------------------------------------------------------
    // Prevent duplicate dialogs
    // -------------------------------------------------------

    const existing =
      document.getElementById(
        "qaAgentIdentityApprovalOverlay"
      );

    if (existing) {
      existing.remove();
    }

    // -------------------------------------------------------
    // Overlay
    // -------------------------------------------------------

    const overlay =
      document.createElement("div");

    overlay.id =
      "qaAgentIdentityApprovalOverlay";

    Object.assign(
      overlay.style,
      {
        position: "fixed",
        inset: "0",
        zIndex: "2147483647",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        boxSizing: "border-box",
        background: "rgba(15, 23, 42, 0.68)",
        backdropFilter: "blur(5px)",
        WebkitBackdropFilter: "blur(5px)",
        fontFamily:
          "Inter, Segoe UI, Arial, sans-serif",
      }
    );

    // -------------------------------------------------------
    // Modal
    // -------------------------------------------------------

    const modal =
      document.createElement("div");

    Object.assign(
      modal.style,
      {
        width: "100%",
        maxWidth: "520px",
        maxHeight: "calc(100vh - 40px)",
        overflowY: "auto",
        boxSizing: "border-box",
        background: "#ffffff",
        borderRadius: "18px",
        boxShadow:
          "0 24px 70px rgba(0, 0, 0, 0.28)",
        border:
          "1px solid rgba(148, 163, 184, 0.25)",
        color: "#0f172a",
        animation:
          "qaIdentityModalIn 160ms ease-out",
      }
    );

    // -------------------------------------------------------
    // Header
    // -------------------------------------------------------

    const header =
      document.createElement("div");

    Object.assign(
      header.style,
      {
        padding: "22px 22px 18px",
        borderBottom:
          "1px solid #e2e8f0",
        display: "flex",
        alignItems: "flex-start",
        gap: "14px",
      }
    );

    const icon =
      document.createElement("div");

    icon.textContent =
      status === "MISMATCH"
        ? "⚠"
        : "?";

    Object.assign(
      icon.style,
      {
        width: "42px",
        height: "42px",
        minWidth: "42px",
        borderRadius: "12px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background:
          status === "MISMATCH"
            ? "#fff7ed"
            : "#eff6ff",
        color:
          status === "MISMATCH"
            ? "#ea580c"
            : "#2563eb",
        fontSize: "22px",
        fontWeight: "700",
      }
    );

    const headerText =
      document.createElement("div");

    const title =
      document.createElement("div");

    title.textContent =
      status === "MISMATCH"
        ? "Agent Identity Mismatch"
        : "Agent Identity Verification";

    Object.assign(
      title.style,
      {
        fontSize: "17px",
        fontWeight: "700",
        lineHeight: "1.3",
        marginBottom: "5px",
      }
    );

    const subtitle =
      document.createElement("div");

    subtitle.textContent =
      status === "MISMATCH"
        ? "The recording agent does not match the incident assignment."
        : "The recording agent could not be reliably verified.";

    Object.assign(
      subtitle.style,
      {
        fontSize: "13px",
        lineHeight: "1.45",
        color: "#64748b",
      }
    );

    headerText.appendChild(title);
    headerText.appendChild(subtitle);

    header.appendChild(icon);
    header.appendChild(headerText);

    // -------------------------------------------------------
    // Body
    // -------------------------------------------------------

    const body =
      document.createElement("div");

    Object.assign(
      body.style,
      {
        padding: "20px 22px",
      }
    );

    const description =
      document.createElement("div");

    description.textContent =
      "Before continuing with the Q1–Q17 QA evaluation, please review the agent identity information below.";

    Object.assign(
      description.style,
      {
        fontSize: "13px",
        lineHeight: "1.5",
        color: "#475569",
        marginBottom: "18px",
      }
    );

    body.appendChild(description);

    // -------------------------------------------------------
    // Identity comparison
    // -------------------------------------------------------

    const identityGrid =
      document.createElement("div");

    Object.assign(
      identityGrid.style,
      {
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "10px",
        marginBottom: "16px",
      }
    );

    function createIdentityCard(
      label,
      value,
      type
    ) {
      const card =
        document.createElement("div");

      Object.assign(
        card.style,
        {
          padding: "13px",
          borderRadius: "12px",
          border:
            "1px solid " +
            (
              type === "expected"
                ? "#dbeafe"
                : "#fed7aa"
            ),
          background:
            type === "expected"
              ? "#f8fbff"
              : "#fffaf5",
          minWidth: "0",
        }
      );

      const labelEl =
        document.createElement("div");

      labelEl.textContent =
        label;

      Object.assign(
        labelEl.style,
        {
          fontSize: "10px",
          fontWeight: "700",
          textTransform: "uppercase",
          letterSpacing: "0.07em",
          color: "#64748b",
          marginBottom: "6px",
        }
      );

      const valueEl =
        document.createElement("div");

      valueEl.textContent =
        value || "Not available";

      Object.assign(
        valueEl.style,
        {
          fontSize: "13px",
          fontWeight: "600",
          lineHeight: "1.35",
          color:
            type === "expected"
              ? "#1e3a8a"
              : "#9a3412",
          wordBreak: "break-word",
        }
      );

      card.appendChild(labelEl);
      card.appendChild(valueEl);

      return card;
    }

    identityGrid.appendChild(
      createIdentityCard(
        "Incident Assigned To",
        expectedAgent,
        "expected"
      )
    );

    identityGrid.appendChild(
      createIdentityCard(
        "Recording Agent",
        recordingAgent ||
          "Not identified",
        "recording"
      )
    );

    body.appendChild(identityGrid);

    // -------------------------------------------------------
    // Verification status
    // -------------------------------------------------------

    const statusCard =
      document.createElement("div");

    Object.assign(
      statusCard.style,
      {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "12px",
        padding: "12px 14px",
        borderRadius: "10px",
        background:
          status === "MISMATCH"
            ? "#fff7ed"
            : "#f8fafc",
        border:
          "1px solid " +
          (
            status === "MISMATCH"
              ? "#fed7aa"
              : "#e2e8f0"
          ),
        marginBottom: "14px",
      }
    );

    const statusLabel =
      document.createElement("span");

    statusLabel.textContent =
      "Verification Status";

    Object.assign(
      statusLabel.style,
      {
        fontSize: "12px",
        fontWeight: "600",
        color: "#475569",
      }
    );

    const statusValue =
      document.createElement("span");

    statusValue.textContent =
      status === "MISMATCH"
        ? "MISMATCH"
        : "NOT VERIFIED";

    Object.assign(
      statusValue.style,
      {
        fontSize: "11px",
        fontWeight: "700",
        letterSpacing: "0.04em",
        color:
          status === "MISMATCH"
            ? "#c2410c"
            : "#475569",
      }
    );

    statusCard.appendChild(statusLabel);
    statusCard.appendChild(statusValue);

    body.appendChild(statusCard);

    // -------------------------------------------------------
    // Confidence
    // -------------------------------------------------------

    const confidenceRow =
      document.createElement("div");

    Object.assign(
      confidenceRow.style,
      {
        display: "flex",
        justifyContent: "space-between",
        padding: "0 2px",
        marginBottom: evidence
          ? "12px"
          : "4px",
        fontSize: "12px",
      }
    );

    const confidenceLabel =
      document.createElement("span");

    confidenceLabel.textContent =
      "Recording confidence";

    confidenceLabel.style.color =
      "#64748b";

    const confidenceValue =
      document.createElement("strong");

    confidenceValue.textContent =
      confidence || "UNDETERMINED";

    confidenceValue.style.color =
      "#334155";

    confidenceRow.appendChild(
      confidenceLabel
    );

    confidenceRow.appendChild(
      confidenceValue
    );

    body.appendChild(confidenceRow);

    // -------------------------------------------------------
    // Evidence
    // -------------------------------------------------------

    if (evidence) {
      const evidenceBox =
        document.createElement("div");

      Object.assign(
        evidenceBox.style,
        {
          marginTop: "8px",
          padding: "12px",
          borderRadius: "10px",
          background: "#f8fafc",
          border:
            "1px solid #e2e8f0",
          fontSize: "12px",
          lineHeight: "1.5",
          color: "#475569",
        }
      );

      const evidenceTitle =
        document.createElement("div");

      evidenceTitle.textContent =
        "Recording Evidence";

      Object.assign(
        evidenceTitle.style,
        {
          fontSize: "10px",
          fontWeight: "700",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          color: "#64748b",
          marginBottom: "5px",
        }
      );

      const evidenceText =
        document.createElement("div");

      evidenceText.textContent =
        evidence;

      evidenceBox.appendChild(
        evidenceTitle
      );

      evidenceBox.appendChild(
        evidenceText
      );

      body.appendChild(
        evidenceBox
      );
    }

    // -------------------------------------------------------
    // Reviewer instruction
    // -------------------------------------------------------

    const instruction =
      document.createElement("div");

    instruction.textContent =
      "If you have verified the recording manually, you may approve it and continue the QA evaluation.";

    Object.assign(
      instruction.style,
      {
        marginTop: "16px",
        fontSize: "12px",
        lineHeight: "1.5",
        color: "#64748b",
      }
    );

    body.appendChild(instruction);

    // -------------------------------------------------------
    // Footer
    // -------------------------------------------------------

    const footer =
      document.createElement("div");

    Object.assign(
      footer.style,
      {
        display: "flex",
        justifyContent: "flex-end",
        gap: "10px",
        padding: "16px 22px 20px",
        borderTop:
          "1px solid #e2e8f0",
      }
    );

    const rejectButton =
      document.createElement("button");

    rejectButton.type =
      "button";

    rejectButton.textContent =
      "Reject";

    Object.assign(
      rejectButton.style,
      {
        border: "1px solid #cbd5e1",
        background: "#ffffff",
        color: "#334155",
        borderRadius: "9px",
        padding: "10px 16px",
        fontSize: "12px",
        fontWeight: "600",
        cursor: "pointer",
      }
    );

    const approveButton =
      document.createElement("button");

    approveButton.type =
      "button";

    approveButton.textContent =
      "Approve & Continue";

    Object.assign(
      approveButton.style,
      {
        border: "none",
        background: "#2563eb",
        color: "#ffffff",
        borderRadius: "9px",
        padding: "10px 17px",
        fontSize: "12px",
        fontWeight: "700",
        cursor: "pointer",
        boxShadow:
          "0 2px 6px rgba(37, 99, 235, 0.25)",
      }
    );

    // -------------------------------------------------------
    // Button behavior
    // -------------------------------------------------------

    let completed = false;

    function finish(value) {
      if (completed) {
        return;
      }

      completed = true;

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );

      overlay.remove();

      resolve(value);
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        finish(false);
      }
    }

    rejectButton.addEventListener(
      "click",
      () => finish(false)
    );

    approveButton.addEventListener(
      "click",
      () => finish(true)
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    footer.appendChild(
      rejectButton
    );

    footer.appendChild(
      approveButton
    );

    // -------------------------------------------------------
    // Assemble modal
    // -------------------------------------------------------

    modal.appendChild(header);
    modal.appendChild(body);
    modal.appendChild(footer);

    overlay.appendChild(modal);

    document.body.appendChild(overlay);

    // -------------------------------------------------------
    // Animation
    // -------------------------------------------------------

    if (
      !document.getElementById(
        "qaAgentIdentityModalStyles"
      )
    ) {
      const style =
        document.createElement("style");

      style.id =
        "qaAgentIdentityModalStyles";

      style.textContent = `
        @keyframes qaIdentityModalIn {
          from {
            opacity: 0;
            transform: translateY(8px) scale(0.98);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        #qaAgentIdentityApprovalOverlay
          button:hover {
          filter: brightness(0.97);
        }

        #qaAgentIdentityApprovalOverlay
          button:active {
          transform: translateY(1px);
        }

        #qaAgentIdentityApprovalOverlay
          button:focus-visible {
          outline: 3px solid
            rgba(37, 99, 235, 0.25);
          outline-offset: 2px;
        }

        @media (max-width: 430px) {
          #qaAgentIdentityApprovalOverlay {
            padding: 12px !important;
          }

          #qaAgentIdentityApprovalOverlay
            > div {
            border-radius: 14px !important;
          }
        }
      `;

      document.head.appendChild(style);
    }

    // Focus the safest action.
    approveButton.focus();
  });
}


// =========================================================
// QA AGENT IDENTITY APPROVAL GATE
// =========================================================
//
// MATCH
//   -> Continue automatically.
//
// MISMATCH
//   -> Ask reviewer for approval.
//
// UNKNOWN
//   -> Ask reviewer for approval.
//
// APPROVED
//   -> Continue Q1-Q17.
//
// REJECTED
//   -> Stop QA evaluation.
// =========================================================

function resolveQAExpectedAgent(incidentContext) {
  const candidates = [
    incidentContext?.assignedTo,
    incidentContext?.assigned_to,

    incidentContext?.assignedToName,
    incidentContext?.assigned_to_name,

    incidentContext?.incident?.assignedTo,
    incidentContext?.incident?.assigned_to,

    incidentContext?.incident?.assignedToName,
    incidentContext?.incident?.assigned_to_name,

    incidentContext?.record?.assignedTo,
    incidentContext?.record?.assigned_to,

    incidentContext?.record?.assignedToName,
    incidentContext?.record?.assigned_to_name,

    incidentContext?.parsedRecord?.assignedTo,
    incidentContext?.parsedRecord?.assigned_to,

    incidentContext?.context?.assignedTo,
    incidentContext?.context?.assigned_to,

    incidentContext?.qaContext?.incident?.assignedTo,
    incidentContext?.qaContext?.incident?.assigned_to,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string") {
      const value = candidate.trim();

      if (value) {
        return value;
      }
    }

    if (
      candidate &&
      typeof candidate === "object"
    ) {
      const value =
        candidate.displayValue ||
        candidate.display_value ||
        candidate.name ||
        candidate.label ||
        candidate.value ||
        "";

      if (
        typeof value === "string" &&
        value.trim()
      ) {
        return value.trim();
      }
    }
  }

  // -------------------------------------------------------
  // Last-resort field-array lookup
  // -------------------------------------------------------

  const fieldCollections = [
    incidentContext?.fields,
    incidentContext?.context?.fields,
    incidentContext?.incident?.fields,
    incidentContext?.record?.fields,
    incidentContext?.parsedRecord?.fields,
  ];

  for (const fields of fieldCollections) {
    if (!Array.isArray(fields)) {
      continue;
    }

    for (const field of fields) {
      if (!field || typeof field !== "object") {
        continue;
      }

      const fieldName = String(
        field.name ||
        field.fieldName ||
        field.field_name ||
        field.label ||
        ""
      )
        .trim()
        .toLowerCase()
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ");

      if (
        fieldName === "assigned to" ||
        fieldName === "assignedto"
      ) {
        const value =
          field.displayValue ||
          field.display_value ||
          field.value ||
          field.name ||
          "";

        if (
          typeof value === "string" &&
          value.trim()
        ) {
          return value.trim();
        }
      }
    }
  }

  return "";
}



function showQAAgentVerificationModal({
  expectedAgent = "",
  recordingAgent = "",
  confidence = "UNDETERMINED",
  evidence = "",
  status = "UNKNOWN",
} = {}) {

  return new Promise((resolve) => {

    const modal =
      document.getElementById(
        "qaAgentVerificationModal"
      );

    const expected =
      document.getElementById(
        "qaAgentModalExpected"
      );

    const recording =
      document.getElementById(
        "qaAgentModalRecording"
      );

    const confidenceElement =
      document.getElementById(
        "qaAgentModalConfidence"
      );

    const evidenceElement =
      document.getElementById(
        "qaAgentModalEvidence"
      );

    const approve =
      document.getElementById(
        "btnQAAgentApprove"
      );

    const reject =
      document.getElementById(
        "btnQAAgentReject"
      );

    if (
      !modal ||
      !expected ||
      !recording ||
      !confidenceElement ||
      !evidenceElement ||
      !approve ||
      !reject
    ) {

      console.error(
        "QA agent verification modal elements were not found."
      );

      resolve(false);
      return;
    }


    expected.textContent =
      expectedAgent || "Not available";

    recording.textContent =
      recordingAgent || "Not identified";

    confidenceElement.textContent =
      confidence || "UNDETERMINED";

    evidenceElement.textContent =
      evidence ||
      (
        status === "MISMATCH"
          ? "The recording agent does not match the agent assigned to the incident."
          : "The recording did not reliably identify the agent."
      );


    const previousActiveElement =
      document.activeElement;


    let finished = false;


    const cleanup = (approved) => {

      if (finished) {
        return;
      }

      finished = true;

      modal.classList.add("hidden");

      modal.setAttribute(
        "aria-hidden",
        "true"
      );

      approve.onclick = null;
      reject.onclick = null;

      document.removeEventListener(
        "keydown",
        onKeyDown
      );

      if (
        previousActiveElement &&
        typeof previousActiveElement.focus === "function"
      ) {

        try {
          previousActiveElement.focus();
        } catch (_) {
          // Ignore focus restoration errors.
        }

      }

      resolve(approved);
    };


    const onKeyDown = (event) => {

      if (event.key === "Escape") {

        event.preventDefault();

        cleanup(false);
      }

    };


    approve.onclick = () => {
      cleanup(true);
    };


    reject.onclick = () => {
      cleanup(false);
    };


    document.addEventListener(
      "keydown",
      onKeyDown
    );


    modal.classList.remove("hidden");

    modal.setAttribute(
      "aria-hidden",
      "false"
    );


    requestAnimationFrame(() => {

      try {
        approve.focus();
      } catch (_) {
        // Ignore focus errors.
      }

    });

  });
}


async function verifyQAAudioAgent(
  incidentContext,
  audioAnalysis
) {
  const expectedAgent =
    resolveQAExpectedAgent(incidentContext);

  const recordingAgent =
    audioAnalysis?.agentIdentity?.name ||
    "";

  const recordingConfidence =
    audioAnalysis?.agentIdentity?.confidence ||
    "UNDETERMINED";

  const recordingEvidence =
    audioAnalysis?.agentIdentity?.evidence ||
    "";

  const identity =
    validateQAAgentIdentity({
      expectedAgent,
      recordingAgent,
    });

  console.log("========================================");
  console.log("QA AGENT IDENTITY VERIFICATION");
  console.log("Resolved Expected Agent:", expectedAgent);
  console.log("Identity Context:", incidentContext);
  console.log("Recording Agent:", recordingAgent);
  console.log(
    "Recording Confidence:",
    recordingConfidence
  );
  console.log(
    "Recording Evidence:",
    recordingEvidence
  );
  console.log("Verification:", identity);
  console.log("========================================");

  // -------------------------------------------------------
  // MATCH
  // -------------------------------------------------------

  if (identity.status === "MATCH") {
    console.log(
      "QA AGENT IDENTITY: MATCH — continuing automatically."
    );

    return {
      approved: true,
      status: "MATCH",
      expectedAgent,
      recordingAgent,
      confidence: recordingConfidence,
      evidence: recordingEvidence,
      reason: identity.reason,
      approvalRequired: false,
      reviewerApproved: false,
    };
  }

  // -------------------------------------------------------
  // MISMATCH / UNKNOWN
  // -------------------------------------------------------

  const isMismatch =
    identity.status === "MISMATCH";

  const title =
    isMismatch
      ? "⚠️ Agent Mismatch Detected"
      : "⚠️ Agent Identity Could Not Be Verified";

  let message = `${title}\n\n`;

  message +=
    `Incident Assigned To:\n${expectedAgent || "Not available"}\n\n`;

  message +=
    `Recording Agent:\n${recordingAgent || "Not identified"}\n\n`;

  message +=
    `Recording Confidence:\n${recordingConfidence}\n\n`;

  if (recordingEvidence) {
    message +=
      `Recording Evidence:\n${recordingEvidence}\n\n`;
  }

  if (isMismatch) {
    message +=
      "The agent identified in the recording does not match " +
      "the agent assigned to this incident.\n\n";
  } else {
    message +=
      "The recording could not reliably identify the agent " +
      "assigned to this incident.\n\n";
  }

  message +=
    "Do you want to continue with the Q1-Q17 QA evaluation?\n\n";

  message +=
    "OK = APPROVE and continue\n" +
    "Cancel = REJECT and stop";

  const approved =
    await showQAAgentIdentityApprovalModal({
      status: identity.status,
      expectedAgent,
      recordingAgent,
      confidence: recordingConfidence,
      evidence: recordingEvidence,
    });

  if (approved) {
    console.warn(
      "QA AGENT IDENTITY:",
      identity.status,
      "— reviewer APPROVED continuation."
    );

    return {
      approved: true,
      status: identity.status,
      expectedAgent,
      recordingAgent,
      confidence: recordingConfidence,
      evidence: recordingEvidence,
      reason: identity.reason,
      approvalRequired: true,
      reviewerApproved: true,
    };
  }

  console.warn(
    "QA AGENT IDENTITY:",
    identity.status,
    "— reviewer REJECTED continuation."
  );

  return {
    approved: false,
    status: identity.status,
    expectedAgent,
    recordingAgent,
    confidence: recordingConfidence,
    evidence: recordingEvidence,
    reason: identity.reason,
    approvalRequired: true,
    reviewerApproved: false,
  };
}


async function runQAAudioAnalysis() {
  if (!selectedQAAudioFile) {
    throw new Error(
      "Please upload an agent call recording first."
    );
  }

  const incidentContext =
    buildQAIncidentContext();

  currentQAIncidentContext =
    incidentContext;

  console.log(
    "========================================"
  );

  console.log(
    "QA STEP 2 — AUDIO + INCIDENT CONTEXT"
  );

  console.log(
    "Audio:",
    selectedQAAudioFile.name
  );

  console.log(
    "Incident Context:",
    incidentContext
  );

  console.log(
    "========================================"
  );

  const audioAnalysis =
    await analyzeQAAudio(
      selectedQAAudioFile,
      {
        temperature: 0.1,
        maxTokens: 8000,
      }
    );

  currentQAAudioAnalysis =
    audioAnalysis;

  console.log(
    "========================================"
  );

  console.log(
    "QA AUDIO ANALYSIS COMPLETE"
  );

  console.log(
    audioAnalysis
  );

  console.log(
    "========================================"
  );

  return {
    audio: audioAnalysis,
    incident: incidentContext,
  };
}


function updateQAAudioUI() {
  const selected = document.getElementById("qaSelectedAudio");
  const dropZone = document.getElementById("qaAudioDropZone");
  const name = document.getElementById("qaAudioFileName");
  const meta = document.getElementById("qaAudioFileMeta");
  const generate = document.getElementById("btnGenerateQAReport");

  if (!selected || !dropZone || !name || !meta || !generate) {
    return;
  }

  if (!selectedQAAudioFile) {
    selected.classList.add("hidden");
    dropZone.classList.remove("hidden");
    name.textContent = "—";
    meta.textContent = "—";
    generate.disabled = true;
    return;
  }

  selected.classList.remove("hidden");
  dropZone.classList.add("hidden");

  name.textContent = selectedQAAudioFile.name;

  const type =
    selectedQAAudioFile.type ||
    "Audio file";

  meta.textContent =
    `${type} • ${formatQAAudioFileSize(selectedQAAudioFile.size)}`;

  generate.disabled = false;
}

function setQAAudioFile(file) {
  if (!file) {
    return;
  }

  const allowedExtensions =
    /\.(mp3|wav|m4a|mp4|aac|ogg|webm)$/i;

  const isAudio =
    String(file.type || "").startsWith("audio/") ||
    allowedExtensions.test(file.name);

  if (!isAudio) {
    showToast(
      "Please select a supported audio file such as MP3, WAV, M4A, MP4, AAC, OGG, or WebM."
    );
    return;
  }

  selectedQAAudioFile = file;

  console.log(
    "QA audio selected:",
    file.name,
    file.type,
    file.size
  );

  updateQAAudioUI();
}

function resetQAAudio() {
  selectedQAAudioFile = null;

  currentQAAudioAnalysis = null;
  currentQAIncidentContext = null;
  currentQAAgentVerification = null;

  window.currentQAAudioAnalysis = null;
  window.currentQAIncidentContext = null;
  window.currentQAAgentVerification = null;
  window.currentQAResult = null;

  const input =
    document.getElementById("qaAudioInput");

  if (input) {
    input.value = "";
  }

  updateQAAudioUI();
}

function initQAAnalysisUI() {
  const input =
    document.getElementById("qaAudioInput");

  const choose =
    document.getElementById("btnChooseQAAudio");

  const dropZone =
    document.getElementById("qaAudioDropZone");

  const remove =
    document.getElementById("btnRemoveQAAudio");

  const generate =
    document.getElementById("btnGenerateQAReport");

  if (!input || !choose || !dropZone || !remove || !generate) {
    console.warn(
      "QA Analysis UI elements were not found."
    );
    return;
  }

  choose.addEventListener("click", (event) => {
    event.stopPropagation();
    input.click();
  });

  dropZone.addEventListener("click", (event) => {
    if (event.target.closest("#btnChooseQAAudio")) {
      return;
    }

    input.click();
  });

  dropZone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      input.click();
    }
  });

  input.addEventListener("change", () => {
    const file = input.files?.[0];

    if (file) {
      setQAAudioFile(file);
    }
  });

  remove.addEventListener("click", () => {
    resetQAAudio();
  });

  [
    "dragenter",
    "dragover",
  ].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      event.stopPropagation();
      dropZone.classList.add("dragover");
    });
  });

  [
    "dragleave",
    "drop",
  ].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      event.stopPropagation();
      dropZone.classList.remove("dragover");
    });
  });

  dropZone.addEventListener("drop", (event) => {
    const file =
      event.dataTransfer?.files?.[0];

    if (file) {
      setQAAudioFile(file);
    }
  });

  generate.addEventListener("click", async () => {
    if (!selectedQAAudioFile) {
      showToast(
        "Please upload an agent call recording first."
      );
      return;
    }

    const loading =
      document.getElementById("qaLoading");

    const result =
      document.getElementById("qaResult");

    const status =
      document.getElementById("qaLoadingStatus");

    const button =
      document.getElementById("btnGenerateQAReport");

    if (result) {
      result.classList.add("hidden");
    }

    if (loading) {
      loading.classList.remove("hidden");
    }

    if (button) {
      button.disabled = true;
    }

    if (status) {
      status.textContent =
        "Sending the call recording to Gemini for audio analysis...";
    }

    try {
      if (status) {
        status.textContent =
          "Analyzing the call against the incident, KB, tags and QA standards...";
      }

      const analysis =
        await runQAAudioAnalysis();

      console.log(
        "QA Step 2 result:",
        analysis
      );

      window.currentQAAudioAnalysis =
        analysis.audio;

      window.currentQAIncidentContext =
        analysis.incident;

      // =====================================================
      // QA AGENT IDENTITY VERIFICATION GATE
      // =====================================================

      if (status) {
        status.textContent =
          "Verifying the recording agent against the incident...";
      }

      const agentVerification =
        await verifyQAAudioAgent(
          analysis.incident,
          analysis.audio
        );

      console.log(
        "QA Agent Verification Result:",
        agentVerification
      );

      currentQAAgentVerification =
        agentVerification;

      window.currentQAAgentVerification =
        agentVerification;

      // =====================================================
      // STOP IF REVIEWER REJECTED
      // =====================================================

      if (!agentVerification.approved) {
        console.warn(
          "QA evaluation stopped because agent identity verification was rejected."
        );

        window.currentQAResult = null;

        if (result) {
          result.classList.add("hidden");
        }

        if (status) {
          status.textContent =
            "QA evaluation stopped — recording was not approved for this incident.";
        }

        showToast(
          "QA evaluation stopped — the recording was not approved for this incident."
        );

        return;
      }

      // =====================================================
      // APPROVED / MATCH
      // =====================================================

      if (status) {
        status.textContent =
          agentVerification.status === "MATCH"
            ? "Agent verified. Running Q1-Q17 QA evaluation..."
            : "Agent verification approved. Running Q1-Q17 QA evaluation...";
      }

      // =====================================================
      // QA STEP 3 — Q1-Q17 EVALUATION
      // =====================================================

      const qaResult =
        await evaluateQA({
          incidentContext:
            analysis.incident,

          audioAnalysis:
            analysis.audio,
        });

      // =====================================================
      // QA AGENT IDENTITY AUDIT TRAIL
      // =====================================================
      //
      // Preserve the verification decision inside the final
      // QA result so exports/reports can distinguish:
      //
      // MATCH
      //   -> automatically verified
      //
      // MISMATCH / UNKNOWN + APPROVED
      //   -> manually approved by reviewer
      //
      // REJECTED
      //   -> never reaches this point
      // =====================================================

      qaResult.agentVerification =
        agentVerification;

      qaResult.metadata = {
        ...(qaResult.metadata || {}),

        agentVerificationStatus:
          agentVerification?.status ||
          "UNKNOWN",

        agentVerificationDecision:
          agentVerification?.reviewerApproved
            ? "APPROVED"
            : agentVerification?.status === "MATCH"
              ? "AUTOMATIC_MATCH"
              : "UNKNOWN",

        expectedAgent:
          agentVerification?.expectedAgent ||
          "",

        recordingAgent:
          agentVerification?.recordingAgent ||
          "",

        recordingAgentConfidence:
          agentVerification?.confidence ||
          "UNDETERMINED",

        agentVerificationReason:
          agentVerification?.reason ||
          "",

        reviewerApproved:
          agentVerification?.reviewerApproved === true,

        approvalRequired:
          agentVerification?.approvalRequired === true,
      };

      console.log("========================================");
      console.log("QA AGENT IDENTITY AUDIT TRAIL");
      console.log(
        "Verification Status:",
        agentVerification?.status
      );
      console.log(
        "Expected Agent:",
        agentVerification?.expectedAgent
      );
      console.log(
        "Recording Agent:",
        agentVerification?.recordingAgent
      );
      console.log(
        "Approval Required:",
        agentVerification?.approvalRequired
      );
      console.log(
        "Reviewer Approved:",
        agentVerification?.reviewerApproved
      );
      console.log(
        "Final Decision:",
        qaResult.metadata.agentVerificationDecision
      );
      console.log("========================================");

      window.currentQAResult =
        qaResult;

      console.log(
        "QA Step 3 result:",
        qaResult
      );

      if (status) {
        status.textContent =
          "Q1-Q17 QA evaluation completed successfully.";
      }

      if (result) {
        result.classList.remove("hidden");
      }

      // Export buttons are intentionally enabled only when
      // an actual QA result exists.
      const wordButton =
        document.getElementById(
          "btnExportQAWord"
        );

      const pdfButton =
        document.getElementById(
          "btnExportQAPDF"
        );

      const excelButton =
        document.getElementById(
          "btnExportQAExcel"
        );

      if (wordButton) {
        wordButton.disabled = false;
      }

      if (pdfButton) {
        pdfButton.disabled = false;
      }

      if (excelButton) {
        excelButton.disabled = false;
      }

      showToast(
        "QA evaluation completed successfully. Q1-Q17 results are now available."
      );

    } catch (error) {
      console.error(
        "QA audio analysis failed:",
        error
      );

      currentQAAudioAnalysis = null;

      if (status) {
        status.textContent =
          "Audio analysis failed. Please review the error and try again.";
      }

      showToast(
        `QA audio analysis failed: ${error?.message || error}`
      );

    } finally {
      if (loading) {
        loading.classList.add("hidden");
      }

      if (button) {
        button.disabled =
          !selectedQAAudioFile;
      }
    }
  });

  updateQAAudioUI();

  console.log(
    "AI Call QA Analysis UI initialized."
  );
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initQAAnalysisUI,
    { once: true }
  );
} else {
  initQAAnalysisUI();
}


// =========================================================
// QA STEP 4 — RESULT RENDERER
// =========================================================

// =========================================================
// QA STEP 4 — RESULT RENDERER
// =========================================================

function qaSafeText(value, fallback = "Not available") {
  if (value === null || value === undefined) {
    return fallback;
  }

  const result = String(value).trim();

  return result || fallback;
}

function qaArrayText(value) {
  if (!Array.isArray(value)) {
    return qaSafeText(value, "None");
  }

  const values = value
    .map((item) => qaSafeText(item, ""))
    .filter(Boolean);

  return values.length ? values.join(" • ") : "None";
}

function qaResultBadge(value, criterion = {}) {

  const normalized =
    qaSafeText(value, "")
      .toUpperCase()
      .replace(/-/g, "_");

  if (criterion.type === "score") {
    return {
      label: qaSafeText(value, "—"),
      className: "qa-badge-score",
    };
  }

  if (normalized === "YES") {
    return {
      label: "YES",
      className: "qa-badge-yes",
    };
  }

  if (normalized === "NO") {
    return {
      label: "NO",
      className: "qa-badge-no",
    };
  }

  if (
    normalized === "N/A" ||
    normalized === "NA"
  ) {
    return {
      label: "N/A",
      className: "qa-badge-na",
    };
  }

  if (
    normalized === "UNABLE_TO_DETERMINE" ||
    normalized === "UNDETERMINED"
  ) {
    return {
      label: "Unable to Determine",
      className: "qa-badge-unknown",
    };
  }

  return {
    label: qaSafeText(value, "—"),
    className: "qa-badge-neutral",
  };
}

function qaExtractQuestions(result) {

  if (Array.isArray(result?.questions)) {
    return result.questions;
  }

  if (Array.isArray(result?.criteria)) {
    return result.criteria;
  }

  const output = [];

  for (let i = 1; i <= 17; i++) {

    const key =
      window.QA_CRITERIA?.find(
        (item) => item.id === i
      )?.key;

    if (!key) {
      continue;
    }

    const item =
      result?.[key] ||
      result?.answers?.[key] ||
      result?.results?.[key];

    if (item !== undefined) {
      output.push({
        id: i,
        key,
        ...(
          typeof item === "object"
            ? item
            : { result: item }
        ),
      });
    }
  }

  return output;
}

function renderQAResult(result) {

  const root =
    document.getElementById("qaResult");

  const questions =
    document.getElementById("qaResultQuestions");

  const score =
    document.getElementById("qaOverallScore");

  if (!root || !questions) {
    console.warn(
      "QA result UI elements were not found."
    );
    return;
  }

  if (!result) {
    root.classList.add("hidden");
    return;
  }

  root.classList.remove("hidden");

  // =======================================================
  // HELPERS
  // =======================================================

  const overall =
    result?.overall ||
    result?.score ||
    result?.overallScore ||
    {};

  const q17 =
    result?.q17 ||
    result?.feedback ||
    {};

  // =======================================================
  // ROBUST QA SCORE EXTRACTION
  // =======================================================
  //
  // Supports:
  // percentage
  // percentageScore
  // scorePercentage
  // score
  // value
  // finalScore
  // qaScore
  // nested result/evaluation structures
  //
  // If a numeric score + maxScore exists, calculate percentage.
  // If no score exists, calculate percentage from YES/NO answers.
  // =======================================================

  function qaNumeric(value) {
    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return NaN;
    }

    if (typeof value === "number") {
      return Number.isFinite(value)
        ? value
        : NaN;
    }

    if (typeof value === "string") {
      const cleaned = value
        .replace("%", "")
        .replace(/,/g, "")
        .trim();

      if (!cleaned) {
        return NaN;
      }

      const numeric = Number(cleaned);

      return Number.isFinite(numeric)
        ? numeric
        : NaN;
    }

    return NaN;
  }

  function qaPercentageFromCandidate(value) {
    const numeric = qaNumeric(value);

    if (!Number.isFinite(numeric)) {
      return NaN;
    }

    // Already a percentage.
    if (numeric > 1 && numeric <= 100) {
      return numeric;
    }

    // Fraction such as 0.82 -> 82%.
    if (numeric >= 0 && numeric <= 1) {
      return numeric * 100;
    }

    return NaN;
  }

  let scoreValue = NaN;

  // -------------------------------------------------------
  // DIRECT PERCENTAGE VALUES
  // -------------------------------------------------------

  const percentageCandidates = [
    overall?.percentage,
    overall?.percentageScore,
    overall?.scorePercentage,

    result?.percentage,
    result?.percentageScore,
    result?.overallPercentage,

    result?.results?.percentage,
    result?.results?.percentageScore,

    result?.evaluation?.percentage,
  ];

  for (const candidate of percentageCandidates) {

    const percentage =
      qaPercentageFromCandidate(candidate);

    if (Number.isFinite(percentage)) {
      scoreValue = percentage;
      break;
    }
  }

  // -------------------------------------------------------
  // SCORE + MAX SCORE
  // -------------------------------------------------------

  if (!Number.isFinite(scoreValue)) {

    const rawScoreCandidates = [
      overall?.score,
      overall?.value,

      result?.score,
      result?.qaScore,
      result?.finalScore,

      result?.results?.score,
      result?.evaluation?.score,
    ];

    const maxScoreCandidates = [
      overall?.maxScore,
      overall?.maximumScore,
      overall?.totalScore,

      result?.maxScore,
      result?.maximumScore,
      result?.totalScore,

      result?.results?.maxScore,
      result?.evaluation?.maxScore,
    ];

    let rawScore = NaN;
    let rawMaxScore = NaN;

    for (const candidate of rawScoreCandidates) {

      const numeric =
        qaNumeric(candidate);

      if (Number.isFinite(numeric)) {
        rawScore = numeric;
        break;
      }
    }

    for (const candidate of maxScoreCandidates) {

      const numeric =
        qaNumeric(candidate);

      if (Number.isFinite(numeric) && numeric > 0) {
        rawMaxScore = numeric;
        break;
      }
    }

    if (
      Number.isFinite(rawScore) &&
      Number.isFinite(rawMaxScore)
    ) {

      scoreValue =
        (rawScore / rawMaxScore) * 100;
    }
  }

  // -------------------------------------------------------
  // FALLBACK — CALCULATE FROM Q1-Q17 ANSWERS
  // -------------------------------------------------------

  if (!Number.isFinite(scoreValue)) {

    const qaQuestions =
      extractQuestions(result)
        .map(normalizeQuestion);

    let yesCount = 0;
    let noCount = 0;

    qaQuestions.forEach((question) => {

      const answer =
        String(
          question?.answer ??
          question?.result ??
          ""
        )
          .trim()
          .toUpperCase();

      if (answer === "YES") {
        yesCount += 1;
      }

      if (answer === "NO") {
        noCount += 1;
      }
    });

    const evaluated =
      yesCount + noCount;

    if (evaluated > 0) {

      scoreValue =
        (yesCount / evaluated) * 100;

    }
  }

  // -------------------------------------------------------
  // FINAL NORMALIZATION
  // -------------------------------------------------------

  if (Number.isFinite(scoreValue)) {

    scoreValue =
      Math.max(
        0,
        Math.min(
          100,
          scoreValue
        )
      );

  }

  const maxScore =
    Number(
      overall?.maxScore ??
      0
    );

  const rating =
    qaSafeText(
      overall?.rating,
      "Evaluation complete"
    );

  const summary =
    qaSafeText(
      overall?.summary,
      "No executive summary was returned by the AI evaluator."
    );

  const metadata =
    result?.metadata ||
    {};

  const incidentNumber =
    metadata?.ticketNumber ||
    result?.ticketNumber ||
    currentQAIncidentContext?.number ||
    "Current Incident";

  const agent =
    metadata?.agentName ||
    result?.agentName ||
    currentQAIncidentContext?.assignedTo ||
    currentQAIncidentContext?.assigned_to ||
    "Not available";

  const evaluationType =
    metadata?.evaluationType ||
    result?.evaluationType ||
    "Call";

  // =======================================================
  // HERO
  // =======================================================

  if (score) {
    score.textContent =
      Number.isFinite(scoreValue)
        ? `${scoreValue.toFixed(0)}%`
        : "—";
  }

  const meta =
    document.getElementById("qaResultMeta");

  if (meta) {
    meta.textContent =
      `${agent} • ${incidentNumber} • AI-assisted QA evaluation`;
  }

  const ratingElement =
    document.getElementById("qaReportRating");

  if (ratingElement) {
    ratingElement.textContent =
      rating;
  }

  const statusElement =
    document.getElementById("qaReportStatus");

  if (statusElement) {

    const numericScore =
      Number.isFinite(scoreValue)
        ? scoreValue
        : null;

    let statusText =
      "Evaluation Complete";

    if (numericScore !== null) {

      if (numericScore >= 90) {
        statusText = "Excellent Performance";
      } else if (numericScore >= 80) {
        statusText = "Strong Performance";
      } else if (numericScore >= 70) {
        statusText = "Meets Expectations";
      } else if (numericScore >= 60) {
        statusText = "Needs Improvement";
      } else {
        statusText = "Immediate Coaching Required";
      }

    }

    statusElement.textContent =
      statusText;
  }

  // =======================================================
  // INFORMATION CARDS
  // =======================================================

  const agentElement =
    document.getElementById("qaReportAgent");

  if (agentElement) {
    agentElement.textContent =
      qaSafeText(agent);
  }

  const incidentElement =
    document.getElementById("qaReportIncident");

  if (incidentElement) {
    incidentElement.textContent =
      qaSafeText(incidentNumber);
  }

  const evaluationElement =
    document.getElementById("qaReportEvaluationType");

  if (evaluationElement) {
    evaluationElement.textContent =
      qaSafeText(evaluationType);
  }

  const verificationElement =
    document.getElementById("qaReportVerification");

  if (verificationElement) {

    const verification =
      window.currentQAAgentVerification ||
      {};

    const verificationStatus =
      String(
        verification?.status ||
        "UNKNOWN"
      ).toUpperCase();

    if (verificationStatus === "MATCH") {
      verificationElement.textContent =
        "✓ MATCH";
    } else if (
      verification?.reviewerApproved
    ) {
      verificationElement.textContent =
        "✓ APPROVED";
    } else if (
      verificationStatus === "MISMATCH"
    ) {
      verificationElement.textContent =
        "⚠ MISMATCH";
    } else {
      verificationElement.textContent =
        "REVIEWED";
    }

  }

  // =======================================================
  // EXECUTIVE SUMMARY
  // =======================================================

  const summaryElement =
    document.getElementById("qaReportSummary");

  if (summaryElement) {
    summaryElement.textContent =
      summary;
  }

  // =======================================================
  // QUESTIONS
  // =======================================================

  const criteria =
    window.QA_CRITERIA ||
    [];

  const items =
    qaExtractQuestions(result);

  const questionCount =
    document.getElementById("qaQuestionCount");

  if (questionCount) {
    questionCount.textContent =
      `${items.length} criteria reviewed`;
  }

  // =======================================================
  // SCORE STATISTICS
  // =======================================================

  let positive = 0;
  let negative = 0;
  let na = 0;
  let unknown = 0;

  items.forEach((item) => {

    const value =
      item?.answer ??
      item?.result ??
      item?.value ??
      item?.status ??
      item?.score ??
      "";

    const normalized =
      qaSafeText(value, "")
        .toUpperCase()
        .replace(/-/g, "_");

    if (normalized === "YES") {
      positive++;
    } else if (normalized === "NO") {
      negative++;
    } else if (
      normalized === "N/A" ||
      normalized === "NA"
    ) {
      na++;
    } else if (
      normalized === "UNABLE_TO_DETERMINE" ||
      normalized === "UNDETERMINED"
    ) {
      unknown++;
    }

  });

  const answeredElement =
    document.getElementById("qaScoreAnswered");

  const passedElement =
    document.getElementById("qaScorePassed");

  const failedElement =
    document.getElementById("qaScoreFailed");

  const naElement =
    document.getElementById("qaScoreNA");

  if (answeredElement) {
    answeredElement.textContent =
      items.length;
  }

  if (passedElement) {
    passedElement.textContent =
      positive;
  }

  if (failedElement) {
    failedElement.textContent =
      negative;
  }

  if (naElement) {
    naElement.textContent =
      na;
  }

  // =======================================================
  // QUESTION RENDERING
  // =======================================================

  if (!items.length) {

    questions.innerHTML = `
      <div class="qa-question-card">
        <div class="qa-question-number">—</div>
        <div>
          <div class="qa-question-title">
            No question-level results were returned.
          </div>
          <div class="qa-question-evidence">
            The overall evaluation was received, but
            individual Q1–Q17 records were not available.
          </div>
        </div>
        <div class="qa-question-score qa-badge-neutral">
          REVIEW
        </div>
      </div>
    `;

  } else {

    questions.innerHTML =
      items.map((item, index) => {

        const criterion =
          criteria.find(
            (candidate) =>
              candidate.id === Number(item.id)
          ) ||
          {};

        const value =
          item?.answer ??
          item?.result ??
          item?.value ??
          item?.status ??
          item?.score ??
          "—";

        const evidence =
          item?.evidence ??
          item?.reason ??
          item?.reasoning ??
          item?.explanation ??
          item?.notes ??
          "";

        const confidence =
          item?.confidence ||
          "";

        const badge =
          qaResultBadge(
            value,
            criterion
          );

        return `
          <div class="qa-question-card">

            <div class="qa-question-number">
              Q${item?.id || index + 1}
            </div>

            <div>

              <div class="qa-question-title">
                ${qaSafeText(
                  criterion.title ||
                  item?.title ||
                  item?.question,
                  `Question ${item?.id || index + 1}`
                )}
              </div>

              ${
                evidence
                  ? `
                    <div class="qa-question-evidence">
                      ${qaSafeText(evidence)}
                    </div>
                  `
                  : ""
              }

              ${
                confidence
                  ? `
                    <div class="qa-question-evidence">
                      Confidence: ${qaSafeText(confidence)}
                    </div>
                  `
                  : ""
              }

            </div>

            <div class="qa-question-score ${badge.className}">
              ${badge.label}
            </div>

          </div>
        `;

      }).join("");
  }

  // =======================================================
  // COACHING HELPERS
  // =======================================================

  const normalizeFeedback =
    (value) => {

      if (!Array.isArray(value)) {
        const text =
          qaSafeText(value, "");

        return text
          ? [text]
          : [];
      }

      return value
        .map((item) => {

          if (
            item &&
            typeof item === "object"
          ) {

            return (
              item.text ||
              item.message ||
              item.description ||
              item.action ||
              item.title ||
              ""
            );

          }

          return String(item || "");

        })
        .map((item) =>
          String(item || "").trim()
        )
        .filter(Boolean);

    };

  const strengths =
    normalizeFeedback(
      q17?.strengths
    );

  const coaching =
    normalizeFeedback(
      q17?.coaching
    );

  const otis =
    normalizeFeedback(
      q17?.otis
    );

  // =======================================================
  // COACHING LIST RENDERER
  // =======================================================

  const renderFeedbackList =
    (values, emptyText) => {

      if (!values.length) {
        return `
          <div class="qa-coaching-item">
            ${qaSafeText(
              emptyText,
              "No additional feedback was provided."
            )}
          </div>
        `;
      }

      return values
        .map(
          (value) => `
            <div class="qa-coaching-item">
              ${qaSafeText(value)}
            </div>
          `
        )
        .join("");

    };

  const strengthsElement =
    document.getElementById("qaStrengths");

  if (strengthsElement) {
    strengthsElement.innerHTML =
      renderFeedbackList(
        strengths,
        "No specific strengths were identified."
      );
  }

  const coachingElement =
    document.getElementById("qaCoaching");

  if (coachingElement) {
    coachingElement.innerHTML =
      renderFeedbackList(
        coaching,
        "No specific coaching priorities were identified."
      );
  }

  const otiElement =
    document.getElementById("qaOTIs");

  if (otiElement) {
    otiElement.innerHTML =
      renderFeedbackList(
        otis,
        "No specific opportunities to improve were identified."
      );
  }

  const remarksElement =
    document.getElementById("qaRemarks");

  if (remarksElement) {

    remarksElement.textContent =
      qaSafeText(
        q17?.remarks,
        "No final remarks were provided."
      );

  }

  // =======================================================
  // COACHING ACTION PLAN
  // =======================================================

  const actionPlan =
    document.getElementById(
      "qaCoachingActionPlan"
    );

  if (actionPlan) {

    const actions = [
      ...coaching,
      ...otis,
    ];

    if (!actions.length) {

      actionPlan.innerHTML = `
        <div class="qa-action-empty">
          No additional coaching actions were identified
          from this evaluation.
        </div>
      `;

    } else {

      actionPlan.innerHTML =
        actions
          .slice(0, 8)
          .map(
            (action, index) => `
              <div class="qa-action-item">

                <div class="qa-action-number">
                  ${index + 1}
                </div>

                <div class="qa-action-text">
                  ${qaSafeText(action)}
                </div>

              </div>
            `
          )
          .join("");

    }

  }

  // =======================================================
  // ENABLE EXPORTS
  // =======================================================

  [
    "btnExportQAWord",
    "btnExportQAPDF",
    "btnExportQAExcel",
  ].forEach((id) => {

    const button =
      document.getElementById(id);

    if (button) {
      button.disabled = false;
    }

  });

  console.log(
    "QA performance report rendered:",
    {
      score: scoreValue,
      maxScore,
      rating,
      questions: items.length,
      strengths: strengths.length,
      coaching: coaching.length,
      otis: otis.length,
    }
  );
}

window.renderQAResult = renderQAResult;

// =========================================================
// QA REPORT EXPORT — PDF
// =========================================================
// The QA report is generated from the completed QA result.
// Nothing is rendered into the side panel for export.
// =========================================================

async function exportCurrentQAReportPDF() {

  const result =
    window.currentQAResult;

  if (!result) {
    showToast(
      "Please complete the QA evaluation first."
    );
    return;
  }

  const button =
    document.getElementById(
      "btnExportQAPDF"
    );

  try {

    if (button) {
      button.disabled = true;
    }

    showToast(
      "Preparing professional QA PDF report..."
    );

    const blob =
      await exportQAReportPDF(
        result
      );

    const incidentNumber =
      String(
        result?.metadata?.ticketNumber ||
        result?.ticketNumber ||
        currentQAIncidentContext?.number ||
        "Incident"
      ).replace(
        /[^a-z0-9_-]/gi,
        "_"
      );

    downloadReportBlob(
      blob,
      `QA-Evaluation-Report-${incidentNumber}.pdf`
    );

    showToast(
      "QA PDF report downloaded successfully."
    );

  } catch (error) {

    console.error(
      "QA PDF EXPORT ERROR:",
      error
    );

    showToast(
      error?.message ||
      "Unable to export QA PDF report."
    );

  } finally {

    if (button) {
      button.disabled =
        !window.currentQAResult;
    }
  }
}


// =========================================================
// QA PDF EXPORT BUTTON
// =========================================================

document
  .getElementById("btnExportQAPDF")
  ?.addEventListener(
    "click",
    exportCurrentQAReportPDF
  );

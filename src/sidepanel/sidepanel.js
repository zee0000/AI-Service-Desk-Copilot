// =========================================
// AI SERVICE DESK COPILOT V2
// SIDEPANEL
// =========================================

"use strict";
import {
  generateIncidentReportAI,
} from "../ai/reports/report-engine.js";

import {
  exportIncidentReportPDF,
} from "../ai/reports/pdf-report.js";

import {
  generateIncidentReportDOCX,
} from "../ai/reports/docx-report.js";

import {
  downloadExcelReport,
} from "../ai/reports/excel-report.js";

import {
  renderIncidentReport,
} from "../ai/reports/report-ui.js";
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

  const aiChatLauncher =
    document.getElementById("aiChatLauncher");

  const aiChatWindow =
    document.getElementById("aiChatWindow");

  const closeAIChat =
    document.getElementById("closeAIChat");

  const aiChatInput =
    document.getElementById("aiChatInput");
    const sendAIChat =
  document.getElementById("sendAIChat");

const aiChatMessages =
  document.getElementById("aiChatMessages");


  // -----------------------------------------
  // OPEN CHAT
  // -----------------------------------------

  aiChatLauncher?.addEventListener(
    "click",
    () => {

      if (!aiChatWindow) return;

      aiChatWindow.classList.remove("hidden");

      aiChatWindow.setAttribute(
        "aria-hidden",
        "false"
      );

      // Focus the input automatically
      setTimeout(() => {
        aiChatInput?.focus();
      }, 100);

    }
  );


  // -----------------------------------------
  // CLOSE CHAT
  // -----------------------------------------

  closeAIChat?.addEventListener(
    "click",
    () => {

      if (!aiChatWindow) return;

      aiChatWindow.classList.add("hidden");

      aiChatWindow.setAttribute(
        "aria-hidden",
        "true"
      );

    }
  );


  // -----------------------------------------
  // ESCAPE TO CLOSE
  // -----------------------------------------

  document.addEventListener(
    "keydown",
    (event) => {

      if (
        event.key === "Escape" &&
        aiChatWindow &&
        !aiChatWindow.classList.contains("hidden")
      ) {

        aiChatWindow.classList.add("hidden");

        aiChatWindow.setAttribute(
          "aria-hidden",
          "true"
        );

      }

    }
  );
  // -----------------------------------------
// ADD CHAT MESSAGE
// -----------------------------------------

function addAIChatMessage(text, type = "ai") {

  if (!aiChatMessages) return;

  const message = document.createElement("div");

  message.className =
    `ai-chat-message ${type}`;

  const avatar = document.createElement("div");

  avatar.className =
    "ai-chat-message-avatar";

  avatar.textContent =
    type === "user"
      ? "👤"
      : "🤖";

  const content =
    document.createElement("div");

  content.className =
    "ai-chat-message-content";

  const bubble =
    document.createElement("div");

  bubble.className =
    "ai-chat-message-bubble";

  /*
   * textContent is intentional here.
   * It prevents user-entered text from
   * being interpreted as HTML.
   */
  bubble.textContent = text;

  const time =
    document.createElement("div");

  time.className =
    "ai-chat-message-time";

  time.textContent =
    type === "user"
      ? "You"
      : "AI Assistant";

  content.appendChild(bubble);
  content.appendChild(time);

  message.appendChild(avatar);
  message.appendChild(content);

  aiChatMessages.appendChild(message);

  aiChatMessages.scrollTop =
    aiChatMessages.scrollHeight;
}
// =========================================
// AI CHAT UI HELPERS
// =========================================

function getAIChatMessagesContainer() {

  return document.getElementById(
    "aiChatMessages"
  );

}


function showAIChatTyping() {

  const container =
    getAIChatMessagesContainer();

  if (!container) return;


  if (
    document.getElementById(
      "aiChatTyping"
    )
  ) {
    return;
  }


  const typing =
    document.createElement("div");

  typing.id =
    "aiChatTyping";

  typing.className =
    "ai-chat-message ai";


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


  container.scrollTop =
    container.scrollHeight;

}


function hideAIChatTyping() {

  document
    .getElementById(
      "aiChatTyping"
    )
    ?.remove();

}


// =========================================
// BUILD CHAT INCIDENT CONTEXT
// =========================================

function buildAIChatIncidentContext() {

  return {

    fields:
      currentIncident?.fields || [],

    timeline:
      currentContext?.timeline ||
      window.currentTimeline ||
      [],

    workNotes:
      currentContext?.workNotes ||
      window.currentWorkNotes ||
      [],

    emails:
      currentContext?.communications ||
      window.currentEmails ||
      [],

    fieldChanges:
      currentContext?.fieldChanges ||
      window.currentFieldChanges ||
      [],

    attachments:
      currentAttachments ||
      currentContext?.attachments ||
      [],

    knowledge:
      currentContext?.knowledge ||
      window.currentKnowledge ||
      [],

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

  const values = chatReportArray(items)
    .filter(
      (item) =>
        item !== null &&
        item !== undefined &&
        String(item).trim() !== ""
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
              ${escapeAIChatHtml(
                typeof item === "string"
                  ? item
                  : JSON.stringify(item)
              )}
            </li>
          `
        )
        .join("")}
    </ul>
  `;
}

function renderChatReportParagraph(
  value,
  fallback = "Not available."
) {

  const text =
    chatReportString(value, "");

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

function addAIChatReportMessage(report) {

  if (!aiChatMessages || !report) {
    return;
  }

  const metadata =
    report.metadata || {};

  const overview =
    report.incidentOverview || {};

  const status =
    report.statusAssessment || {};

  const investigation =
    report.investigation || {};

  const communication =
    report.customerCommunication || {};

  const rootCause =
    report.rootCause || {};

  const resolution =
    report.resolutionAnalysis || {};

  const timeline =
    chatReportArray(report.timeline);

  const attachments =
    chatReportArray(
      report.attachmentIntelligence
    );

  const outstandingActions =
    chatReportArray(
      report.outstandingActions
    );

  const evidenceMatrix =
    chatReportArray(
      report.evidenceMatrix
    );


  const message =
    document.createElement("div");

  message.className =
    "ai-chat-message ai ai-chat-report-message";


  const avatar =
    document.createElement("div");

  avatar.className =
    "ai-chat-message-avatar";

  avatar.textContent = "🤖";


  const content =
    document.createElement("div");

  content.className =
    "ai-chat-message-content";


  const bubble =
    document.createElement("div");

  bubble.className =
    "ai-chat-message-bubble ai-chat-report-bubble";


  // =======================================
  // HEADER
  // =======================================

  const header =
    document.createElement("div");

  header.className =
    "ai-chat-report-header";

  header.innerHTML = `
    <div class="ai-chat-report-icon">
      📋
    </div>

    <div>
      <div class="ai-chat-report-title">
        Complete Incident Investigation Report
      </div>

      <div class="ai-chat-report-subtitle">
        Evidence-based AI investigation
      </div>
    </div>
  `;

  bubble.appendChild(header);


  // =======================================
  // INCIDENT META
  // =======================================

  const meta =
    document.createElement("div");

  meta.className =
    "ai-chat-report-meta";

  meta.innerHTML = `
    <div class="ai-chat-report-incident-number">
      ${escapeAIChatHtml(
        chatReportString(
          metadata.incidentNumber,
          "Incident"
        )
      )}
    </div>

    <div class="ai-chat-report-short-description">
      ${escapeAIChatHtml(
        chatReportString(
          metadata.shortDescription,
          "Incident Investigation Report"
        )
      )}
    </div>
  `;

  bubble.appendChild(meta);


  // =======================================
  // STATUS GRID
  // =======================================

  const statusGrid =
    document.createElement("div");

  statusGrid.className =
    "ai-chat-report-status-grid";

  statusGrid.innerHTML = `
    <div class="ai-chat-report-status-card">
      <div class="ai-chat-report-status-label">
        STATUS
      </div>

      <div class="ai-chat-report-status-value">
        ${escapeAIChatHtml(
          chatReportString(
            status.status ||
            metadata.status,
            "Unknown"
          )
        )}
      </div>
    </div>

    <div class="ai-chat-report-status-card">
      <div class="ai-chat-report-status-label">
        PRIORITY
      </div>

      <div class="ai-chat-report-status-value">
        ${escapeAIChatHtml(
          chatReportString(
            metadata.priority,
            "Unknown"
          )
        )}
      </div>
    </div>

    <div class="ai-chat-report-status-card">
      <div class="ai-chat-report-status-label">
        IMPACT
      </div>

      <div class="ai-chat-report-status-value">
        ${escapeAIChatHtml(
          chatReportString(
            metadata.impact,
            "Unknown"
          )
        )}
      </div>
    </div>

    <div class="ai-chat-report-status-card">
      <div class="ai-chat-report-status-label">
        CONFIDENCE
      </div>

      <div class="ai-chat-report-confidence">
        ${escapeAIChatHtml(
          chatReportString(
            status.confidence,
            "NOT_ESTABLISHED"
          ).replace(/_/g, " ")
        )}
      </div>
    </div>
  `;

  bubble.appendChild(statusGrid);


  // =======================================
  // EXECUTIVE SUMMARY
  // =======================================

  const executive =
    document.createElement("div");

  executive.className =
    "ai-chat-report-section";

  executive.innerHTML = `
    <div class="ai-chat-report-section-title">
      🎯 Executive Summary
    </div>

    ${renderChatReportParagraph(
      report.executiveSummary
    )}
  `;

  bubble.appendChild(executive);


  // =======================================
  // INCIDENT OVERVIEW
  // =======================================

  const overviewSection =
    document.createElement("div");

  overviewSection.className =
    "ai-chat-report-section";

  overviewSection.innerHTML = `
    <div class="ai-chat-report-section-title">
      📋 Incident Overview
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Reported Problem</strong>
      ${renderChatReportParagraph(
        overview.reportedProblem
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Business Impact</strong>
      ${renderChatReportParagraph(
        overview.businessImpact
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Affected Users</strong>
      ${renderChatReportList(
        overview.affectedUsers
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Affected Services</strong>
      ${renderChatReportList(
        overview.affectedServices
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Current Situation</strong>
      ${renderChatReportParagraph(
        overview.currentSituation
      )}
    </div>
  `;

  bubble.appendChild(overviewSection);


  // =======================================
  // INVESTIGATION
  // =======================================

  const investigationSection =
    document.createElement("div");

  investigationSection.className =
    "ai-chat-report-section";

  investigationSection.innerHTML = `
    <div class="ai-chat-report-section-title">
      🔎 Investigation
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Observed Symptoms</strong>
      ${renderChatReportList(
        investigation.symptoms
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Troubleshooting Performed</strong>
      ${renderChatReportList(
        investigation.troubleshootingPerformed
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Technical Findings</strong>
      ${renderChatReportList(
        investigation.technicalFindings
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Important Events</strong>
      ${renderChatReportList(
        investigation.importantEvents
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Investigation Analysis</strong>
      ${renderChatReportParagraph(
        investigation.analysis
      )}
    </div>
  `;

  bubble.appendChild(investigationSection);


  // =======================================
  // TIMELINE
  // =======================================

  const timelineSection =
    document.createElement("div");

  timelineSection.className =
    "ai-chat-report-section";

  timelineSection.innerHTML = `
    <div class="ai-chat-report-section-title">
      🕒 Timeline
    </div>

    <div class="ai-chat-report-timeline">
      ${
        timeline.length
          ? timeline
              .map(
                (item, index) => `
                  <div class="ai-chat-report-timeline-item">

                    <div class="ai-chat-report-timeline-number">
                      ${index + 1}
                    </div>

                    <div class="ai-chat-report-timeline-content">

                      <div class="ai-chat-report-timeline-date">
                        ${escapeAIChatHtml(
                          chatReportString(
                            item?.date,
                            "Date unavailable"
                          )
                        )}
                      </div>

                      <div class="ai-chat-report-timeline-event">
                        ${escapeAIChatHtml(
                          chatReportString(
                            item?.event,
                            "Event unavailable"
                          )
                        )}
                      </div>

                      <div class="ai-chat-report-timeline-source">
                        Source:
                        ${escapeAIChatHtml(
                          chatReportString(
                            item?.source,
                            "Incident evidence"
                          )
                        )}
                      </div>

                    </div>

                  </div>
                `
              )
              .join("")
          : `
              <div class="ai-chat-report-empty">
                No meaningful timeline events were identified.
              </div>
            `
      }
    </div>
  `;

  bubble.appendChild(timelineSection);


  // =======================================
  // CUSTOMER COMMUNICATION
  // =======================================

  const communicationSection =
    document.createElement("div");

  communicationSection.className =
    "ai-chat-report-section";

  communicationSection.innerHTML = `
    <div class="ai-chat-report-section-title">
      💬 Customer Communication
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Communication Summary</strong>
      ${renderChatReportParagraph(
        communication.summary
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Key Communications</strong>
      ${renderChatReportList(
        communication.keyCommunications
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Customer Impact</strong>
      ${renderChatReportParagraph(
        communication.customerImpact
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Outstanding Requests</strong>
      ${renderChatReportList(
        communication.outstandingRequests
      )}
    </div>
  `;

  bubble.appendChild(communicationSection);


  // =======================================
  // ATTACHMENTS
  // =======================================

  const attachmentSection =
    document.createElement("div");

  attachmentSection.className =
    "ai-chat-report-section";

  attachmentSection.innerHTML = `
    <div class="ai-chat-report-section-title">
      📎 Attachment Intelligence
    </div>

    ${
      attachments.length
        ? attachments
            .map(
              (item) => `
                <div class="ai-chat-report-attachment">

                  <div class="ai-chat-report-attachment-name">
                    ${escapeAIChatHtml(
                      chatReportString(
                        item?.fileName,
                        "Unknown Attachment"
                      )
                    )}
                  </div>

                  <div class="ai-chat-report-attachment-type">
                    ${escapeAIChatHtml(
                      chatReportString(
                        item?.type,
                        "Unknown type"
                      )
                    )}
                  </div>

                  <div class="ai-chat-report-attachment-summary">
                    ${escapeAIChatHtml(
                      chatReportString(
                        item?.summary,
                        "No summary available."
                      )
                    )}
                  </div>

                  <div class="ai-chat-report-subsection">
                    <strong>Important Findings</strong>
                    ${renderChatReportList(
                      item?.importantFindings
                    )}
                  </div>

                  <div class="ai-chat-report-subsection">
                    <strong>Incident Relevance</strong>
                    ${renderChatReportParagraph(
                      item?.incidentRelevance
                    )}
                  </div>

                </div>
              `
            )
            .join("")
        : `
            <div class="ai-chat-report-empty">
              No attachment intelligence is available.
            </div>
          `
    }
  `;

  bubble.appendChild(attachmentSection);


  // =======================================
  // ROOT CAUSE
  // =======================================

  const rootCauseSection =
    document.createElement("div");

  rootCauseSection.className =
    "ai-chat-report-section";

  rootCauseSection.innerHTML = `
    <div class="ai-chat-report-section-title">
      🧩 Root Cause Assessment
    </div>

    <div class="ai-chat-report-rootcause confirmed">
      <strong>✓ Confirmed Findings</strong>
      ${renderChatReportList(
        rootCause.confirmed
      )}
    </div>

    <div class="ai-chat-report-rootcause likely">
      <strong>◐ Likely Causes</strong>
      ${renderChatReportList(
        rootCause.likely
      )}
    </div>

    <div class="ai-chat-report-rootcause contributing">
      <strong>+ Contributing Factors</strong>
      ${renderChatReportList(
        rootCause.contributingFactors
      )}
    </div>

    <div class="ai-chat-report-rootcause unknown">
      <strong>? Unknowns</strong>
      ${renderChatReportList(
        rootCause.unknowns
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Overall Assessment</strong>
      ${renderChatReportParagraph(
        rootCause.overallAssessment
      )}
    </div>
  `;

  bubble.appendChild(rootCauseSection);


  // =======================================
  // RESOLUTION
  // =======================================

  const resolutionSection =
    document.createElement("div");

  resolutionSection.className =
    "ai-chat-report-section";

  resolutionSection.innerHTML = `
    <div class="ai-chat-report-section-title">
      🛠 Resolution Analysis
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Resolution Summary</strong>
      ${renderChatReportParagraph(
        resolution.summary
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Actions Actually Performed</strong>
      ${renderChatReportList(
        resolution.actionsPerformed
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Verification</strong>
      ${renderChatReportParagraph(
        resolution.verification
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Customer Confirmation</strong>
      ${renderChatReportParagraph(
        resolution.customerConfirmation
      )}
    </div>

    <div class="ai-chat-report-subsection">
      <strong>Remaining Risk</strong>
      ${renderChatReportParagraph(
        resolution.remainingRisk
      )}
    </div>
  `;

  bubble.appendChild(resolutionSection);


  // =======================================
  // OUTSTANDING ACTIONS
  // =======================================

  const actionsSection =
    document.createElement("div");

  actionsSection.className =
    "ai-chat-report-section";

  actionsSection.innerHTML = `
    <div class="ai-chat-report-section-title">
      ⚠️ Outstanding Actions
    </div>

    ${
      outstandingActions.length
        ? outstandingActions
            .map(
              (item) => `
                <div class="ai-chat-report-action">

                  <div>
                    <strong>
                      ${escapeAIChatHtml(
                        chatReportString(
                          item?.action,
                          "Action not specified"
                        )
                      )}
                    </strong>

                    <div class="ai-chat-report-action-reason">
                      ${escapeAIChatHtml(
                        chatReportString(
                          item?.reason,
                          "Reason not specified"
                        )
                      )}
                    </div>
                  </div>

                  <span>
                    ${escapeAIChatHtml(
                      chatReportString(
                        item?.priority,
                        "Normal"
                      )
                    )}
                  </span>

                </div>
              `
            )
            .join("")
        : `
            <div class="ai-chat-report-no-risk">
              ✓ No outstanding actions were identified.
            </div>
          `
    }
  `;

  bubble.appendChild(actionsSection);


  // =======================================
  // EVIDENCE MATRIX
  // =======================================

  const evidenceSection =
    document.createElement("div");

  evidenceSection.className =
    "ai-chat-report-section";

  evidenceSection.innerHTML = `
    <div class="ai-chat-report-section-title">
      🔬 Evidence Matrix
    </div>

    ${
      evidenceMatrix.length
        ? evidenceMatrix
            .map(
              (item) => `
                <div class="ai-chat-report-evidence">

                  <div class="ai-chat-report-evidence-title">
                    ${escapeAIChatHtml(
                      chatReportString(
                        item?.finding,
                        "Finding not specified"
                      )
                    )}
                  </div>

                  <div class="ai-chat-report-evidence-confidence">
                    ${escapeAIChatHtml(
                      chatReportString(
                        item?.confidence,
                        "NOT_ESTABLISHED"
                      ).replace(/_/g, " ")
                    )}
                  </div>

                  <div class="ai-chat-report-evidence-text">
                    ${escapeAIChatHtml(
                      chatReportString(
                        item?.evidence,
                        "Supporting evidence not specified."
                      )
                    )}
                  </div>

                  <div class="ai-chat-report-source-list">
                    ${
                      chatReportArray(
                        item?.evidenceSources
                      )
                        .map(
                          (source) => `
                            <span>
                              ${escapeAIChatHtml(source)}
                            </span>
                          `
                        )
                        .join("")
                    }
                  </div>

                </div>
              `
            )
            .join("")
        : `
            <div class="ai-chat-report-empty">
              No evidence matrix entries were returned.
            </div>
          `
    }
  `;

  bubble.appendChild(evidenceSection);


  // =======================================
  // REPORT ACTIONS
  // =======================================

  const actions =
    document.createElement("div");

  actions.className =
    "ai-chat-report-export";

  actions.innerHTML = `
    <div class="ai-chat-report-export-title">
      📄 Report Formats
    </div>

    <div class="ai-chat-report-export-subtitle">
      Generate the report directly from this conversation.
    </div>

    <div class="ai-chat-report-export-buttons">

      <button
        type="button"
        class="ai-chat-report-export-btn pdf"
        data-report-export="pdf"
      >
        📄 PDF
      </button>

      <button
        type="button"
        class="ai-chat-report-export-btn docx"
        data-report-export="docx"
      >
        📝 Word
      </button>

      <button
        type="button"
        class="ai-chat-report-export-btn excel"
        data-report-export="excel"
      >
        📊 Excel
      </button>

    </div>
  `;


  actions
    .querySelector(
      '[data-report-export="pdf"]'
    )
    ?.addEventListener(
      "click",
      async () => {

        if (!currentIncidentReport) {
          showToast(
            "No incident report is available."
          );
          return;
        }

        try {

          addAIChatMessage(
            "Preparing the PDF incident report...",
            "ai"
          );

          await exportCurrentReportPDF();

          addAIChatMessage(
            "✅ PDF incident investigation report is ready.",
            "ai"
          );

        } catch (error) {

          console.error(
            "CHAT PDF EXPORT ERROR:",
            error
          );

          addAIChatMessage(
            `Unable to generate the PDF report.\n${
              error?.message || "Unknown error."
            }`,
            "ai"
          );
        }

      }
    );


  actions
    .querySelector(
      '[data-report-export="docx"]'
    )
    ?.addEventListener(
      "click",
      async () => {

        if (!currentIncidentReport) {
          showToast(
            "No incident report is available."
          );
          return;
        }

        try {

          addAIChatMessage(
            "Preparing the Word incident report...",
            "ai"
          );

          await exportCurrentReportDOCX();

          addAIChatMessage(
            "✅ Word incident investigation report is ready.",
            "ai"
          );

        } catch (error) {

          console.error(
            "CHAT DOCX EXPORT ERROR:",
            error
          );

          addAIChatMessage(
            `Unable to generate the Word report.\n${
              error?.message || "Unknown error."
            }`,
            "ai"
          );
        }

      }
    );


  actions
    .querySelector(
      '[data-report-export="excel"]'
    )
    ?.addEventListener(
      "click",
      async () => {

        if (!currentIncidentReport) {
          showToast(
            "No incident report is available."
          );
          return;
        }

        try {

          addAIChatMessage(
            "Preparing the Excel incident report...",
            "ai"
          );

          await exportCurrentReportExcel();

          addAIChatMessage(
            "✅ Excel incident investigation report is ready.",
            "ai"
          );

        } catch (error) {

          console.error(
            "CHAT EXCEL EXPORT ERROR:",
            error
          );

          addAIChatMessage(
            `Unable to generate the Excel report.\n${
              error?.message || "Unknown error."
            }`,
            "ai"
          );
        }

      }
    );


  bubble.appendChild(actions);


  // =======================================
  // APPEND MESSAGE
  // =======================================

  const time =
    document.createElement("div");

  time.className =
    "ai-chat-message-time";

  time.textContent =
    "AI Assistant";

  content.appendChild(bubble);
  content.appendChild(time);

  message.appendChild(avatar);
  message.appendChild(content);

  aiChatMessages.appendChild(message);

  aiChatMessages.scrollTop =
    aiChatMessages.scrollHeight;
}


// =========================================
// BUILD CHAT INCIDENT CONTEXT
// =========================================
// =========================================
// CHAT FILE ATTACHMENT
// =========================================

// AI CHAT FILE ATTACHMENT
// =========================================

function addAIChatFileAttachment({
  blob,
  fileName,
  fileType,
  icon = "📄",
}) {

  if (!aiChatMessages || !blob) {
    return;
  }

  const url =
    URL.createObjectURL(blob);

  const message =
    document.createElement("div");

  message.className =
    "ai-chat-message ai";

  const avatar =
    document.createElement("div");

  avatar.className =
    "ai-chat-message-avatar";

  avatar.textContent =
    "🤖";

  const content =
    document.createElement("div");

  content.className =
    "ai-chat-message-content";

  const bubble =
    document.createElement("div");

  bubble.className =
    "ai-chat-message-bubble ai-chat-file-bubble";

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

  const time =
    document.createElement("div");

  time.className =
    "ai-chat-message-time";

  time.textContent =
    "AI Assistant";

  content.appendChild(bubble);
  content.appendChild(time);

  message.appendChild(avatar);
  message.appendChild(content);

  aiChatMessages.appendChild(message);

  aiChatMessages.scrollTop =
    aiChatMessages.scrollHeight;
}
async function sendAIChatMessage() {

  if (aiChatBusy) return;

  const input =
    document.getElementById(
      "aiChatInput"
    );

  if (!input) return;

  const question =
    input.value.trim();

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

  const normalizedQuestion =
    question
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();


  // =======================================
  // DETECT REPORT REQUEST
  // =======================================

  const isReportRequest =
    normalizedQuestion.includes(
      "complete report"
    ) ||
    normalizedQuestion.includes(
      "generate report"
    ) ||
    normalizedQuestion.includes(
      "incident report"
    ) ||
    normalizedQuestion.includes(
      "investigation report"
    ) ||
    normalizedQuestion.includes(
      "full report"
    ) ||
    normalizedQuestion.includes(
      "complete incident"
    );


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


  const wantsExport =
    wantsPDF ||
    wantsWord ||
    wantsExcel;


  // =======================================
  // ADD USER MESSAGE
  // =======================================

  addAIChatMessage(
    question,
    "user"
  );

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

    if (
      isReportRequest &&
      !wantsExport
    ) {

      showAIChatTyping();

      try {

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

        hideAIChatTyping();

        addAIChatReportMessage(
          currentIncidentReport
        );

      } catch (error) {

        hideAIChatTyping();

        console.error(
          "CHAT REPORT GENERATION ERROR:",
          error
        );

        addAIChatMessage(
          `I was unable to generate the incident report.\n${
            error?.message ||
            "Unknown error."
          }`,
          "ai"
        );
      }

      return;
    }


    // =====================================
    // FORMAT REQUEST
    // =====================================

    if (wantsExport) {

      showAIChatTyping();

      try {

        // Generate report first if necessary.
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

        hideAIChatTyping();


        // ---------------------------------
        // PDF
        // ---------------------------------

        if (wantsPDF) {

          addAIChatReportMessage(
            currentIncidentReport
          );

          addAIChatMessage(
            "📄 The complete incident report is displayed above. Use the PDF button inside the report card to generate the PDF.",
            "ai"
          );

          return;
        }


        // ---------------------------------
        // WORD
        // ---------------------------------

        if (wantsWord) {

          addAIChatReportMessage(
            currentIncidentReport
          );

          addAIChatMessage(
            "📝 The complete incident report is displayed above. Use the Word button inside the report card to generate the Word document.",
            "ai"
          );

          return;
        }


        // ---------------------------------
        // EXCEL
        // ---------------------------------

        if (wantsExcel) {

          addAIChatReportMessage(
            currentIncidentReport
          );

          addAIChatMessage(
            "📊 The complete incident report is displayed above. Use the Excel button inside the report card to generate the Excel workbook.",
            "ai"
          );

          return;
        }

      } catch (error) {

        hideAIChatTyping();

        console.error(
          "CHAT REPORT ERROR:",
          error
        );

        addAIChatMessage(
          `I was unable to prepare the requested report.\n${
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

    const incidentContext =
      buildAIChatIncidentContext();

    const answer =
      await askIncidentChatAI({
        question,
        incidentContext,
        conversationHistory:
          aiChatConversation,
      });

    hideAIChatTyping();

    const cleanAnswer =
      answer?.trim() ||
      "I could not generate an answer from the available incident data.";

    addAIChatMessage(
      cleanAnswer,
      "ai"
    );

    aiChatConversation.push({
      role: "assistant",
      content: cleanAnswer,
    });

  } catch (error) {

    hideAIChatTyping();

    console.error(
      "AI CHAT ERROR:",
      error
    );

    addAIChatMessage(
      `I was unable to process that request.\n${
        error?.message ||
        "Unknown error."
      }`,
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

document
  .getElementById("sendAIChat")
  ?.addEventListener(
    "click",
    sendAIChatMessage
  );


document
  .getElementById("aiChatInput")
  ?.addEventListener(
    "keydown",
    (event) => {

      if (
        event.key === "Enter" &&
        !event.shiftKey
      ) {

        event.preventDefault();

        sendAIChatMessage();

      }

    }
  );
// =========================================
// CHAT SEND EVENTS
// =========================================

document
  .getElementById("sendAIChat")
  ?.addEventListener(
    "click",
    sendAIChatMessage
  );


document
  .getElementById("aiChatInput")
  ?.addEventListener(
    "keydown",
    (event) => {

      if (
        event.key === "Enter" &&
        !event.shiftKey
      ) {

        event.preventDefault();

        sendAIChatMessage();

      }

    }
  );
  // =========================================
// AI INCIDENT REPORT CENTER
// =========================================

async function generateIncidentReport() {

  if (reportGenerating) return;

  if (!currentIncident) {
    showToast(
      "Please analyze the current incident first."
    );
    return;
  }

  reportGenerating = true;

  const loading =
    document.getElementById("reportLoading");

  const result =
    document.getElementById("reportResult");

  const loadingStatus =
    document.getElementById(
      "reportLoadingStatus"
    );

  try {

    // -----------------------------------------
    // SHOW LOADING
    // -----------------------------------------

    loading?.classList.remove("hidden");
    result?.classList.add("hidden");

    if (loadingStatus) {
      loadingStatus.textContent =
        "Collecting incident evidence...";
    }

    // -----------------------------------------
    // BUILD COMPLETE INCIDENT CONTEXT
    // -----------------------------------------

    const incidentContext =
      buildAIChatIncidentContext();

    console.log(
      "========================================="
    );

    console.log(
      "GENERATING COMPLETE INCIDENT REPORT"
    );

    console.log(
      "REPORT CONTEXT:",
      incidentContext
    );

    console.log(
      "========================================="
    );

    // -----------------------------------------
    // UPDATE STATUS
    // -----------------------------------------

    if (loadingStatus) {
      loadingStatus.textContent =
        "AI is correlating incident evidence...";
    }

    // -----------------------------------------
    // GENERATE REPORT
    // -----------------------------------------

    const report =
      await generateIncidentReportAI(
        incidentContext
      );

    currentIncidentReport = report;

    console.log(
      "AI INCIDENT REPORT:",
      report
    );

    // -----------------------------------------
    // RENDER REPORT
    // -----------------------------------------

    if (loadingStatus) {
      loadingStatus.textContent =
        "Building professional incident report...";
    }

    renderIncidentReport(report);
    // =========================================
// INCIDENT REPORT EXPORTS
// =========================================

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

    exportIncidentReportPDF(
      currentIncidentReport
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

  }

}


// =========================================
// WORD EXPORT
// =========================================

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

    await generateIncidentReportDOCX(
      currentIncidentReport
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

  }

}


// =========================================
// EXCEL EXPORT
// =========================================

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

    await downloadExcelReport(
      currentIncidentReport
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

  }

}

    // -----------------------------------------
    // SHOW RESULT
    // -----------------------------------------

    loading?.classList.add("hidden");
    result?.classList.remove("hidden");

    showToast(
      "AI incident report generated successfully."
    );

  } catch (error) {

    console.error(
      "INCIDENT REPORT GENERATION ERROR:",
      error
    );

    loading?.classList.add("hidden");

    showToast(
      error?.message ||
      "Unable to generate incident report."
    );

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
  .getElementById(
    "btnGenerateIncidentReport"
  )
  ?.addEventListener(
    "click",
    generateIncidentReport
  );
  // =========================================
// REPORT EXPORT BUTTONS
// =========================================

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

    const viewer =
        document.getElementById("documentComparisonViewer");

    const status =
        document.getElementById("comparisonStatus");

    const summary =
        document.getElementById("comparisonSummaryContent");

    if (!viewer) {
        console.warn(
            "documentComparisonViewer not found."
        );
        return;
    }

    if (!Array.isArray(documents) || documents.length < 2) {

        if (status) {

            status.textContent =
                "Select two or more documents to compare.";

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

            summary.innerHTML =
                "Compare two or more documents to generate a detailed AI summary.";

        }

        return;
    }


    if (status) {

        status.textContent =
            `${documents.length} documents compared`;

    }


    // =====================================================
    // BUILD DOCUMENT DATA
    // =====================================================

    const profiles = documents.map((doc, index) => {

        const name =
            doc.fileName ||
            doc.metadata?.fileName ||
            doc.name ||
            `Document ${index + 1}`;

        const type =
            doc.type ||
            doc.metadata?.type ||
            "document";

        const ai =
            doc.aiAnalysis || {};

        const content =
            doc.content ||
            "";

        return {

            index,

            name,

            type,

            ai,

            content,

            facts:
                extractComparisonFacts(doc)

        };

    });


    console.log(
        "COMPARISON PROFILES:",
        profiles
    );


    // =====================================================
    // CREATE COMPARISON FIELDS
    // =====================================================

    const fields =
        buildComparisonFields(profiles);


    // =====================================================
    // RENDER
    // =====================================================

    renderDocumentComparison(
        profiles,
        fields,
        viewer
    );


    // =====================================================
    // SUMMARY
    // =====================================================

    renderDetailedComparisonSummary(
        profiles,
        fields,
        comparison,
        summary
    );

}
// =========================================
// EXTRACT COMPARISON FACTS
// =========================================

function extractComparisonFacts(document) {

    const ai =
        document.aiAnalysis || {};

    const facts = [];

    const add = (label, value) => {

        if (
            value === undefined ||
            value === null ||
            value === ""
        ) {
            return;
        }

        if (Array.isArray(value)) {

            value.forEach(item => {

                if (
                    item !== undefined &&
                    item !== null &&
                    String(item).trim()
                ) {

                    facts.push({
                        label,
                        value: String(item).trim()
                    });

                }

            });

            return;
        }

        facts.push({

            label,

            value:
                String(value).trim()

        });

    };


    // =====================================================
    // AI DOCUMENT INFORMATION
    // =====================================================

    add(
        "Summary",
        ai.summary
    );

    add(
        "Purpose",
        ai.purpose
    );

    add(
        "People",
        ai.people
    );

    add(
        "Service Desk Information",
        ai.serviceDeskInformation
    );

    add(
        "Technical Information",
        ai.technicalInformation
    );

    add(
        "Errors",
        ai.errors
    );

    add(
        "Emails",
        ai.emails
    );

    add(
        "Servers",
        ai.servers
    );

    add(
        "Applications",
        ai.applications
    );

    add(
        "Ticket Numbers",
        ai.ticketNumbers
    );

    add(
        "URLs",
        ai.urls
    );

    add(
        "Important Findings",
        ai.importantFindings
    );

    add(
        "Image Description",
        ai.imageDescription
    );

    add(
        "Relevant Evidence",
        ai.relevantEvidence
    );

    add(
        "Incident Relevance",
        ai.incidentRelevance
    );


    // =====================================================
    // NORMALIZED SERVICE DESK DATA
    // =====================================================

    const normalized =
        document.data || {};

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

        ["Knowledge Article", "kb"]

    ];


    normalizedFields.forEach(
        ([label, key]) => {

            add(
                label,
                normalized[key]
            );

        }
    );


    // =====================================================
    // RAW CONTENT FALLBACK
    // =====================================================

    if (!facts.length && document.content) {

        add(
            "Document Content",
            document.content
        );

    }


    return facts;

}
// =========================================
// BUILD COMPARISON FIELDS
// =========================================

function buildComparisonFields(profiles) {

    const map = new Map();


    profiles.forEach(profile => {

        profile.facts.forEach(fact => {

            const key =
                fact.label.toLowerCase();

            if (!map.has(key)) {

                map.set(
                    key,
                    {
                        label: fact.label,
                        values: profiles.map(() => [])
                    }
                );

            }

            const field =
                map.get(key);

            field.values[
                profile.index
            ].push(fact.value);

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

function renderDocumentComparison(
    profiles,
    fields,
    container
) {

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

    const documentContents =
        profiles.map(profile => {

            const seen = new Set();

            const values = [];

            profile.facts.forEach(fact => {

                const value =
                    String(
                        fact.value || ""
                    ).trim();

                if (!value) {
                    return;
                }

                const normalized =
                    normalizeComparisonText(
                        value
                    );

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

    const allValues =
        documentContents.flat();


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

    profiles.forEach(
        (profile, documentIndex) => {

            const values =
                documentContents[
                    documentIndex
                ];


            html += `

                <div class="comparisonDocumentColumn">

                    <div class="comparisonDocumentHeader">

                        <div class="comparisonDocumentName">

                            ${escapeComparisonHTML(
                                profile.name
                            )}

                        </div>

                        <div class="comparisonDocumentType">

                            ${escapeComparisonHTML(
                                profile.type
                            )}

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

                values.forEach(value => {

                    const classification =
                        classifyDocumentText(
                            value,
                            allValues
                        );


                    const highlighted =
                        highlightDocumentText(
                            value,
                            allValues,
                            documentIndex
                        );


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

        }
    );


    html += `

        </div>

    `;


    container.innerHTML = html;

}
// =========================================
// DOCUMENT TEXT CLASSIFICATION
// =========================================

function classifyDocumentText(
    value,
    allValues
) {

    const normalized =
        normalizeComparisonText(
            value
        );


    if (!normalized) {
        return "";
    }


    const exactMatches =
        allValues.filter(
            other =>
                normalizeComparisonText(
                    other
                ) === normalized
        );


    if (exactMatches.length > 1) {

        return "comparisonTextMatch";

    }


    const related =
        allValues.some(
            other => {

                const otherNormalized =
                    normalizeComparisonText(
                        other
                    );

                if (
                    otherNormalized ===
                    normalized
                ) {
                    return false;
                }

                return isRelatedComparisonText(
                    value,
                    other
                );

            }
        );


    if (related) {

        return "comparisonTextRelated";

    }


    return "comparisonTextDifferent";

}


// =========================================
// CLASSIFY VALUE
// =========================================

function classifyComparisonValue(
    value,
    allValues
) {

    const normalized =
        normalizeComparisonText(value);


    const others =
        allValues
            .filter(
                x =>
                    normalizeComparisonText(x) !== normalized
            );


    const exact =
        allValues.some(
            x =>
                normalizeComparisonText(x) === normalized
        );


    if (exact) {

        return {
            className:
                "comparisonMatch"
        };

    }


    const related =
        others.some(
            x =>
                isRelatedComparisonText(
                    value,
                    x
                )
        );


    if (related) {

        return {
            className:
                "comparisonRelated"
        };

    }


    return {

        className:
            "comparisonDifference"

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


function isRelatedComparisonText(
    left,
    right
) {

    const a =
        new Set(
            normalizeComparisonText(left)
                .split(" ")
                .filter(Boolean)
        );

    const b =
        new Set(
            normalizeComparisonText(right)
                .split(" ")
                .filter(Boolean)
        );


    if (!a.size || !b.size) {

        return false;

    }


    let common = 0;

    a.forEach(word => {

        if (b.has(word)) {

            common++;

        }

    });


    const ratio =
        common /
        Math.max(
            1,
            Math.min(
                a.size,
                b.size
            )
        );


    return ratio >= 0.5;

}
// =========================================
// HIGHLIGHT COMPARISON TEXT
// =========================================

// =========================================
// WORD-LEVEL COMPARISON HIGHLIGHTING
// =========================================

function highlightComparisonText(
    value,
    allValues
) {

    const text =
        String(value || "");


    if (!text.trim()) {
        return "";
    }


    const words =
        text.split(/(\s+)/);


    return words.map(word => {

        if (!word.trim()) {

            return word;

        }


        const normalizedWord =
            normalizeComparisonText(
                word
            );


        if (!normalizedWord) {

            return escapeComparisonHTML(
                word
            );

        }


        let foundExact = false;
        let foundRelated = false;


        allValues.forEach(
            other => {

                const otherWords =
                    normalizeComparisonText(
                        other
                    )
                    .split(" ")
                    .filter(Boolean);


                if (
                    otherWords.includes(
                        normalizedWord
                    )
                ) {

                    foundExact = true;

                }

            }
        );


        if (foundExact) {

            return `

                <span class="comparisonWordMatch">

                    ${escapeComparisonHTML(
                        word
                    )}

                </span>

            `;

        }


        // Check whether this word is related
        // to content elsewhere.

        allValues.forEach(
            other => {

                if (
                    isRelatedComparisonText(
                        word,
                        other
                    )
                ) {

                    foundRelated = true;

                }

            }
        );


        if (foundRelated) {

            return `

                <span class="comparisonWordRelated">

                    ${escapeComparisonHTML(
                        word
                    )}

                </span>

            `;

        }


        return `

            <span class="comparisonWordDifferent">

                ${escapeComparisonHTML(
                    word
                )}

            </span>

        `;

    }).join("");

}
// =========================================
// DOCUMENT TEXT HELPER
// =========================================

function highlightDocumentText(
    value,
    allValues,
    documentIndex
) {

    return highlightComparisonText(
        value,
        allValues
    );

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

function renderDetailedComparisonSummary(
    profiles,
    fields,
    comparison,
    container
) {

    if (!container) {

        return;

    }


    const common = [];

    const different = [];

    const unique = [];


    fields.forEach(field => {

        const populated =
            field.values
                .map(
                    (values, index) => ({
                        index,
                        values
                    })
                )
                .filter(
                    x =>
                        x.values.length
                );


        if (!populated.length) {

            return;

        }


        const uniqueValues =
            [
                ...new Set(
                    populated.flatMap(
                        x =>
                            x.values.map(
                                normalizeComparisonText
                            )
                    )
                )
            ];


        if (
            uniqueValues.length === 1 &&
            populated.length >= 2
        ) {

            common.push({

                label: field.label,

                value:
                    populated[0].values[0]

            });

        } else {

            different.push({

                label: field.label,

                values:
                    populated.map(
                        x => ({
                            document:
                                profiles[
                                    x.index
                                ].name,

                            values:
                                x.values
                        })
                    )

            });

        }


        populated.forEach(item => {

            if (
                populated.length <
                profiles.length
            ) {

                unique.push({

                    document:
                        profiles[
                            item.index
                        ].name,

                    label:
                        field.label,

                    values:
                        item.values

                });

            }

        });

    });


    const comparisonCount =
        comparison
            ? (
                (comparison.similarities?.length || 0) +
                (comparison.differences?.length || 0)
            )
            : 0;


    container.innerHTML = `

        <div class="comparisonSummarySection">

            <div class="comparisonSummarySectionTitle">
                🔎 Overview
            </div>

            <div class="comparisonSummaryText">

                ${profiles.length}
                documents were analyzed and compared.

                ${comparisonCount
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
                    ? common.map(item => `

                        <div>
                            <span class="comparisonMatch">
                                ${escapeComparisonHTML(
                                    item.value
                                )}
                            </span>

                            —
                            ${escapeComparisonHTML(
                                item.label
                            )}
                        </div>

                    `).join("")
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
                    ? different.map(item => `

                        <div style="margin-bottom:10px">

                            <b>
                                ${escapeComparisonHTML(
                                    item.label
                                )}
                            </b>

                            ${item.values.map(
                                entry => `

                                    <div>

                                        <span class="comparisonDifference">

                                            ${escapeComparisonHTML(
                                                entry.values.join(", ")
                                            )}

                                        </span>

                                        —
                                        ${escapeComparisonHTML(
                                            entry.document
                                        )}

                                    </div>

                                `
                            ).join("")}

                        </div>

                    `).join("")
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
                    ? unique.map(item => `

                        <div>

                            <b>
                                ${escapeComparisonHTML(
                                    item.document
                                )}
                            </b>

                            —
                            ${escapeComparisonHTML(
                                item.label
                            )}

                            :

                            <span class="comparisonRelated">

                                ${escapeComparisonHTML(
                                    item.values.join(", ")
                                )}

                            </span>

                        </div>

                    `).join("")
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
                item.left.fileName ||
                item.left.metadata?.fileName ||
                item.left.name ||
                "File 1";

            const rightName =
                item.right.fileName ||
                item.right.metadata?.fileName ||
                item.right.name ||
                "File 2";

            title =
                `${leftName} ↔ ${rightName}`;

            score =
                typeof item.score === "number"
                    ? item.score
                    : "";

            reason =
                item.reason ||
                "No detailed comparison explanation available.";

        }

        // =========================================
        // FIELD / EVIDENCE RESULT
        // =========================================

        else if (item.title) {

            title = item.title;

            reason =
                item.reason ||
                buildLocalComparisonReason(
                    item,
                    id
                );

        }

        // =========================================
        // FALLBACK
        // =========================================

        else {

            title =
                item.name ||
                "Unknown";

            reason =
                item.reason ||
                item.value ||
                item.status ||
                "No details available.";

        }

        // =========================================
        // LABEL
        // =========================================

        let matchLabel = "";

        if (typeof item.score === "number") {

            if (item.score >= 80) {
                matchLabel = "★★★★ High Match";
            }
            else if (item.score >= 50) {
                matchLabel = "★★★ Medium Match";
            }
            else {
                matchLabel = "★★ Low Match";
            }

        }
        else if (id === "comparisonSimilarities") {

            matchLabel = "★★★★ Match";

        }
        else if (id === "comparisonDifferences") {

            matchLabel = "⚠ Difference";

        }
        else if (id === "comparisonConflicts") {

            matchLabel = "❌ Conflict";

        }
        else if (id === "comparisonMissing") {

            matchLabel = "⚠ Missing";

        }
        else {

            matchLabel = "Evidence";

        }

        // =========================================
        // CARD
        // =========================================

        const detailsId =
            `${id}-details-${index}`;

        const card =
            document.createElement("div");

        card.className =
            "comparisonCard";

        card.innerHTML = `

            <div class="compareHeader">

                <div class="compareHeaderInfo">

                    <div class="compareTitle">

                        ${title}

                    </div>

                    <div class="compareScore">

                        ${
                            score !== ""
                                ? `${score}% `
                                : ""
                        }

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

    panel
        .querySelectorAll(".viewAIButton")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    const details =
                        document.getElementById(
                            button.dataset.detailsId
                        );

                    if (!details) {

                        console.warn(
                            "Details element not found:",
                            button.dataset.detailsId
                        );

                        return;

                    }

                    details.classList.toggle(
                        "hidden"
                    );

                    button.textContent =
                        details.classList.contains(
                            "hidden"
                        )
                            ? "View"
                            : "Hide";

                }
            );

        });

}


// =========================================
// LOCAL DETAIL BUILDER
// =========================================

function buildLocalComparisonReason(
    item,
    panelId
) {

    const files =
        Array.isArray(item.files)
            ? item.files
            : [];

    const label =
        String(item.title || "")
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
            .map(file => {

                const fileName =
                    file.file ||
                    file.name ||
                    "Unknown file";

                const value =
                    file.value ||
                    "(No value detected)";

                return `

                    <div class="comparisonFileRow">

                        <div class="comparisonFileName">

                            📄 ${escapeComparisonHTML(
                                fileName
                            )}

                        </div>

                        <div class="comparisonFileValue">

                            ${escapeComparisonHTML(
                                value
                            )}

                        </div>

                    </div>

                `;

            })
            .join("");

    }
    else {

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

    if (
        panelId ===
        "comparisonSimilarities"
    ) {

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

    }

    else if (
        panelId ===
        "comparisonDifferences"
    ) {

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

    }

    else if (
        panelId ===
        "comparisonMissing"
    ) {

        explanation = `

            <div class="comparisonConclusion missing">

                <b>📌 Missing / Unique Information</b>

                <br><br>

                This information was detected in one
                document but was not detected in the
                other compared documents.

            </div>

        `;

    }

    else if (
        panelId ===
        "comparisonConflicts"
    ) {

        explanation = `

            <div class="comparisonConclusion conflict">

                <b>❌ Conflict Detected</b>

                <br><br>

                The documents contain conflicting
                information.

            </div>

        `;

    }

    else {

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
    emails
});

    // -------------------------
    // KB
    // -------------------------
console.log("KB:", knowledge);
console.log("Emails:", emails);
console.log("Attachments:", attachments);
    setStatus(
        "kbStatus",
        knowledge.length
    ? knowledge.map(k => k.number).join(", ")
    : "None",
        knowledge.length > 0
    );

    // -------------------------
    // Tags
    // -------------------------

    setStatus(
        "tagStatus",
        tags.length
            ? tags.map(t => t.name).join(", ")
            : "None",
        tags.length > 0
    );

    // -------------------------
    // Reset
    // -------------------------

    setStatus(
    "emailStatus",
    emails.length ? `${emails.length} Email(s)` : "None",
    emails.length > 0
);
    setStatus("pdfStatus", "None", false);
    setStatus("wordStatus", "None", false);
    setStatus("excelStatus", "None", false);
    setStatus("imageStatus", "None", false);
    setStatus("logStatus", "None", false);

    attachments.forEach(file => {

        const type = (
            file.parsed?.type ||
            file.type ||
            ""
        ).toLowerCase();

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
        if (
            type === "pdf" ||
            filename.endsWith(".pdf")
        ) {
            setStatus("pdfStatus", file.name, true);
        }

        // Word
        if (
            type === "word" ||
            filename.endsWith(".docx") ||
            filename.endsWith(".doc")
        ) {
            setStatus("wordStatus", file.name, true);
        }

        // Excel
        if (
            type === "excel" ||
            filename.endsWith(".xlsx") ||
            filename.endsWith(".xls")
        ) {
            setStatus("excelStatus", file.name, true);
        }

        // Images
        if (
            type === "image" ||
            filename.endsWith(".png") ||
            filename.endsWith(".jpg") ||
            filename.endsWith(".jpeg")
        ) {
            const images = attachments.filter(file => {

    const name = (file.name || "").toLowerCase();

    return (
        name.endsWith(".png") ||
        name.endsWith(".jpg") ||
        name.endsWith(".jpeg")
    );

});

setStatus(
    "imageStatus",
    images.length
        ? images.map(x => x.name).join(", ")
        : "None",
    images.length > 0
);

return;
        }

        // Logs
        if (
            type === "text" ||
            filename.endsWith(".log") ||
            filename.endsWith(".txt")
        ) {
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
  document
    .querySelectorAll(".tab")
    .forEach((btn) => btn.classList.remove("active"));

  document
    .getElementById(buttonId)
    ?.classList.add("active");
}
function showComparisonTab(tab){

    document
        .querySelectorAll(".comparisonPanel")
        .forEach(p=>p.classList.add("hidden"));

    document
        .getElementById(tab)
        ?.classList.remove("hidden");

}
function loadComparisonDemo(){

document.getElementById("comparisonSimilarities").innerHTML=`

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

document.getElementById("comparisonDifferences").innerHTML=`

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

document.getElementById("comparisonConflicts").innerHTML=`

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

document.getElementById("comparisonMissing").innerHTML=`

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

document.getElementById("comparisonEvidence").innerHTML=`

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

function initializeComparisonTabs(){

    document
        .querySelectorAll(".dashboard-tab")
        .forEach(button=>{

            button.addEventListener("click",()=>{

                document
                    .querySelectorAll(".dashboard-tab")
                    .forEach(tab=>tab.classList.remove("active"));

                button.classList.add("active");

                document
                    .querySelectorAll(".comparisonPanel")
                    .forEach(panel=>panel.classList.add("hidden"));

                document
                    .getElementById(button.dataset.target)
                    ?.classList.remove("hidden");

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

const incidentAttachments =
  response?.context?.attachments || [];

console.log(
  "SERVICE NOW ATTACHMENTS:",
  incidentAttachments
);

currentAttachments =
  await prepareAttachmentsForAI(
    incidentAttachments
  );

console.log(
  "AI READY ATTACHMENTS:",
  currentAttachments
);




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
    context: currentContext || {}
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

            ${subtitle ? `

            <div class="itemSubTitle">

                ${subtitle}

            </div>

            ` : ""}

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

    const matches = currentIncident.fields.filter(field => {

        const candidates = [
            field.name,
            field.id,
            field.originalName
        ]
        .filter(Boolean)
        .map(normalize);

        return aliases.some(alias =>
            candidates.includes(normalize(alias))
        );

    });

    if (!matches.length) {
        return null;
    }

    // Prefer the real incident description field
    const preferred = matches.find(field =>
        field.id === "incident.description"
    );

    if (preferred && preferred.value && preferred.value !== "on") {
        return preferred;
    }

    // Ignore checkbox values like "on"
    const valid = matches.find(field =>
        field.value &&
        field.value.trim() &&
        field.value.trim().toLowerCase() !== "on"
    );

    if (valid) {
        return valid;
    }

    return matches[0];

}

// =========================================
// RENDER INCIDENT
// =========================================

function renderIncident() {
  document.querySelectorAll(".accordionHeader").forEach(header=>{

    header.onclick=()=>{

        const body=header.nextElementSibling;

        body.style.display=
            body.style.display==="block"
            ?"none"
            :"block";

        header.innerHTML=
            body.style.display==="block"
            ?header.innerHTML.replace("▶","▼")
            :header.innerHTML.replace("▼","▶");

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
            aliases: ["emailHistory"]
        }
    ]
},
{
    title: "🔄 Field Changes",
    fields: [
        {
            title: "Field Changes",
            aliases: ["fieldChanges"]
        }
    ]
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

const sent = emails.filter(e => e.type === "Email sent");
const received = emails.filter(e => e.type === "Email received");

return `

<div class="accordion">

    <div class="accordionHeader">

        ▶ Sent Emails (${sent.length})

    </div>

    <div class="accordionBody">

        <div class="emailTimeline">

            ${sent.map(email => `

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

                ${email.cc ? `
                <div class="emailCc">
                    <b>CC:</b> ${email.cc}
                </div>
                ` : ""}

                <div class="emailBody">
                    ${email.body || "(No Body)"}
                </div>

            </div>

            `).join("")}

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

            ${received.map(email => `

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

                ${email.cc ? `
                <div class="emailCc">
                    <b>CC:</b> ${email.cc}
                </div>
                ` : ""}

                <div class="emailBody">
                    ${email.body || "(No Body)"}
                </div>

            </div>

            `).join("")}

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

            ${changes.map(change => `

            <div class="timelineCard">

                <div class="timelineDate">

                    ${change.date || ""}

                </div>

                <div class="timelineAuthor">

                    ${change.author || ""}

                </div>

                ${change.fields.map(field => `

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

                `).join("")}

            </div>

            `).join("")}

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

if (
    item.title === "Work Notes" &&
    currentContext?.workNotes?.length
) {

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

          ${currentContext.workNotes.map((note,index)=>`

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

        ${escapeHtml(note.body||"(No text)")}

    </div>

</div>

`).join("")}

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
  document.querySelectorAll(".accordionHeader").forEach(header=>{

    header.onclick=()=>{

        const body=header.nextElementSibling;

        body.style.display=
            body.style.display==="block"
            ?"none"
            :"block";

        header.innerHTML=
            body.style.display==="block"
            ?header.innerHTML.replace("▶","▼")
            :header.innerHTML.replace("▼","▶");

    };

});
document.querySelectorAll(".itemHeader").forEach(header=>{

    header.onclick=()=>{

        const accordion=header.parentElement;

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
      workNotes:
        currentContext?.workNotes ||
        window.currentWorkNotes ||
        [],
      emails:
        currentContext?.communications ||
        window.currentEmails ||
        [],
      fieldChanges:
        currentContext?.fieldChanges ||
        window.currentFieldChanges ||
        [],
      attachments:
        currentAttachments ||
        currentContext?.attachments ||
        [],
      knowledge:
        currentContext?.knowledge ||
        window.currentKnowledge ||
        [],
    };

    console.log(
      "AI INCIDENT SUMMARY CONTEXT:",
      incidentContext
    );

    const result =
      await analyzeIncidentWithAI(
        incidentContext
      );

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
          aiResponses.priorityRecommendation =
            section.content;
          break;
      }
    });

    console.log(
      "AI Parsed Sections:",
      aiResponses
    );

    hideLoading();

    setCurrentAIType("summary");

    renderAIResponse(result);

    showAIActionBar();

    setWorkspaceTab("viewSummary");

  } catch (error) {
    hideLoading();

    console.error(
      "AI INCIDENT SUMMARY ERROR:",
      error
    );

    aiResponse.innerHTML = `
      <div class="ai-card error">
        <h3>AI Error</h3>
        <p>
          ${escapeHtml(
            error.message ||
            "Unable to generate incident summary."
          )}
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

      console.log(
        "Processing attachment:",
        attachment?.name
      );

      // -----------------------------------------
      // Download
      // -----------------------------------------

      const downloadResult =
        await attachmentDownloader.download(
          attachment
        );

      console.log(
        "DOWNLOAD RESULT:",
        downloadResult
      );

      if (!downloadResult?.success || !downloadResult?.file) {

        console.warn(
          "Unable to download attachment:",
          attachment?.name
        );

        results.push({
          fileName:
            attachment?.name ||
            "Unknown Attachment",

          type:
            attachment?.type ||
            "",

          content: "",

          summary: "",

          error:
            "Attachment could not be downloaded."
        });

        continue;
      }

      // -----------------------------------------
      // Parse file
      // -----------------------------------------

      const parsed =
        await parseFile(
          downloadResult.file
        );

      console.log(
        "PARSED ATTACHMENT:",
        attachment?.name
      );

      console.log(parsed);

      if (!parsed?.success) {

        console.warn(
          "Unable to parse attachment:",
          attachment?.name
        );

        results.push({
          fileName:
            attachment?.name ||
            "Unknown Attachment",

          type:
            parsed?.type ||
            attachment?.type ||
            "",

          content: "",

          summary: "",

          error:
            "Attachment could not be parsed."
        });

        continue;
      }

      // -----------------------------------------
      // Normalize
      // -----------------------------------------

      const normalized =
        normalizeAttachment({

          type:
            parsed.type ||
            attachment?.type ||
            "",

          content:
            parsed.content ||
            "",

          metadata: {

            fileName:
              attachment?.name ||
              attachment?.fileName ||
              "Unknown Attachment"

          }

        });

      results.push(normalized);

      console.log(
        "AI READY ATTACHMENT:",
        normalized
      );

    } catch (error) {

      console.error(
        "ATTACHMENT AI PROCESSING ERROR:",
        attachment?.name,
        error
      );

      results.push({

        fileName:
          attachment?.name ||
          "Unknown Attachment",

        type:
          attachment?.type ||
          "",

        content: "",

        summary: "",

        error:
          error?.message ||
          "Unknown attachment processing error."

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
  const checked = document.querySelectorAll(
    ".attachmentCheckbox:checked"
  );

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
    .filter(x => x.parsed?.success)
    .map(x => {

        return normalizeAttachment({

            type: x.parsed.type,

            content: x.parsed.content || "",

            metadata: {

                fileName: x.attachment.name

            }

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

        const aiAnalysis =
            await analyzeDocumentWithAI(document);

        document.aiAnalysis =
            aiAnalysis || {};

        console.log(
            "AI ANALYSIS RESULT:",
            document.fileName
        );

        console.log(
            aiAnalysis
        );

    } catch (error) {

        console.error(
            "AI DOCUMENT ANALYSIS FAILED:",
            document.fileName,
            error
        );

        document.aiAnalysis = {

            documentName:
                document.fileName || "",

            documentType:
                document.type || "",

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

            confidence: 0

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
updateComparisonWorkspace(
    parsedDocuments,
    comparison
);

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

renderComparisonPanel(
    "comparisonSimilarities",
    comparison.similarities
);

renderComparisonPanel(
    "comparisonDifferences",
    comparison.differences
);

renderComparisonPanel(
    "comparisonConflicts",
    comparison.conflicts
);

renderComparisonPanel(
    "comparisonMissing",
    comparison.missing
);

renderComparisonPanel(
    "comparisonEvidence",
    comparison.evidence
);

console.log("========== COMPARISON UI UPDATED ==========");

showToast("Comparison engine ready.");
}

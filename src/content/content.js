// =========================================
// AI SERVICE DESK COPILOT V2
// SERVICE NOW CONTENT SCRIPT
// =========================================

"use strict";
//import { detectRecordType } from "./record-detector.js";
//import { detectPageType } from "./page-resolver.js";

console.log("AI Service Desk Copilot V2 Loaded");
// =========================================
// UNIVERSAL FIELD MAP
// =========================================

const FIELD_MAP = {
  number: ["Number"],

  caller: ["Caller", "Requested For"],

  company: ["Company"],

  location: ["Location"],

  department: ["Department"],

  country: ["Country"],

  timeZone: ["Time Zone"],

  assignmentGroup: ["Assignment Group"],

  assignedTo: ["Assigned To"],

  state: ["State"],

  substate: ["Substate"],

  priority: ["Priority"],

  impact: ["Impact"],

  urgency: ["Urgency"],

  configurationItem: ["Configuration Item", "CI", "Affected CI"],

  businessService: ["Business Service", "Service"],

  category: ["Category"],

  subcategory: ["Subcategory"],

  shortDescription: ["Short Description"],

  description: ["Description"],

  workNotes: ["Work Notes"],

  additionalComments: ["Additional Comments", "Comments"],

  closeCode: ["Close Code"],

  closeNotes: ["Close Notes"],
};
function detectPageType() {
  const path = window.location.pathname;

  if (path.startsWith("/incident.do")) {
    return {
      type: "classic-incident",
      supported: true,
    };
  }

  if (path.startsWith("/now/nav")) {
    return {
      type: "navigator",
      supported: false,
    };
  }

  return {
    type: "unknown",
    supported: false,
  };
}
// =========================================
// NORMALIZE FIELD NAME
// =========================================

function normalizeFieldName(fieldName) {
  if (!fieldName) return fieldName;

  const normalized = fieldName.trim().toLowerCase();

  for (const [key, aliases] of Object.entries(FIELD_MAP)) {
    if (aliases.some((alias) => alias.trim().toLowerCase() === normalized)) {
      return key;
    }
  }

  return fieldName;
}
// =========================================
// CONSTANTS
// =========================================

const IMPORTANT_FIELDS = [
  // General
  "Number",
  "Caller",
  "Anonymous User",
  "Service State/Region",
  "Caller State/Province",
  "Business phone",
  "Location",
  "Department",
  "Country",
  "Time zone",
  "Company",

  // Assignment
  "Opened",
  "Opened by",
  "Contact type",
  "Assignment group",
  "Assigned to",
  "Collaborators",
  "State",
  "Substate",
  "Response Type",
  "Assignment Date",

  // Classification
  "Business service",
  "Impact",
  "Urgency",
  "Priority",
  "Category",
  "Category Type",
  "Category Item",
  "Configuration item",
  "Tier",

  // Description
  "Short description",
  "Description",
  "Information",

  // Notes
  "Work notes",
  "Additional comments (Customer visible)",

  // Closure
  "Close code",
  "Close notes (Customer visible)",
];

const SN_FIELDS = {
  // =====================================
  // GENERAL
  // =====================================

  number: "number",

  caller: "caller_id",

  company: "company",

  location: "location",

  department: "department",

  openedBy: "opened_by",

  opened: "opened_at",

  updated: "sys_updated_on",

  updatedBy: "sys_updated_by",

  contactType: "contact_type",

  // =====================================
  // ASSIGNMENT
  // =====================================

  assignmentGroup: "assignment_group",

  assignedTo: "assigned_to",

  state: "state",

  incidentState: "incident_state",

  holdReason: "hold_reason",

  // =====================================
  // PRIORITY
  // =====================================

  impact: "impact",

  urgency: "urgency",

  priority: "priority",

  severity: "severity",

  // =====================================
  // SERVICE
  // =====================================

  businessService: "business_service",

  serviceOffering: "service_offering",

  configurationItem: "cmdb_ci",

  // =====================================
  // CLASSIFICATION
  // =====================================

  category: "category",

  subcategory: "subcategory",

  // =====================================
  // INCIDENT
  // =====================================

  shortDescription: "short_description",

  description: "description",

  // =====================================
  // NOTES
  // =====================================

  workNotes: "work_notes",

  additionalComments: "comments",

  // =====================================
  // CLOSURE
  // =====================================

  closeCode: "close_code",

  closeNotes: "close_notes",

  resolvedBy: "resolved_by",

  resolvedAt: "resolved_at",

  // =====================================
  // RELATIONSHIPS
  // =====================================

  parentIncident: "parent_incident",

  problem: "problem_id",

  changeRequest: "rfc",
};

// =========================================
// PAGE INFORMATION
// =========================================

function getCurrentPageData() {
  return {
    url: window.location.href,

    title: document.title,

    hostname: window.location.hostname,

    pathname: window.location.pathname,
  };
}

// =========================================
// PAGE TEXT
// =========================================

function getPageText() {
  return document.body.innerText || "";
}

// =========================================
// CLEAN STRING
// =========================================

function clean(value) {
  if (!value) return "";

  return value

    .replace(/\s+/g, " ")

    .replace(/\*/g, "")

    .trim();
}

// =========================================
// FIELD VALUE
// =========================================

function getFieldValue(element) {
  if (!element) return "";

  if (element.tagName === "INPUT" || element.tagName === "TEXTAREA") {
    return clean(element.value);
  }

  if (element.tagName === "SELECT") {
    return clean(element.options[element.selectedIndex]?.text || "");
  }

  return clean(element.innerText || element.textContent || "");
}

// =========================================
// GET SERVICENOW FIELD
// =========================================

function getSNFieldValue(fieldName) {
  const display = document.getElementById("sys_display.incident." + fieldName);

  if (display) {
    return clean(display.value);
  }

  const input = document.getElementById("incident." + fieldName);

  if (input) {
    return clean(input.value || input.innerText || input.textContent);
  }

  return "";
}

// =========================================
// FIND LABEL
// =========================================

function findLabel(element) {
  if (element.id) {
    const label = document.querySelector(`label[for="${CSS.escape(element.id)}"]`);

    if (label) {
      return clean(label.innerText);
    }
  }

  const row = element.closest("tr");

  if (row) {
    const td = row.querySelector("td.label");

    if (td) {
      return clean(td.innerText);
    }
  }

  const parent = element.closest(".form-group");

  if (parent) {
    const label = parent.querySelector("label");

    if (label) {
      return clean(label.innerText);
    }
  }

  return "";
}
// =========================================
// FIND FIELD BY LABEL
// =========================================

function findField(labelText) {
  const labels = [...document.querySelectorAll("label")];

  const label = labels.find((l) => clean(l.innerText).toLowerCase() === labelText.toLowerCase());

  if (!label) {
    return "";
  }

  const forId = label.getAttribute("for");

  if (forId) {
    const element = document.getElementById(forId);

    if (element) {
      return getFieldValue(element);
    }
  }

  const parent = label.closest("tr") || label.parentElement;

  if (parent) {
    const control = parent.querySelector("input, textarea, select");

    if (control) {
      return getFieldValue(control);
    }

    const display = parent.querySelector(".readonly, .sn-widget-text, .sn-widget-display");

    if (display) {
      return getFieldValue(display);
    }
  }

  return "";
}

// =========================================
// EXTRACT IMPORTANT FIELDS
// =========================================

function extractImportantFields() {
  const fields = [];

  Object.entries(SN_FIELDS).forEach(([label, field]) => {
    const value = getSNFieldValue(field);

    if (!value) return;

    fields.push({
      name: normalizeFieldName(label),

      value,
    });
  });

  return fields;
}

// =========================================
// EXTRACT ADDITIONAL FIELDS
// =========================================
// Disabled intentionally.
// We only use the fields defined in IMPORTANT_FIELDS.
// This prevents extracting Activities, Emails,
// Related Records, Chat Activity, etc.
// =========================================

function extractAdditionalFields() {
  return [];
}

// =========================================
// FIND ELEMENT BY LABEL
// =========================================

function getFieldByLabel(labelText) {
  const labels = [...document.querySelectorAll("label")];

  for (const label of labels) {
    const text = clean(label.innerText);

    if (text.toLowerCase() !== labelText.toLowerCase()) {
      continue;
    }

    const forId = label.getAttribute("for");

    if (!forId) {
      continue;
    }

    const element = document.getElementById(forId);

    if (element) {
      return element;
    }
  }

  return null;
}

// =========================================
// GET FIELD VALUE BY LABEL
// =========================================

function getValueByLabel(labelText) {
  const element = getFieldByLabel(labelText);

  if (!element) {
    return "";
  }

  return getFieldValue(element);
}
// =========================================
// EXTRACT NOTES
// =========================================

function extractNotesFields() {
  const fields = [];

  const workNotes = getValueByLabel("Work notes");

  if (workNotes) {
    fields.push({
      name: "Work Notes",

      value: workNotes,
    });
  }

  const customerComments = getValueByLabel("Additional comments (Customer visible)");

  if (customerComments) {
    fields.push({
      name: "Additional Comments",

      value: customerComments,
    });
  }

  return fields;
}
// =========================================
// EXTRACT CLOSURE
// =========================================

function extractClosureFields() {
  const fields = [];

  const closeCode = getValueByLabel("Close code");

  if (closeCode) {
    fields.push({
      name: "Close Code",

      value: closeCode,
    });
  }

  const closeNotes = getValueByLabel("Close notes (Customer visible)");

  if (closeNotes) {
    fields.push({
      name: "Close Notes",

      value: closeNotes,
    });
  }

  return fields;
}
// =========================================
// BUILD INCIDENT OBJECT
// =========================================

function buildIncident() {
  const fields = [...extractImportantFields(), ...extractNotesFields(), ...extractClosureFields()];

  const unique = [];
  const seen = new Set();

  fields.forEach((field) => {
    const key = (field.name || "").toLowerCase();

    if (seen.has(key)) return;

    seen.add(key);
    unique.push(field);
  });

  return {
    type: "ServiceNow Incident",
    page: getCurrentPageData(),
    fields: unique,
    fieldCount: unique.length,
    text: getPageText(),
  };
}
// =========================================
// DETECT SERVICENOW INCIDENT
// =========================================

function detectServiceNowIncident() {
  const url = window.location.href;

  if (!url.includes(".service-now.com")) {
    return null;
  }

  if (!url.includes("incident")) {
    return null;
  }

  const incident = buildIncident();

  console.log("INCIDENT:", incident);

  return incident;
}
// =========================================
// FIND TEXTAREA
// =========================================

function findTextarea(possibleNames) {
  for (const name of possibleNames) {
    const selectors = [
      `textarea#${CSS.escape(name)}`,

      `textarea[aria-label="${name}"]`,

      `textarea[placeholder="${name}"]`,
    ];

    for (const selector of selectors) {
      const element = document.querySelector(selector);

      if (element) {
        return element;
      }
    }
  }

  return null;
}
// =========================================
// FIND FIELD
// =========================================

function findFieldBySelectors(selectors) {
  for (const selector of selectors) {
    const field = document.querySelector(selector);

    if (field) {
      console.log("Field found:", selector);

      return field;
    }
  }

  console.log("Field not found");

  return null;
}

// =========================================
// SET FIELD VALUE
// =========================================

function setFieldValue(field, value) {
  if (!field) {
    return false;
  }

  field.focus();

  field.value = value;

  return true;
}

// =========================================
// TRIGGER SERVICENOW EVENTS
// =========================================

function triggerFieldEvents(field) {
  if (!field) {
    return;
  }

  field.dispatchEvent(new Event("input", { bubbles: true }));

  field.dispatchEvent(new Event("change", { bubbles: true }));

  field.dispatchEvent(new Event("blur", { bubbles: true }));
}
// =========================================
// DISCOVER ALL FORM FIELDS
// =========================================

function discoverFields() {
  console.log("===== DISCOVER FIELDS =====");
  console.log("URL:", window.location.href);
  console.log("TITLE:", document.title);

  const inputs = document.querySelectorAll("input");
  const textareas = document.querySelectorAll("textarea");
  const selects = document.querySelectorAll("select");

  console.log("Inputs:", inputs.length);
  console.log("Textareas:", textareas.length);
  console.log("Selects:", selects.length);

  const results = [];

  inputs.forEach((field) => {
    results.push({
      id: field.id,
      name: field.name,
      value: field.value,
    });
  });

  console.log("Returning:", results.length);

  return results;
}
// =========================================
// GET ACTIVITY STREAM
// =========================================

function getActivityText() {
  const stream = document.querySelector("td[sn-stream-container]");

  if (!stream) {
    console.log("Activity stream not found.");
    return "";
  }

  console.log("========== STREAM FOUND ==========");
  console.log(stream);

  console.log("========== TEXT LENGTH ==========");
  console.log(stream.innerText.length);

  return stream.innerText;
}
// =========================================
// TIMELINE PARSER
// =========================================

// =========================================
// TIMELINE PARSER
// =========================================

function parseActivities() {
  const timeline = [];

  document.querySelectorAll("#sn_form_inline_stream_entries li.h-card").forEach((card) => {
    const author = card.querySelector(".sn-card-component-createdby")?.innerText?.trim() || "";

    const type = card.querySelector(".sn-card-component-time span")?.innerText?.trim() || "";

    const date = card.querySelector(".date-calendar")?.innerText?.trim() || "";

    let content = "";

    const summary = card.querySelector(".sn-card-component_summary");

    if (summary) content = summary.innerText.trim();

    if (!content) {
      const records = card.querySelector(".sn-card-component_records");

      if (records) content = records.innerText.trim();
    }

    timeline.push({
      author,

      type,

      date,

      content,
    });
  });

  console.log("========== TIMELINE ==========");
  console.table(timeline);

  return timeline;
}
function getTags() {
  console.log("Tag container:", document.querySelector("#document_tags"));
  console.log("getTags() called");

  const tags = [];

  document.querySelectorAll("#document_tags .tagit-label").forEach((tag) => {
    tags.push({
      name: tag.innerText.trim(),
    });
  });

  console.log("========== TAGS ==========");
  console.table(tags);

  return tags;
}
function getKnowledge() {
  const knowledge = [];
  console.log("KB table:", document.querySelector("#incident\\.m2m_kb_task\\.task_table"));
  document.querySelectorAll("#incident\\.m2m_kb_task\\.task_table tbody tr").forEach((row) => {
    const cells = row.querySelectorAll("td");

    if (cells.length < 4) return;

    const numberLink = cells[2].querySelector("a");
    const titleLink = cells[3].querySelector("a");

    knowledge.push({
      number: numberLink ? numberLink.innerText.trim() : "",
      title: titleLink ? titleLink.innerText.trim() : "",
      href: numberLink ? numberLink.href : "",
    });
  });

  console.log("========== KNOWLEDGE ==========");
  console.table(knowledge);

  return knowledge;
}
function getAttachments() {
  console.log("===== USING content.js getAttachments() =====");
  console.log("getAttachments() called at:", new Date().toLocaleTimeString());
  const attachments = [];
  const seen = new Set();

  const links = document.querySelectorAll(
    "a[href*='sys_attachment'], a[href*='view=true&sys_id=']"
  );

  console.log("Links found:", links.length);

  console.log("FOUND LINKS:", links.length);
  console.log("Document readyState:", document.readyState);
  console.log("URL:", location.href);
  console.log("Body length:", document.body?.innerText.length);

  links.forEach((link) => {
    console.log({
      text: link.innerText,
      title: link.title,
      aria: link.getAttribute("aria-label"),
      href: link.href,
    });

    const name =
      (link.innerText || "").trim() ||
      link.getAttribute("title") ||
      link.getAttribute("download") ||
      link.getAttribute("aria-label") ||
      "Attachment";
    // Ignore activity stream labels
    if (
      name.startsWith("Attached by") ||
      name.startsWith("Added by") ||
      name.startsWith("Uploaded by")
    ) {
      return;
    }

    if (seen.has(name)) return;

    seen.add(name);

    attachments.push({
      id: crypto.randomUUID(),

      name,

      url: link.href,

      selected: true,

      downloaded: false,

      parsed: false,

      aiReady: false,

      status: "discovered",

      progress: 0,

      size: "",

      mime: "",

      hash: "",

      document: null,
    });
  });

  console.log("========== ATTACHMENTS ==========");
  console.table(attachments);

  return attachments;
}
function buildTimeline(lines) {
  const timeline = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Match:
    // Work notes•2026-07-29 18:08:28

    const match = line.match(/(.*)•(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})/);

    if (!match) continue;

    const type = match[1].trim();

    const date = match[2];

    const author = lines[i - 1] || "";

    timeline.push({
      author,

      type,

      date,

      content: "",
    });
  }

  console.table(timeline);

  return timeline;
}
// =========================================
// UNIVERSAL CONTEXT BUILDER
// =========================================

async function buildContext(parsedRecord) {
  return {
    record: parsedRecord.record,

    page: parsedRecord.page,

    text: parsedRecord.text,

    fields: parsedRecord.extractedFields,

    fieldCount: parsedRecord.fieldCount,

    timeline: parseActivities(),

    communications: await getEmails(),
    workNotes: getWorkNotes(),
    fieldChanges: getFieldChanges(),

    attachments: getAttachments(),

    relatedRecords: [],

    knowledge: getKnowledge(),
    tags: getTags(),

    environment: {
      url: window.location.href,

      hostname: window.location.hostname,

      title: document.title,
    },
  };
}
function testEmailIframe() {
  const iframe = document.querySelector(".activity-stream-email-iframe");

  if (!iframe) {
    console.log("No email iframe found.");
    return;
  }

  try {
    const doc = iframe.contentDocument || iframe.contentWindow.document;

    console.log("Iframe document:", doc);

    console.log("Body:");
    console.log(doc.body.innerText);
  } catch (e) {
    console.error("Cannot access iframe:", e);
  }
}
async function getEmails() {
  const emails = [];
  console.log("===== GET EMAILS =====");
  for (const card of document.querySelectorAll(".h-card")) {
    console.log("CARD FOUND");
    const type = card.querySelector(".sn-card-component-time span");

    if (!type) {
      console.log("NO TYPE");
      continue;
    }

    const eventType = type.innerText.trim();
    const event = eventType.toLowerCase();

    console.log("EVENT:", eventType);

    if (!event.includes("email sent") && !event.includes("email received")) {
      console.log("SKIPPED");
      continue;
    }

    console.log("EMAIL FOUND");

    console.log("EMAIL FOUND");

    const email = {
      type: eventType,
      subject: "",
      from: "",
      to: "",
      cc: "",
      createdBy: "",
      date: "",
      body: "",
    };

    const creator = card.querySelector(".sn-card-component-createdby");
    if (creator) email.createdBy = creator.innerText.trim();

    const date = card.querySelector(".date-calendar");
    if (date) email.date = date.innerText.trim();

    card.querySelectorAll(".sn-widget-list-table li").forEach((row) => {
      const cells = row.querySelectorAll(".sn-widget-list-table-cell");

      if (cells.length < 2) return;

      const key = cells[0].innerText.trim().replace(":", "");
      const value = cells[1].innerText.trim();

      switch (key) {
        case "Subject":
          email.subject = value;
          break;

        case "From":
          email.from = value;
          break;

        case "To":
          email.to = value;
          break;

        case "Cc":
          email.cc = value;
          break;
      }
    });

    // Read email body from iframe
    console.log(card);
    // ==========================================
    // READ EMAIL BODY
    // ==========================================

    // ==========================================
    // READ EMAIL BODY
    // ==========================================

    // Expand collapsed emails first

    // ==========================================
    // LOAD EMAIL BODY (No UI Click)
    // ==========================================

    const showLink = card.querySelector('a[action-type="show-email"]');

    console.log("SHOW LINK:", showLink);

    if (showLink) {
      try {
        console.log("START FETCH");

        const url = new URL(showLink.getAttribute("href"), window.location.origin);

        const response = await fetch(url.href, {
          credentials: "include",
        });

        console.log("STATUS:", response.status);

        const html = await response.text();

        console.log("FETCH SUCCESS");

        const parser = new DOMParser();
        const doc = parser.parseFromString(html, "text/html");

        email.body = doc.body?.innerText?.trim() || "";
      } catch (e) {
        console.error("FETCH FAILED", e);
      }
    }

    console.log("ADDING EMAIL");
    console.log(email);
    emails.push(email);
  }

  console.log("========== EMAILS ==========");
  console.log(emails);
  console.log("TOTAL EMAILS:", emails.length);
  return emails;
}
function getWorkNotes() {

  const notes = [];

  // -------------------------------------------------------
  // CLEAN SERVICE NOW JOURNAL TEXT
  // -------------------------------------------------------

  function cleanBody(value) {

    if (!value) {
      return "";
    }

    let text = String(value);

    console.log("RAW WORK NOTE BODY:", text);

    // -----------------------------------------------------
    // Decode escaped HTML repeatedly.
    // -----------------------------------------------------

    for (let i = 0; i < 3; i++) {

      const textarea =
        document.createElement("textarea");

      textarea.innerHTML = text;

      const decoded = textarea.value;

      if (decoded === text) {
        break;
      }

      text = decoded;
    }

    console.log(
      "DECODED WORK NOTE BODY:",
      text
    );

    // -----------------------------------------------------
    // Remove ServiceNow internal journal metadata.
    // -----------------------------------------------------

    text = text.replace(
      /encapsulate\s*\(\s*journal-content[^)]*\)\s*;?/gi,
      ""
    );

    text = text.replace(
      /encapsulate\s*\(\s*['"]?journal-content[^)]*\)\s*;?/gi,
      ""
    );

    text = text.replace(
      /contentFromId\s*\(\s*['"]?journal-content[^)]*\)\s*;?/gi,
      ""
    );

    text = text.replace(
      /contentFromId\s*\([^)]*\)\s*;?/gi,
      ""
    );

    text = text.replace(
      /journal-content-value_[a-zA-Z0-9_-]+/gi,
      ""
    );

    // -----------------------------------------------------
    // Remove common escaped versions too.
    // -----------------------------------------------------

    text = text.replace(
      /&lt;script[\s\S]*?&lt;\/script&gt;/gi,
      ""
    );

    // -----------------------------------------------------
    // Convert BR tags to line breaks.
    // -----------------------------------------------------

    text = text.replace(
      /<br\s*\/?>/gi,
      "\n"
    );

    // -----------------------------------------------------
    // Convert paragraph endings to line breaks.
    // -----------------------------------------------------

    text = text.replace(
      /<\/p>/gi,
      "\n"
    );

    // -----------------------------------------------------
    // Convert hyperlinks to their visible text.
    //
    // Example:
    // <a href="...">KB0004313</a>
    //
    // becomes:
    // KB0004313
    // -----------------------------------------------------

    text = text.replace(
      /<a\b[^>]*>(.*?)<\/a>/gis,
      "$1"
    );

    // -----------------------------------------------------
    // Remove remaining HTML tags.
    // -----------------------------------------------------

    text = text.replace(
      /<[^>]+>/g,
      ""
    );

    // -----------------------------------------------------
    // Remove any remaining ServiceNow metadata.
    // -----------------------------------------------------

    text = text.replace(
      /encapsulate\s*\([^)]*\)/gi,
      ""
    );

    text = text.replace(
      /contentFromId\s*\([^)]*\)/gi,
      ""
    );

    text = text.replace(
      /journal-content-value_[a-zA-Z0-9_-]+/gi,
      ""
    );

    // -----------------------------------------------------
    // Remove leftover JavaScript-looking fragments.
    // -----------------------------------------------------

    text = text.replace(
      /\bcontentFromId\b/gi,
      ""
    );

    text = text.replace(
      /\bencapsulate\b/gi,
      ""
    );

    // -----------------------------------------------------
    // Decode entities one final time.
    // -----------------------------------------------------

    try {

      const textarea =
        document.createElement("textarea");

      textarea.innerHTML = text;

      text = textarea.value;

    } catch (error) {

      console.warn(
        "Final entity decoding failed:",
        error
      );

    }

    // -----------------------------------------------------
    // Normalize whitespace.
    // -----------------------------------------------------

    text = text
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .replace(/[ \t]+/g, " ")
      .replace(/[ \t]*\n[ \t]*/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    // -----------------------------------------------------
    // Remove leftover punctuation-only endings.
    // -----------------------------------------------------

    text = text.replace(
      /[\s;,:]+$/,
      ""
    ).trim();

    console.log(
      "FINAL CLEAN WORK NOTE BODY:",
      text
    );

    return text;
  }

  // -------------------------------------------------------
  // FIND ACTIVITY CARDS
  // -------------------------------------------------------

  const cards = document.querySelectorAll(
    "#sn_form_inline_stream_entries li.h-card, .h-card"
  );

  console.log(
    "========== WORK NOTES =========="
  );

  console.log(
    "Activity cards found:",
    cards.length
  );

  cards.forEach((card, index) => {

    const timeElement =
      card.querySelector(
        ".sn-card-component-time"
      );

    const rawType =
      timeElement?.innerText?.trim() ||
      timeElement?.textContent?.trim() ||
      "";

    const normalizedType =
      rawType
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

    if (
      !normalizedType.includes("work notes")
    ) {
      return;
    }

    // -----------------------------------------------------
    // AUTHOR
    // -----------------------------------------------------

    const author =
      card
        .querySelector(
          ".sn-card-component-createdby"
        )
        ?.innerText
        ?.trim() ||
      card
        .querySelector(
          ".sn-card-component-createdby"
        )
        ?.textContent
        ?.trim() ||
      "";

    // -----------------------------------------------------
    // DATE
    // -----------------------------------------------------

    const date =
      card
        .querySelector(".date-calendar")
        ?.innerText
        ?.trim() ||
      rawType
        .replace(/work notes/i, "")
        .replace("•", "")
        .trim();

    // -----------------------------------------------------
    // GET RAW BODY
    // -----------------------------------------------------

    let rawBody = "";

    const summary =
      card.querySelector(
        ".sn-card-component_summary"
      );

    if (summary) {

      rawBody =
        summary.innerHTML ||
        summary.textContent ||
        "";

    }

    // -----------------------------------------------------
    // FALLBACK
    // -----------------------------------------------------

    if (!rawBody) {

      const records =
        card.querySelector(
          ".sn-card-component_records"
        );

      if (records) {

        rawBody =
          records.innerHTML ||
          records.textContent ||
          "";

      }

    }

    // -----------------------------------------------------
    // OTHER FALLBACK SELECTORS
    // -----------------------------------------------------

    if (!rawBody) {

      const selectors = [
        ".sn-card-component-content",
        ".sn-card-component-body",
        ".sn-card-component-text",
        ".sn-card-component-description"
      ];

      for (
        const selector of selectors
      ) {

        const element =
          card.querySelector(selector);

        if (
          element &&
          (
            element.innerHTML ||
            element.textContent
          )
        ) {

          rawBody =
            element.innerHTML ||
            element.textContent ||
            "";

          break;

        }

      }

    }

    // -----------------------------------------------------
    // CLEAN THE BODY RIGHT HERE
    // -----------------------------------------------------

    const body =
      cleanBody(rawBody);

    // -----------------------------------------------------
    // ONLY ADD CLEAN DATA
    // -----------------------------------------------------

    notes.push({
      author: author,
      date: date,
      body: body
    });

    console.log(
      "CLEAN WORK NOTE:",
      {
        author,
        date,
        body
      }
    );

  });

  console.log(
    "========== FINAL WORK NOTES =========="
  );

  console.log(
    "TOTAL WORK NOTES:",
    notes.length
  );

  console.table(notes);

  return notes;
}
function normalizeValue(value) {
  if (!value) return null;

  value = value.trim();

  if (value === "-- None --" || value === "(empty)" || value === "None") {
    return null;
  }

  return value;
}
function getFieldChanges() {
  const changes = [];

  document.querySelectorAll(".h-card").forEach((card) => {
    const type = card.querySelector(".sn-card-component-time span")?.innerText?.trim();

    if (type !== "Field changes") return;

    const change = {
      author: card.querySelector(".sn-card-component-createdby")?.innerText?.trim() || "",

      date: card.querySelector(".date-calendar")?.innerText?.trim() || "",

      fields: [],
    };

    card.querySelectorAll(".sn-widget-list li").forEach((row) => {
      const cells = row.querySelectorAll(".sn-widget-list-table-cell");

      if (cells.length < 2) return;

      const field = cells[0].innerText.trim();

      const values = [...cells[1].querySelectorAll("span")]
        .map((span) => span.innerText.trim())
        .filter(Boolean);

      const fieldChange = {
        field,
      };

      if (values.length === 3 && values[1].toLowerCase() === "was") {
        fieldChange.oldValue = normalizeValue(values[2]);
        fieldChange.newValue = normalizeValue(values[0]);
      } else {
        fieldChange.value = normalizeValue(values.join(" "));
      }

      change.fields.push(fieldChange);
    });

    changes.push(change);
  });

  return changes;
}
function detectRecord() {
  const url = new URL(window.location.href);

  let path = url.pathname.toLowerCase();

  // Handle ServiceNow Classic Navigation
  if (path.includes("/now/nav/ui/classic/params/target/")) {
    const target = decodeURIComponent(path.substring(path.indexOf("target/") + 7));

    path = "/" + target.split("?")[0];
  }

  const table = path.replace("/", "").replace(".do", "");

  const sysId =
    url.searchParams.get("sys_id") ||
    new URLSearchParams(decodeURIComponent(window.location.href).split("?")[1] || "").get("sys_id");

  return {
    table,

    sysId,

    url: window.location.href,
  };
}
// =========================================
// MESSAGE LISTENER
// =========================================
// =========================================

// UNIVERSAL RECORD DETECTOR

// =========================================

// =========================================
// DISCOVER ACTIVITY STREAM
// =========================================

function discoverActivityStream() {
  const stream = document.querySelector(".sn-form-stream-init");

  if (!stream) {
    console.log("No Activity Stream");
    return [];
  }

  console.log("========== STREAM FOUND ==========");
  console.log(stream);

  const text = stream.innerText;

  console.log("========== STREAM TEXT ==========");
  console.log(text);

  return text;
}
function readServiceNowElementValue(el) {
  if (!el) {
    return "";
  }

  /*
   * IMPORTANT:
   *
   * ServiceNow closed/read-only records may render fields as
   * disabled/readonly controls.
   *
   * Never reject a field because:
   *
   *   el.disabled === true
   *   el.readOnly === true
   *
   * Those properties affect editing, not whether the field
   * contains useful QA evidence.
   */

  const candidates = [];

  // Normal live value.
  if (
    typeof el.value === "string" &&
    el.value.trim()
  ) {
    candidates.push(el.value.trim());
  }

  // DOM value attribute.
  const attributeValue =
    el.getAttribute?.("value");

  if (
    typeof attributeValue === "string" &&
    attributeValue.trim()
  ) {
    candidates.push(attributeValue.trim());
  }

  // defaultValue is useful for readonly/disabled controls.
  if (
    typeof el.defaultValue === "string" &&
    el.defaultValue.trim()
  ) {
    candidates.push(el.defaultValue.trim());
  }

  // Some ServiceNow-rendered elements expose visible text.
  const innerText =
    typeof el.innerText === "string"
      ? el.innerText.trim()
      : "";

  if (innerText) {
    candidates.push(innerText);
  }

  const textContent =
    typeof el.textContent === "string"
      ? el.textContent.trim()
      : "";

  if (textContent) {
    candidates.push(textContent);
  }

  // aria-valuetext / aria-label can contain the visible value.
  const ariaValueText =
    el.getAttribute?.("aria-valuetext");

  if (
    typeof ariaValueText === "string" &&
    ariaValueText.trim()
  ) {
    candidates.push(ariaValueText.trim());
  }

  const ariaLabel =
    el.getAttribute?.("aria-label");

  if (
    typeof ariaLabel === "string" &&
    ariaLabel.trim()
  ) {
    candidates.push(ariaLabel.trim());
  }

  /*
   * Remove duplicates and return the first meaningful value.
   */
  const unique = [
    ...new Set(
      candidates.filter(Boolean)
    ),
  ];

  return unique[0] || "";
}


// =========================================
// SERVICE NOW FIELD NAME RECOVERY
// =========================================

function getServiceNowFieldName(el) {
  if (!el) {
    return "";
  }

  let name = "";

  try {
    name = normalizeFieldName(
      getFieldLabel(el)
    );
  } catch (error) {
    console.warn(
      "ServiceNow field label lookup failed:",
      error
    );
  }

  if (
    !name ||
    name === el.id ||
    name.toLowerCase() === "undefined"
  ) {
    name =
      el.getAttribute?.("name") ||
      "";
  }

  if (
    !name ||
    name === el.id
  ) {
    name =
      el.id ||
      "";
  }

  name = name
    .replace(/^sys_display\./, "")
    .replace(/^[^.]+\./, "")
    .replace(/_/g, " ")
    .trim();

  return normalizeFieldName(name);
}




// =========================================================
// QA_SERVICENOW_DOM_DIAGNOSTIC_V1
// LIVE SERVICENOW DOM FIELD DISCOVERY
// =========================================================
//
// This is diagnostic ONLY.
// It does NOT modify Q7/Q13.
// It does NOT modify incident values.
// It does NOT modify ServiceNow.
//
// Purpose:
// Identify the REAL DOM elements containing values for:
//   - configuration item
//   - short description
//   - close notes
//   - work notes
//   - caller
//   - assignment group
//
// This is especially important for CLOSED ServiceNow records,
// where the visible value may be rendered outside the normal
// input/select element.
//

function diagnoseServiceNowFieldDOM() {

  console.log("");
  console.log("=========================================================");
  console.log("QA SERVICENOW LIVE DOM DIAGNOSTIC");
  console.log("=========================================================");

  const targets = [
    "configuration",
    "cmdb",
    "short description",
    "short_description",
    "close notes",
    "close_notes",
    "work notes",
    "work_notes",
    "caller",
    "assignment group",
    "assignment_group"
  ];

  const elements = Array.from(
    document.querySelectorAll(
      "input, textarea, select, [role='textbox'], [role='combobox'], [contenteditable='true']"
    )
  );

  console.log(
    "Total candidate form elements:",
    elements.length
  );

  const results = [];

  for (const el of elements) {

    const id =
      el.id ||
      "";

    const name =
      el.getAttribute?.("name") ||
      "";

    const ariaLabel =
      el.getAttribute?.("aria-label") ||
      "";

    const ariaValueText =
      el.getAttribute?.("aria-valuetext") ||
      "";

    const title =
      el.getAttribute?.("title") ||
      "";

    const placeholder =
      el.getAttribute?.("placeholder") ||
      "";

    const value =
      typeof el.value === "string"
        ? el.value.trim()
        : "";

    const text =
      typeof el.innerText === "string"
        ? el.innerText.trim()
        : "";

    const content =
      typeof el.textContent === "string"
        ? el.textContent.trim()
        : "";

    const searchable = [
      id,
      name,
      ariaLabel,
      ariaValueText,
      title,
      placeholder,
      value,
      text,
      content
    ]
      .join(" ")
      .toLowerCase();

    const matchedTargets =
      targets.filter(
        target =>
          searchable.includes(target)
      );

    if (!matchedTargets.length) {
      continue;
    }

    results.push({
      tag:
        el.tagName || "",

      id,

      name,

      type:
        el.getAttribute?.("type") || "",

      role:
        el.getAttribute?.("role") || "",

      disabled:
        !!el.disabled,

      readOnly:
        !!el.readOnly,

      value,

      text:

        text.length > 300
          ? text.substring(0, 300) + "..."
          : text,

      ariaLabel,

      ariaValueText,

      title,

      placeholder,

      matchedTargets,

      outerHTML:
        typeof el.outerHTML === "string"
          ? el.outerHTML.substring(0, 1000)
          : ""
    });
  }

  console.log("");
  console.log(
    "========== MATCHED SERVICENOW ELEMENTS =========="
  );

  if (!results.length) {

    console.warn(
      "❌ NO STANDARD FORM ELEMENT MATCHED."
    );

    console.warn(
      "The visible ServiceNow values are probably rendered"
    );

    console.warn(
      "inside a custom/read-only presentation element."
    );

  } else {

    console.table(
      results.map(x => ({
        tag: x.tag,
        id: x.id,
        name: x.name,
        type: x.type,
        role: x.role,
        disabled: x.disabled,
        readOnly: x.readOnly,
        value: x.value,
        ariaLabel: x.ariaLabel,
        ariaValueText: x.ariaValueText,
        matchedTargets:
          x.matchedTargets.join(", ")
      }))
    );

    console.log(
      "FULL DOM MATCH DETAILS:",
      results
    );
  }

  // -------------------------------------------------------
  // Search ALL DOM elements, not only form controls.
  // -------------------------------------------------------

  console.log("");
  console.log(
    "========== BROAD DOM SEARCH =========="
  );

  const allElements =
    Array.from(
      document.querySelectorAll("*")
    );

  const broadResults = [];

  for (const el of allElements) {

    const id =
      el.id ||
      "";

    const name =
      el.getAttribute?.("name") ||
      "";

    const ariaLabel =
      el.getAttribute?.("aria-label") ||
      "";

    const ariaValueText =
      el.getAttribute?.("aria-valuetext") ||
      "";

    const title =
      el.getAttribute?.("title") ||
      "";

    const text =
      typeof el.innerText === "string"
        ? el.innerText.trim()
        : "";

    const searchable = [
      id,
      name,
      ariaLabel,
      ariaValueText,
      title
    ]
      .join(" ")
      .toLowerCase();

    const matchedTargets =
      targets.filter(
        target =>
          searchable.includes(target)
      );

    if (!matchedTargets.length) {
      continue;
    }

    // Avoid enormous containers.
    if (text.length > 1500) {
      continue;
    }

    broadResults.push({
      tag:
        el.tagName || "",

      id,

      name,

      role:
        el.getAttribute?.("role") || "",

      ariaLabel,

      ariaValueText,

      title,

      text:
        text.length > 500
          ? text.substring(0, 500) + "..."
          : text,

      matchedTargets,

      outerHTML:
        typeof el.outerHTML === "string"
          ? el.outerHTML.substring(0, 1200)
          : ""
    });
  }

  console.log(
    "Broad DOM matches:",
    broadResults.length
  );

  console.table(
    broadResults.map(x => ({
      tag: x.tag,
      id: x.id,
      name: x.name,
      role: x.role,
      ariaLabel: x.ariaLabel,
      ariaValueText: x.ariaValueText,
      title: x.title,
      text: x.text,
      matchedTargets:
        x.matchedTargets.join(", ")
    }))
  );

  console.log(
    "FULL BROAD DOM DETAILS:",
    broadResults
  );

  // -------------------------------------------------------
  // Search specifically for visible labels.
  // -------------------------------------------------------

  console.log("");
  console.log(
    "========== LABEL / TEXT SEARCH =========="
  );

  const labelKeywords = [
    "Configuration item",
    "Configuration Item",
    "Short description",
    "Short Description",
    "Close notes",
    "Close Notes",
    "Work notes",
    "Work Notes",
    "Caller",
    "Assignment group"
  ];

  const textNodes = [];

  const walker =
    document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT
    );

  let node;

  while (
    (node = walker.nextNode())
  ) {

    const value =
      node.nodeValue?.trim() ||
      "";

    if (!value) {
      continue;
    }

    const lower =
      value.toLowerCase();

    const matched =
      labelKeywords.filter(
        keyword =>
          lower.includes(
            keyword.toLowerCase()
          )
      );

    if (!matched.length) {
      continue;
    }

    const parent =
      node.parentElement;

    textNodes.push({
      text:
        value.substring(0, 500),

      matched,

      parentTag:
        parent?.tagName || "",

      parentId:
        parent?.id || "",

      parentClass:
        parent?.className || "",

      parentHTML:
        parent?.outerHTML
          ?.substring(0, 1500) || ""
    });
  }

  console.log(
    "Label/text matches:",
    textNodes.length
  );

  console.table(
    textNodes.map(x => ({
      text: x.text,
      matched:
        x.matched.join(", "),
      parentTag: x.parentTag,
      parentId: x.parentId,
      parentClass: x.parentClass
    }))
  );

  console.log(
    "FULL LABEL/TEXT DETAILS:",
    textNodes
  );

  console.log("");
  console.log(
    "========================================================="
  );
  console.log(
    "QA SERVICENOW LIVE DOM DIAGNOSTIC COMPLETE"
  );
  console.log(
    "========================================================="
  );
}


// =========================================================
// QA_SERVICENOW_ROBUST_LOOKUP_V1
// =========================================================

// =========================================================
// QA_SERVICENOW_ROBUST_LOOKUP_V1
// =========================================================
//
// Closed ServiceNow records can expose values through:
//   - disabled inputs
//   - readonly inputs
//   - sys_display reference fields
//   - presentation elements
//   - labels / table rows
//   - shadow DOM
//   - same-origin iframes
//
// This code ONLY reads the DOM.
// It never enables or modifies ServiceNow fields.
// =========================================================

function qaServiceNowRoots(root = document, seen = new Set()) {
  if (!root || seen.has(root)) {
    return [];
  }

  seen.add(root);

  const roots = [root];

  let nodes = [];

  try {
    nodes = Array.from(
      root.querySelectorAll
        ? root.querySelectorAll("*")
        : []
    );
  } catch {
    nodes = [];
  }

  for (const node of nodes) {

    if (node.shadowRoot) {
      roots.push(
        ...qaServiceNowRoots(
          node.shadowRoot,
          seen
        )
      );
    }

    if (
      node.tagName === "IFRAME" ||
      node.tagName === "FRAME"
    ) {
      try {
        if (node.contentDocument) {
          roots.push(
            ...qaServiceNowRoots(
              node.contentDocument,
              seen
            )
          );
        }
      } catch {
        // Cross-origin frame. Ignore.
      }
    }
  }

  return roots;
}


function qaServiceNowAll(selector) {
  const results = [];
  const seen = new Set();

  for (
    const root of qaServiceNowRoots()
  ) {

    let matches = [];

    try {
      matches = Array.from(
        root.querySelectorAll(selector)
      );
    } catch {
      matches = [];
    }

    for (const element of matches) {

      if (!seen.has(element)) {
        seen.add(element);
        results.push(element);
      }
    }
  }

  return results;
}


function qaServiceNowElementValue(element) {

  if (!element) {
    return "";
  }

  if (
    typeof element.__qaValue === "string" &&
    element.__qaValue.trim()
  ) {
    return element.__qaValue.trim();
  }

  const candidates = [];

  if (
    typeof element.value === "string" &&
    element.value.trim()
  ) {
    candidates.push(
      element.value.trim()
    );
  }

  for (
    const attribute of [
      "value",
      "aria-valuetext",
      "aria-label",
      "title",
      "data-value",
      "data-display-value"
    ]
  ) {

    const value =
      element.getAttribute?.(
        attribute
      );

    if (
      typeof value === "string" &&
      value.trim()
    ) {
      candidates.push(
        value.trim()
      );
    }
  }

  if (
    typeof element.defaultValue === "string" &&
    element.defaultValue.trim()
  ) {
    candidates.push(
      element.defaultValue.trim()
    );
  }

  if (
    typeof element.innerText === "string" &&
    element.innerText.trim()
  ) {
    candidates.push(
      element.innerText.trim()
    );
  }

  if (
    typeof element.textContent === "string" &&
    element.textContent.trim()
  ) {
    candidates.push(
      element.textContent.trim()
    );
  }

  for (const value of candidates) {

    const clean =
      String(value)
        .replace(/\s+/g, " ")
        .trim();

    if (clean) {
      return clean;
    }
  }

  return "";
}


function qaServiceNowFindDefinition(
  definition
) {

  const selectors =
    Array.isArray(
      definition?.selectors
    )
      ? definition.selectors
      : [];

  // --------------------------------------------------------
  // STEP 1 — Exact selectors across all reachable DOM roots
  // --------------------------------------------------------

  for (
    const selector of selectors
  ) {

    const matches =
      qaServiceNowAll(
        selector
      );

    for (
      const element of matches
    ) {

      const value =
        qaServiceNowElementValue(
          element
        );

      if (value) {
        return {
          element,
          value,
          source: "exact-selector"
        };
      }
    }

    if (matches.length) {
      return {
        element: matches[0],
        value:
          qaServiceNowElementValue(
            matches[0]
          ),
        source: "exact-selector-empty"
      };
    }
  }


  // --------------------------------------------------------
  // STEP 2 — Attribute / ID search
  // --------------------------------------------------------

  const names = {

    configurationItem: [
      "cmdb_ci",
      "configuration_item",
      "configurationitem",
      "configuration item"
    ],

    shortDescription: [
      "short_description",
      "short description"
    ],

    closeNotes: [
      "close_notes",
      "close notes"
    ],

    workNotes: [
      "work_notes",
      "work notes"
    ],

    caller: [
      "caller_id",
      "caller"
    ],

    assignmentGroup: [
      "assignment_group",
      "assignment group"
    ],

    closeCode: [
      "close_code",
      "close code"
    ],

    description: [
      "description"
    ],

    number: [
      "number"
    ],

    state: [
      "state"
    ],

    category: [
      "category"
    ],

    subcategory: [
      "subcategory",
      "sub category"
    ]
  };

  const wanted =
    names[definition.name] ||
    [
      String(
        definition.name || ""
      )
        .replace(
          /([a-z])([A-Z])/g,
          "$1_$2"
        )
        .toLowerCase()
    ];


  const candidates =
    qaServiceNowAll(
      "input, textarea, select, " +
      "[role='textbox'], " +
      "[role='combobox'], " +
      "[contenteditable='true'], " +
      "[data-field], " +
      "[data-field-name], " +
      "[id], " +
      "[name]"
    );


  for (
    const element of candidates
  ) {

    const searchable = [

      element.id || "",

      element.getAttribute?.(
        "name"
      ) || "",

      element.getAttribute?.(
        "data-field"
      ) || "",

      element.getAttribute?.(
        "data-field-name"
      ) || "",

      element.getAttribute?.(
        "aria-label"
      ) || ""

    ]
      .join(" ")
      .toLowerCase();


    const match =
      wanted.some(
        token => {

          const t =
            String(token)
              .toLowerCase();

          return (
            searchable.includes(t)
          );
        }
      );


    if (!match) {
      continue;
    }


    const value =
      qaServiceNowElementValue(
        element
      );


    if (value) {
      return {
        element,
        value,
        source: "attribute-search"
      };
    }
  }


  // --------------------------------------------------------
  // STEP 3 — Label / table row search
  // --------------------------------------------------------

  const labels =
    qaServiceNowAll(
      "label, th, td, " +
      ".label, " +
      "[class*='label']"
    );


  for (
    const label of labels
  ) {

    const labelText =
      String(
        label.innerText ||
        label.textContent ||
        ""
      )
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();


    if (!labelText) {
      continue;
    }


    const matches =
      wanted.some(
        token =>
          labelText.includes(
            String(token)
              .toLowerCase()
          )
      );


    if (!matches) {
      continue;
    }


    const forId =
      label.getAttribute?.(
        "for"
      ) || "";


    if (forId) {

      const targetMatches =
        qaServiceNowAll(
          `[id="${forId.replace(
            /"/g,
            '\\"'
          )}"]`
        );


      for (
        const target of targetMatches
      ) {

        const value =
          qaServiceNowElementValue(
            target
          );

        if (value) {
          return {
            element: target,
            value,
            source: "label-for"
          };
        }
      }
    }


    let container = null;

    try {

      container =
        label.closest(
          "tr, " +
          ".form-group, " +
          ".form-field, " +
          ".sn-form-field, " +
          "[data-field], " +
          "[data-field-name]"
        );

    } catch {
      container = null;
    }


    if (!container) {
      container =
        label.parentElement;
    }


    if (!container) {
      continue;
    }


    const descendants =
      Array.from(
        container.querySelectorAll?.(
          "input, textarea, select, " +
          "[role='textbox'], " +
          "[role='combobox'], " +
          "[contenteditable='true'], " +
          "span, div"
        ) || []
      );


    for (
      const descendant of descendants
    ) {

      const value =
        qaServiceNowElementValue(
          descendant
        );

      if (!value) {
        continue;
      }

      if (
        value.toLowerCase() ===
        labelText
      ) {
        continue;
      }

      return {
        element: descendant,
        value,
        source: "label-container"
      };
    }
  }


  // --------------------------------------------------------
  // STEP 4 — Visible text fallback
  // --------------------------------------------------------

  for (
    const root of qaServiceNowRoots()
  ) {

    const elements =
      Array.from(
        root.querySelectorAll?.(
          "td, span, div"
        ) || []
      );

    for (
      const element of elements
    ) {

      const text =
        String(
          element.innerText ||
          element.textContent ||
          ""
        )
          .replace(/\s+/g, " ")
          .trim();


      if (!text) {
        continue;
      }


      const lower =
        text.toLowerCase();


      const matchedToken =
        wanted.find(
          token =>
            lower.includes(
              String(token)
                .toLowerCase()
            )
        );


      if (!matchedToken) {
        continue;
      }


      // We deliberately do NOT infer arbitrary values
      // from a large page container.
      //
      // Only accept compact field-like text.
      if (
        text.length > 500
      ) {
        continue;
      }


      const parts =
        text.split(/[:]/);


      if (
        parts.length >= 2
      ) {

        const value =
          parts
            .slice(1)
            .join(":")
            .trim();


        if (value) {

          return {
            element,
            value,
            source: "visible-label-text"
          };
        }
      }
    }
  }


  return null;
}

// =========================================
// EXPLICIT SERVICENOW INCIDENT RECOVERY
// =========================================

function recoverKnownServiceNowIncidentFields(fields) {

  // QA SERVICENOW DOM DIAGNOSTIC
  // Diagnostic only. No QA rules are changed.
  diagnoseServiceNowFieldDOM();

  const recovered = [];

  const definitions = [
    {
      name: "number",
      selectors: [
        "#incident\\.number",
        "[id='incident.number']",
        "[name='incident.number']",
      ],
    },

    {
      name: "caller",
      selectors: [
        "#sys_display\\.incident\\.caller_id",
        "[id='sys_display.incident.caller_id']",
        "[id='incident.caller_id']",
        "[name='incident.caller_id']",
      ],
    },

    {
      name: "assignmentGroup",
      selectors: [
        "#sys_display\\.incident\\.assignment_group",
        "[id='sys_display.incident.assignment_group']",
        "[id='incident.assignment_group']",
        "[name='incident.assignment_group']",
      ],
    },

    {
      name: "assignedTo",
      selectors: [
        "#sys_display\\.incident\\.assigned_to",
        "[id='sys_display.incident.assigned_to']",
        "[id='incident.assigned_to']",
        "[name='incident.assigned_to']",
      ],
    },

    {
      name: "state",
      selectors: [
        "#incident\\.state",
        "[id='incident.state']",
        "[name='incident.state']",
      ],
    },

    {
      name: "category",
      selectors: [
        "#incident\\.category",
        "[id='incident.category']",
        "[name='incident.category']",
      ],
    },

    {
      name: "subcategory",
      selectors: [
        "#incident\\.subcategory",
        "[id='incident.subcategory']",
        "[name='incident.subcategory']",
      ],
    },

    {
      name: "configurationItem",
      selectors: [
        "#sys_display\\.incident\\.cmdb_ci",
        "[id='sys_display.incident.cmdb_ci']",
        "[id='incident.cmdb_ci']",
        "[name='incident.cmdb_ci']",
      ],
    },

    {
      name: "shortDescription",
      selectors: [
        "#incident\\.short_description",
        "[id='incident.short_description']",
        "[name='incident.short_description']",
      ],
    },

    {
      name: "description",
      selectors: [
        "#incident\\.description",
        "[id='incident.description']",
        "[name='incident.description']",
      ],
    },

    {
      name: "closeCode",
      selectors: [
        "#incident\\.close_code",
        "[id='incident.close_code']",
        "[name='incident.close_code']",
      ],
    },

    {
      name: "closeNotes",
      selectors: [
        "#incident\\.close_notes",
        "[id='incident.close_notes']",
        "[name='incident.close_notes']",
      ],
    },

    {
      name: "workNotes",
      selectors: [
        "#incident\\.work_notes",
        "[id='incident.work_notes']",
        "[name='incident.work_notes']",
      ],
    },
  ];

  const existingByName = new Map();

  fields.forEach((field) => {
    if (
      field &&
      field.name
    ) {
      existingByName.set(
        field.name,
        field
      );
    }
  });

  for (const definition of definitions) {
    const lookup =
      qaServiceNowFindDefinition(
        definition
      );

    if (!lookup) {
      console.log(
        "SN RECOVERY MISS:",
        definition.name
      );

      continue;
    }

    const element =
      lookup.element;

    const value =
      lookup.value ||
      readServiceNowElementValue(
        element
      );

    console.log(
      "SN RECOVERY LOOKUP:",
      {
        field: definition.name,
        source: lookup.source,
        id: element?.id || "",
        name:
          element?.getAttribute?.(
            "name"
          ) || "",
        value
      }
    );

    console.log(
      "SN RECOVERY CANDIDATE:",
      {
        name: definition.name,
        id: element.id,
        nameAttribute: element.getAttribute?.("name"),
        disabled: !!element.disabled,
        readOnly: !!element.readOnly,
        value,
        valueAttribute:
          element.getAttribute?.("value") || "",
      }
    );

    if (!value) {
      continue;
    }

    const existing =
      existingByName.get(
        definition.name
      );

    /*
     * Explicit incident recovery wins over a generic
     * empty/incorrect representation.
     */
    const recoveredField = {
      name: definition.name,
      id: element.id || "",
      type:
        element.tagName?.toLowerCase() ||
        "input",
      value,
      source:
        "servicenow-explicit-recovery",
      disabled:
        !!element.disabled,
      readOnly:
        !!element.readOnly,
    };

    if (existing) {
      const index =
        fields.indexOf(existing);

      if (index !== -1) {
        fields[index] =
          recoveredField;
      }
    } else {
      fields.push(
        recoveredField
      );
    }

    existingByName.set(
      definition.name,
      recoveredField
    );

    recovered.push(
      recoveredField
    );
  }

  console.log(
    "========================================"
  );


  console.log(
    "========== QA CRITICAL SERVICENOW FIELDS =========="
  );

  for (const fieldName of [
    "number",
    "caller",
    "configurationItem",
    "shortDescription",
    "description",
    "assignmentGroup",
    "closeCode",
    "closeNotes",
    "workNotes",
    "state"
  ]) {

    const field =
      recovered.find(
        item =>
          item?.name === fieldName
      );

    console.log(
      `QA FIELD ${fieldName}:`,
      field?.value || "",
      field || null
    );
  }


  console.log(
    "SERVICENOW EXPLICIT FIELD RECOVERY"
  );

  console.table(
    recovered
  );

  console.log(
    "Recovered fields:",
    recovered.length
  );

  console.log(
    "========================================"
  );

  return fields;
}


// =========================================
// DISCOVER FORM FIELDS
// =========================================

function extractFormFields() {
  const fields = [];

  console.log(
    "========== SERVICE NOW FIELD EXTRACTION =========="
  );

  console.log(
    "Inputs:",
    document.querySelectorAll("input").length
  );

  console.log(
    "Textareas:",
    document.querySelectorAll("textarea").length
  );

  console.log(
    "Selects:",
    document.querySelectorAll("select").length
  );

  console.log(
    "Display Inputs:",
    document.querySelectorAll(
      "input[id^='sys_display']"
    ).length
  );

  // =========================================
  // INPUTS
  // =========================================

  document
    .querySelectorAll("input")
    .forEach((el) => {
      if (!el.id) {
        return;
      }

      const value =
        readServiceNowElementValue(
          el
        );

      if (!value) {
        return;
      }

      let name =
        getServiceNowFieldName(
          el
        );

      if (
        !name ||
        name === el.id
      ) {
        name =
          el.id
            .replace(
              /^sys_display\./,
              ""
            )
            .replace(
              /^[^.]+\./,
              ""
            )
            .replace(
              /_/g,
              " "
            );
      }

      fields.push({
        name,
        id: el.id,
        type: "input",
        value,
        disabled:
          !!el.disabled,
        readOnly:
          !!el.readOnly,
      });
    });


  // =========================================
  // TEXTAREAS
  // =========================================

  document
    .querySelectorAll("textarea")
    .forEach((el) => {
      if (!el.id) {
        return;
      }

      const value =
        readServiceNowElementValue(
          el
        );

      if (!value) {
        return;
      }

      let name =
        getServiceNowFieldName(
          el
        );

      if (
        !name ||
        name === el.id
      ) {
        name =
          el.id
            .replace(
              /^sys_display\./,
              ""
            )
            .replace(
              /^[^.]+\./,
              ""
            )
            .replace(
              /_/g,
              " "
            );
      }

      fields.push({
        name,
        id: el.id,
        type: "textarea",
        value,
        disabled:
          !!el.disabled,
        readOnly:
          !!el.readOnly,
      });
    });


  // =========================================
  // SELECTS
  // =========================================

  document
    .querySelectorAll("select")
    .forEach((el) => {
      const value =
        el.options[
          el.selectedIndex
        ]?.text?.trim() ||
        readServiceNowElementValue(
          el
        );

      if (!value) {
        return;
      }

      let name =
        getServiceNowFieldName(
          el
        );

      if (
        !name ||
        name === el.id
      ) {
        name =
          el.id
            .replace(
              /^sys_display\./,
              ""
            )
            .replace(
              /^[^.]+\./,
              ""
            )
            .replace(
              /_/g,
              " "
            );
      }

      fields.push({
        name,
        id: el.id,
        type: "select",
        value,
        disabled:
          !!el.disabled,
      });
    });


  // =========================================
  // DESCRIPTION
  // =========================================

  const descriptionCandidates = [
    "#incident\\.description",
    "textarea[name='incident.description']",
    "textarea[id='incident.description']",
    "[id='incident.description']",
    ".sn-stream-input textarea",
    ".sn-rte-content",
    ".cke_editable",
    ".CodeMirror-code",
  ];

  for (
    const selector of
    descriptionCandidates
  ) {
    let element = null;

    try {
      element =
        document.querySelector(
          selector
        );
    } catch {
      element = null;
    }

    if (!element) {
      continue;
    }

    const value =
      readServiceNowElementValue(
        element
      );

    if (!value) {
      continue;
    }

    fields.push({
      name: "description",
      id:
        element.id ||
        "incident.description",
      type: "textarea",
      value,
      source:
        "servicenow-description",
      disabled:
        !!element.disabled,
      readOnly:
        !!element.readOnly,
    });

    console.log(
      "DESCRIPTION FOUND:",
      value
    );

    break;
  }


  // =========================================
  // EXPLICIT CLOSED-INCIDENT RECOVERY
  // =========================================

  recoverKnownServiceNowIncidentFields(
    fields
  );


  // =========================================
  // DEDUPLICATE
  // =========================================

  const uniqueMap =
    new Map();

  fields.forEach((field) => {
    if (!field || !field.id) {
      return;
    }

    const key =
      field.id.replace(
        /^sys_display\./,
        ""
      );

    const existing =
      uniqueMap.get(key);

    /*
     * Prefer explicit ServiceNow recovery
     * over generic extraction.
     */
    if (
      field.source ===
      "servicenow-explicit-recovery"
    ) {
      uniqueMap.set(
        key,
        field
      );
      return;
    }

    /*
     * Prefer display fields for reference
     * values.
     */
    if (
      field.id.startsWith(
        "sys_display."
      )
    ) {
      uniqueMap.set(
        key,
        field
      );
      return;
    }

    if (!existing) {
      uniqueMap.set(
        key,
        field
      );
    }
  });

  const unique =
    [
      ...uniqueMap.values(),
    ];

  console.log(
    "========== FINAL SERVICE NOW FIELDS =========="
  );

  console.table(
    unique
  );

  console.log(
    "FIELD COUNT:",
    unique.length
  );

  console.log(
    "========== CRITICAL QA FIELDS =========="
  );

  console.table(
    unique.filter(
      (field) =>
        [
          "configurationItem",
          "shortDescription",
          "description",
          "workNotes",
          "closeNotes",
          "state",
          "assignmentGroup",
        ].includes(
          field.name
        )
    )
  );

  return unique;
}

// =========================================
// UNIVERSAL FIELD NORMALIZER
// =========================================

function normalizeServiceNowFields(fields) {
  const aliases = {
    "requested for": "caller",
    "caller id": "caller",
    caller: "caller",

    "opened (yyyy-mm-dd hh:mm:ss)": "opened",
    opened: "opened",

    "opened by": "openedBy",

    "assignment group": "assignmentGroup",

    "assigned to": "assignedTo",

    "business service": "businessService",

    "configuration item": "configurationItem",

    "category type": "subcategory",

    "sub category": "subcategory",

    subcategory: "subcategory",

    "close code": "closeCode",

    "close notes": "closeNotes",

    "work notes": "workNotes",

    "additional comments": "additionalComments",

    "time zone": "timeZone",

    country: "country",

    location: "location",

    department: "department",

    company: "company",

    priority: "priority",

    impact: "impact",

    urgency: "urgency",

    state: "state",

    number: "number",

    description: "description",

    "short description": "shortDescription",
  };

  return fields.map((field) => {
    const key = field.name.toLowerCase().replace(/\s+/g, " ").trim();

    return {
      ...field,

      originalName: field.name,

      name: aliases[key] || field.name,
    };
  });
}
// =========================================
// BUILD UNIVERSAL RECORD MODEL
// =========================================

function buildRecordModel(parsedRecord) {
  const fields = parsedRecord.extractedFields || [];

  const get = (name) => {
    const field = fields.find((f) => f.name === name);

    return field ? field.value : "";
  };

  return {
    meta: {
      type: parsedRecord.record?.type || "",
      number: get("number"),
      table: parsedRecord.record?.table || "",
      sysId: parsedRecord.record?.sysId || "",
      url: window.location.href,
    },

    people: {
      caller: get("caller"),
      requestedFor: get("requestedFor"),
      openedBy: get("openedBy"),
      assignedTo: get("assignedTo"),
      manager: get("manager"),
    },

    assignment: {
      assignmentGroup: get("assignmentGroup"),
      state: get("state"),
      substate: get("substate"),
    },

    priority: {
      priority: get("priority"),
      impact: get("impact"),
      urgency: get("urgency"),
    },

    business: {
      category: get("category"),
      subcategory: get("subcategory"),
      businessService: get("businessService"),
      configurationItem: get("configurationItem"),
    },

    employee: {
      employeeId: get("employeeId"),
      employeeEmail: get("employeeEmail"),
      employeeType: get("employeeType"),
      department: get("department"),
      location: get("location"),
      country: get("country"),
      timeZone: get("timeZone"),
      address: get("address"),
      cityState: get("cityState"),
      jobTitle: get("jobTitle"),
    },

    content: {
      shortDescription: get("shortDescription"),
      description: get("description"),
      workNotes: get("workNotes"),
      closeNotes: get("closeNotes"),
      additionalComments: get("additionalComments"),
    },

    activity: {
      timeline: [],
      emails: [],
      fieldChanges: [],
    },

    attachments: [],

    rawFields: fields,
  };
}
// =========================================
// PARSE DESCRIPTION FOR HIDDEN FIELDS
// =========================================

function enrichFieldsFromDescription(fields) {
  const description = fields.find((f) => f.name === "description");

  if (!description || !description.value) {
    return fields;
  }

  const text = description.value;

  const patterns = {
    department: /Department\s*:\s*(.+)/i,
    location: /Location\s*:\s*(.+)/i,
    country: /Country\s*:\s*(.+)/i,
    timeZone: /Time\s*Zone\s*:\s*(.+)/i,
    manager: /Manager\s*:\s*(.+)/i,
    employeeEmail: /Employee Email\s*:\s*(.+)/i,
    employeeId: /Employee ID(?: Number)?\s*:\s*(.+)/i,
    employeeType: /Employee Type\s*:\s*(.+)/i,
    jobTitle: /Job Title\s*:\s*(.+)/i,
    address: /Address\s*:\s*(.+)/i,
    cityState: /City,\s*State\s*:\s*(.+)/i,
  };

  Object.entries(patterns).forEach(([name, regex]) => {
    if (fields.some((f) => f.name === name)) {
      return;
    }

    const match = text.match(regex);

    if (!match) {
      return;
    }

    fields.push({
      name,
      value: match[1].trim(),
      source: "description",
    });
  });

  return fields;
}

function getFieldLabel(element) {
  if (!element) return "";

  // 1. Normal label
  let label = document.querySelector(`label[for="${element.id}"]`);

  // 2. ServiceNow field container
  if (!label) {
    label = element.closest(".form-field, .sn-form-field, td, tr")?.querySelector("label");
  }

  // 3. aria-labelledby
  if (!label && element.getAttribute("aria-labelledby")) {
    const id = element.getAttribute("aria-labelledby");

    label = document.getElementById(id);
  }

  // 4. aria-label

  if (!label && element.getAttribute("aria-label")) {
    return normalizeFieldName(element.getAttribute("aria-label"));
  }

  // 5. Placeholder

  if (!label && element.placeholder) {
    return normalizeFieldName(element.placeholder);
  }

  // 6. ServiceNow sys_display.*

  let id = element.id || "";

  id = id
    .replace(/^sys_display\./, "")
    .replace(/^[^.]+\./, "")
    .replace(/_/g, " ");

  if (label) {
    return normalizeFieldName(label.innerText.replace("*", "").trim());
  }

  return normalizeFieldName(id);
}
chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  console.log("MESSAGE:", message);
  console.log("========== RECORD DETECTION ==========");
  console.log(detectRecord());

  switch (message.type) {
    case "PING":
      sendResponse({
        success: true,

        message: "Content Script Active",
      });

      return true;
    case "DISCOVER_FIELDS": {
      const fields = discoverFields();

      console.log("RETURNING:", fields.length);

      sendResponse({
        success: true,

        fields,
      });

      return true;
    }

    case "GET_PAGE_TEXT":
      sendResponse({
        success: true,

        text: getPageText(),
      });

      return true;

    case "GET_INCIDENT_DATA":
    case "DISCOVER_ACTIVITY": {
      discoverActivityStream();

      sendResponse({
        success: true,
      });

      return true;
    }

    case "ANALYZE_PAGE": {
      const record = detectRecord();

      console.log("========== RECORD ==========");
      console.log(record);

      const pageType = detectPageType();

      console.log("========== PAGE TYPE ==========");
      console.log(pageType);
      const genericFields = extractFormFields();
      let normalizedFields = normalizeServiceNowFields(genericFields);

      normalizedFields = enrichFieldsFromDescription(normalizedFields);

      console.log("========== GENERIC FIELDS ==========");
      console.table(genericFields);
      const incident = detectServiceNowIncident();

      const parsedRecord = {
        record,

        incident,

        page: getCurrentPageData(),

        text: getPageText(),

        extractedFields:
          normalizedFields.length > 0 ? normalizedFields : incident ? incident.fields : [],

        fieldCount:
          normalizedFields.length > 0
            ? normalizedFields.length
            : incident
              ? incident.fieldCount
              : 0,
      };
      const recordModel = buildRecordModel(parsedRecord);

      const relatedLists = discoverRelatedLists();

      recordModel.relatedLists = relatedLists;
      console.log("========== RELATED LISTS ==========");
      console.table(
        relatedLists.map((x) => ({
          title: x.title,
          id: x.id,
        }))
      );

      console.log("========== RECORD MODEL ==========");
      console.log(recordModel);
      const context = await buildContext(parsedRecord);

      console.log("========== AI CONTEXT ==========");
      console.log(context);
      console.log("========== TIMELINE ==========");
      console.log(context.timeline);
      console.log("========== WORK NOTES ==========");
      console.log(context.workNotes);
      console.log("========== FIELD CHANGES ==========");
      console.log(context.fieldChanges);

      sendResponse({
        success: true,

        context,
        recordModel,

        parsedRecord,

        incident,

        record,

        page: getCurrentPageData(),

        text: getPageText(),
      });

      return true;
    }

    case "INSERT_WORK_NOTES": {
      console.log("INSERT_WORK_NOTES received");

      const field = findFieldBySelectors([
        "#activity-stream-work_notes-textarea",

        "textarea[aria-label='Work notes']",

        "textarea[placeholder='Work notes']",
      ]);

      if (!field) {
        sendResponse({
          success: false,

          error: "Work Notes field not found",
        });

        return true;
      }

      setFieldValue(
        field,

        message.text || ""
      );

      triggerFieldEvents(field);

      sendResponse({
        success: true,

        message: "Work Notes inserted successfully",
      });

      return true;
    }

    case "INSERT_CLOSE_NOTES": {
      console.log("INSERT_CLOSE_NOTES received");

      const field = findFieldBySelectors([
        "#incident\\.close_notes",

        "textarea[name='incident.close_notes']",

        "textarea[id='incident.close_notes']",
      ]);

      if (!field) {
        sendResponse({
          success: false,

          error: "Close Notes field not found",
        });

        return true;
      }

      setFieldValue(
        field,

        message.text || ""
      );

      triggerFieldEvents(field);

      sendResponse({
        success: true,

        message: "Close Notes inserted successfully",
      });

      return true;
    }
    case "GET_ATTACHMENTS": {
      const attachments = getAttachments();
      const knowledge = getKnowledge();
      const tags = getTags();

      console.log("===== GET_ATTACHMENTS =====");
      console.log({
        attachments,
        knowledge,
        tags,
      });

      sendResponse({
        success: true,
        attachments,
        knowledge,
        tags,
      });

      return true;
    }

    default:
      sendResponse({
        success: false,

        error: "Unknown message",
      });

      return true;
  }
});

console.log("AI Service Desk Copilot V2 Ready");
// =========================================
// DISCOVER RELATED LISTS
// =========================================

function discoverRelatedLists() {
  const relatedLists = [];

  document.querySelectorAll("[id*='REL'], .related_list, .tabs2_section").forEach((el) => {
    const title = (
      el.querySelector(".tabs2_tab")?.innerText ||
      el.querySelector(".list_title")?.innerText ||
      el.querySelector("h2")?.innerText ||
      el.getAttribute("aria-label") ||
      ""
    ).trim();

    if (!title) return;

    relatedLists.push({
      title,

      id: el.id,

      element: el,
    });
  });

  console.log("========== RELATED LISTS ==========");
  console.table(
    relatedLists.map((x) => ({
      title: x.title,
      id: x.id,
    }))
  );

  return relatedLists;
}

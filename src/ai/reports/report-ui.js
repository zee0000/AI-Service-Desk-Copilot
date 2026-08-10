// =========================================
// AI INCIDENT REPORT UI
// =========================================
// Renders the normalized report returned by
// generateIncidentReportAI() into the existing
// Report Center UI.
//
// This module does NOT call the AI.
// It only renders structured report data.
// =========================================

// =========================================
// SAFE HELPERS
// =========================================

function safeString(value, fallback = "Not available") {
  if (
    value === null ||
    value === undefined
  ) {
    return fallback;
  }

  const text = String(value).trim();

  return text || fallback;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
function safeArray(value) {
  return Array.isArray(value)
    ? value
    : [];
}

function getElement(id) {
  return document.getElementById(id);
}

function setText(id, value, fallback = "Not available") {
  const element = getElement(id);

  if (!element) return;

  element.textContent =
    safeString(value, fallback);
}

function setHTML(id, html) {
  const element = getElement(id);

  if (!element) return;

  element.innerHTML = html || "";
}

// =========================================
// CONFIDENCE
// =========================================

function normalizeConfidence(value) {
  const confidence =
    safeString(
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

function confidenceClass(value) {
  return normalizeConfidence(value)
    .toLowerCase()
    .replace("_", "-");
}

function confidenceBadge(value) {
  const confidence =
    normalizeConfidence(value);

  return `
    <span class="report-confidence ${confidenceClass(confidence)}">
      ${escapeHtml(confidence.replace("_", " "))}
    </span>
  `;
}

// =========================================
// STATUS
// =========================================

function normalizeStatus(value) {
  return safeString(
    value,
    "Unknown"
  );
}

function statusClass(value) {
  const status =
    normalizeStatus(value)
      .toLowerCase();

  if (
    status.includes("closed") ||
    status.includes("resolved")
  ) {
    return "resolved";
  }

  if (
    status.includes("progress") ||
    status.includes("investigat")
  ) {
    return "investigating";
  }

  if (
    status.includes("unresolved") ||
    status.includes("open")
  ) {
    return "unresolved";
  }

  return "unknown";
}

// =========================================
// PRIORITY
// =========================================

function priorityClass(value) {
  const priority =
    safeString(value, "")
      .toLowerCase();

  if (
    priority.includes("1") ||
    priority.includes("critical")
  ) {
    return "critical";
  }

  if (
    priority.includes("2") ||
    priority.includes("high")
  ) {
    return "high";
  }

  if (
    priority.includes("3") ||
    priority.includes("moderate") ||
    priority.includes("medium")
  ) {
    return "medium";
  }

  return "low";
}

// =========================================
// LIST RENDERER
// =========================================

function renderList(
  items,
  options = {}
) {
  const values =
    safeArray(items)
      .filter(
        (item) =>
          item !== null &&
          item !== undefined &&
          String(item).trim() !== ""
      );

  if (!values.length) {
    return `
      <div class="report-empty-state">
        ${escapeHtml(
          options.empty ||
          "No information available in the supplied incident evidence."
        )}
      </div>
    `;
  }

  return `
    <ul class="report-bullet-list">
      ${values
        .map(
          (item) => `
            <li>
              ${escapeHtml(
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

// =========================================
// PARAGRAPH RENDERER
// =========================================

function renderParagraph(
  value,
  fallback = "Not available in the supplied incident evidence."
) {
  const text =
    safeString(value, "");

  if (!text) {
    return `
      <div class="report-empty-state">
        ${escapeHtml(fallback)}
      </div>
    `;
  }

  return `
    <div class="report-rich-text">
      ${escapeHtml(text)
        .replace(/\n/g, "<br>")}
    </div>
  `;
}

// =========================================
// INCIDENT DETAILS
// =========================================

function renderIncidentDetails(metadata) {
  const rows = [
    ["Incident Number", metadata.incidentNumber],
    ["Short Description", metadata.shortDescription],
    ["Status", metadata.status],
    ["Priority", metadata.priority],
    ["Impact", metadata.impact],
    ["Urgency", metadata.urgency],
    ["Category", metadata.category],
    ["Subcategory", metadata.subcategory],
    ["Assignment Group", metadata.assignmentGroup],
    ["Assigned To", metadata.assignedTo],
    ["Caller", metadata.caller],
    ["Affected Service", metadata.affectedService],
    ["Configuration Item", metadata.configurationItem],
  ];

  return `
    <div class="report-detail-grid">
      ${rows
        .map(
          ([label, value]) => `
            <div class="report-detail-item">

              <div class="report-detail-label">
                ${escapeHtml(label)}
              </div>

              <div class="report-detail-value">
                ${escapeHtml(
                  safeString(
                    value,
                    "Not available"
                  )
                )}
              </div>

            </div>
          `
        )
        .join("")}
    </div>
  `;
}

// =========================================
// INCIDENT OVERVIEW
// =========================================

function renderIncidentOverview(
  overview
) {
  return `
    <div class="report-overview-grid">

      <div class="report-overview-block">
        <div class="report-mini-title">
          Reported Problem
        </div>

        ${renderParagraph(
          overview?.reportedProblem
        )}
      </div>

      <div class="report-overview-block">
        <div class="report-mini-title">
          Business Impact
        </div>

        ${renderParagraph(
          overview?.businessImpact
        )}
      </div>

      <div class="report-overview-block">
        <div class="report-mini-title">
          Affected Users
        </div>

        ${renderList(
          overview?.affectedUsers
        )}
      </div>

      <div class="report-overview-block">
        <div class="report-mini-title">
          Affected Services
        </div>

        ${renderList(
          overview?.affectedServices
        )}
      </div>

      <div class="report-overview-block report-overview-wide">
        <div class="report-mini-title">
          Current Situation
        </div>

        ${renderParagraph(
          overview?.currentSituation
        )}
      </div>

    </div>
  `;
}

// =========================================
// INVESTIGATION
// =========================================

function renderInvestigation(
  investigation
) {
  return `
    <div class="report-investigation-grid">

      <div class="report-investigation-block">
        <div class="report-mini-title">
          Observed Symptoms
        </div>

        ${renderList(
          investigation?.symptoms
        )}
      </div>

      <div class="report-investigation-block">
        <div class="report-mini-title">
          Troubleshooting Performed
        </div>

        ${renderList(
          investigation?.troubleshootingPerformed
        )}
      </div>

      <div class="report-investigation-block">
        <div class="report-mini-title">
          Technical Findings
        </div>

        ${renderList(
          investigation?.technicalFindings
        )}
      </div>

      <div class="report-investigation-block">
        <div class="report-mini-title">
          Important Events
        </div>

        ${renderList(
          investigation?.importantEvents
        )}
      </div>

    </div>

    <div class="report-analysis-block">

      <div class="report-mini-title">
        Investigation Analysis
      </div>

      ${renderParagraph(
        investigation?.analysis
      )}

    </div>
  `;
}

// =========================================
// TIMELINE
// =========================================

function renderTimeline(
  timeline
) {
  const events =
    safeArray(timeline);

  if (!events.length) {
    return `
      <div class="report-empty-state">
        No meaningful timeline events were identified
        in the supplied incident evidence.
      </div>
    `;
  }

  return events
    .map(
      (item, index) => `
        <div class="report-timeline-item">

          <div class="report-timeline-marker">
            ${index + 1}
          </div>

          <div class="report-timeline-body">

            <div class="report-timeline-date">
              ${escapeHtml(
                safeString(
                  item?.date,
                  "Date not available"
                )
              )}
            </div>

            <div class="report-timeline-event">
              ${escapeHtml(
                safeString(
                  item?.event,
                  "Event not available"
                )
              )}
            </div>

            <div class="report-timeline-source">
              Source:
              ${escapeHtml(
                safeString(
                  item?.source,
                  "Incident evidence"
                )
              )}
            </div>

            <div>
              ${confidenceBadge(
                item?.confidence
              )}
            </div>

          </div>

        </div>
      `
    )
    .join("");
}

// =========================================
// CUSTOMER COMMUNICATION
// =========================================

function renderCommunication(
  communication
) {
  return `
    <div class="report-communication-summary">

      <div class="report-mini-title">
        Communication Summary
      </div>

      ${renderParagraph(
        communication?.summary
      )}

    </div>

    <div class="report-communication-grid">

      <div class="report-communication-block">

        <div class="report-mini-title">
          Key Communications
        </div>

        ${renderList(
          communication?.keyCommunications
        )}

      </div>

      <div class="report-communication-block">

        <div class="report-mini-title">
          Customer Impact
        </div>

        ${renderParagraph(
          communication?.customerImpact
        )}

      </div>

      <div class="report-communication-block">

        <div class="report-mini-title">
          Outstanding Requests
        </div>

        ${renderList(
          communication?.outstandingRequests
        )}

      </div>

    </div>
  `;
}

// =========================================
// ATTACHMENTS
// =========================================

function renderAttachments(
  attachments
) {
  const items =
    safeArray(attachments);

  if (!items.length) {
    return `
      <div class="report-empty-state">
        No attachment intelligence is available
        for this incident.
      </div>
    `;
  }

  return `
    <div class="report-attachment-grid">

      ${items
        .map(
          (item) => `
            <div class="report-attachment-card">

              <div class="report-attachment-top">

                <div>
                  <div class="report-attachment-name">
                    ${escapeHtml(
                      safeString(
                        item?.fileName,
                        "Unknown Attachment"
                      )
                    )}
                  </div>

                  <div class="report-attachment-type">
                    ${escapeHtml(
                      safeString(
                        item?.type,
                        "Unknown type"
                      )
                    )}
                  </div>
                </div>

                ${confidenceBadge(
                  item?.confidence
                )}

              </div>

              <div class="report-attachment-summary">
                ${escapeHtml(
                  safeString(
                    item?.summary,
                    "No attachment summary available."
                  )
                )}
              </div>

              <div class="report-attachment-findings">

                <div class="report-mini-title">
                  Important Findings
                </div>

                ${renderList(
                  item?.importantFindings
                )}

              </div>

              <div class="report-attachment-relevance">

                <div class="report-mini-title">
                  Incident Relevance
                </div>

                ${escapeHtml(
                  safeString(
                    item?.incidentRelevance,
                    "Not established."
                  )
                )}

              </div>

            </div>
          `
        )
        .join("")}

    </div>
  `;
}

// =========================================
// ROOT CAUSE
// =========================================

function renderRootCause(
  rootCause
) {
  return `
    <div class="report-rootcause-grid">

      <div class="report-rootcause-card confirmed">

        <div class="report-rootcause-title">
          ✓ Confirmed Findings
        </div>

        ${renderList(
          rootCause?.confirmed
        )}

      </div>

      <div class="report-rootcause-card likely">

        <div class="report-rootcause-title">
          ◐ Likely Causes
        </div>

        ${renderList(
          rootCause?.likely
        )}

      </div>

      <div class="report-rootcause-card contributing">

        <div class="report-rootcause-title">
          + Contributing Factors
        </div>

        ${renderList(
          rootCause?.contributingFactors
        )}

      </div>

      <div class="report-rootcause-card unknown">

        <div class="report-rootcause-title">
          ? Unknowns
        </div>

        ${renderList(
          rootCause?.unknowns
        )}

      </div>

    </div>

    <div class="report-assessment-block">

      <div class="report-mini-title">
        Overall Root Cause Assessment
      </div>

      ${renderParagraph(
        rootCause?.overallAssessment
      )}

      <div class="report-confidence-wrapper">
        ${confidenceBadge(
          rootCause?.confidence
        )}
      </div>

    </div>
  `;
}

// =========================================
// RESOLUTION
// =========================================

function renderResolution(
  resolution
) {
  return `
    <div class="report-resolution-grid">

      <div class="report-resolution-block">

        <div class="report-mini-title">
          Resolution Summary
        </div>

        ${renderParagraph(
          resolution?.summary
        )}

      </div>

      <div class="report-resolution-block">

        <div class="report-mini-title">
          Actions Actually Performed
        </div>

        ${renderList(
          resolution?.actionsPerformed
        )}

      </div>

      <div class="report-resolution-block">

        <div class="report-mini-title">
          Verification
        </div>

        ${renderParagraph(
          resolution?.verification
        )}

      </div>

      <div class="report-resolution-block">

        <div class="report-mini-title">
          Customer Confirmation
        </div>

        ${renderParagraph(
          resolution?.customerConfirmation
        )}

      </div>

      <div class="report-resolution-block">

        <div class="report-mini-title">
          Remaining Risk
        </div>

        ${renderParagraph(
          resolution?.remainingRisk
        )}

      </div>

    </div>

    <div class="report-confidence-wrapper">
      ${confidenceBadge(
        resolution?.confidence
      )}
    </div>
  `;
}

// =========================================
// OUTSTANDING ACTIONS
// =========================================

function renderOutstandingActions(
  actions
) {
  const items =
    safeArray(actions);

  if (!items.length) {
    return `
      <div class="report-no-risk">
        ✓ No outstanding actions were identified
        in the supplied evidence.
      </div>
    `;
  }

  return `
    <div class="report-actions-list">

      ${items
        .map(
          (item) => `
            <div class="report-action-card">

              <div class="report-action-main">

                <div class="report-action-title">
                  ${escapeHtml(
                    safeString(
                      item?.action,
                      "Action not specified"
                    )
                  )}
                </div>

                <div class="report-action-reason">
                  ${escapeHtml(
                    safeString(
                      item?.reason,
                      "Reason not specified"
                    )
                  )}
                </div>

              </div>

              <div class="report-action-priority ${priorityClass(
                item?.priority
              )}">
                ${escapeHtml(
                  safeString(
                    item?.priority,
                    "Normal"
                  )
                )}
              </div>

            </div>
          `
        )
        .join("")}

    </div>
  `;
}

// =========================================
// EVIDENCE MATRIX
// =========================================

function renderEvidence(
  evidence
) {
  const items =
    safeArray(evidence);

  if (!items.length) {
    return `
      <div class="report-empty-state">
        No evidence matrix entries were returned.
      </div>
    `;
  }

  return `
    <div class="report-evidence-list">

      ${items
        .map(
          (item) => `
            <div class="report-evidence-card">

              <div class="report-evidence-header">

                <div class="report-evidence-finding">
                  ${escapeHtml(
                    safeString(
                      item?.finding,
                      "Finding not specified"
                    )
                  )}
                </div>

                ${confidenceBadge(
                  item?.confidence
                )}

              </div>

              <div class="report-evidence-sources">

                ${safeArray(
                  item?.evidenceSources
                )
                  .map(
                    (source) => `
                      <span class="report-source-badge">
                        ${escapeHtml(
                          source
                        )}
                      </span>
                    `
                  )
                  .join("")}

              </div>

              <div class="report-evidence-text">
                ${escapeHtml(
                  safeString(
                    item?.evidence,
                    "Supporting evidence not specified."
                  )
                )}
              </div>

            </div>
          `
        )
        .join("")}

    </div>
  `;
}

// =========================================
// AI ASSESSMENT
// =========================================

function renderAssessment(
  report
) {
  const rootCause =
    report?.rootCause || {};

  const status =
    report?.statusAssessment || {};

  return `
    <div class="report-final-assessment">

      <div class="report-final-assessment-main">

        <div class="report-mini-title">
          Professional Assessment
        </div>

        <div class="report-assessment-text">
          ${escapeHtml(
            safeString(
              rootCause?.overallAssessment ||
              status?.reason,
              "No additional AI assessment is available."
            )
          ).replace(
            /\n/g,
            "<br>"
          )}
        </div>

      </div>

      <div class="report-final-assessment-meta">

        <div class="report-assessment-label">
          Assessment Confidence
        </div>

        ${confidenceBadge(
          status?.confidence
        )}

      </div>

    </div>
  `;
}

// =========================================
// REPORT META
// =========================================

function updateReportMeta(
  metadata
) {
  const parts = [];

  if (metadata?.incidentNumber) {
    parts.push(
      metadata.incidentNumber
    );
  }

  if (metadata?.shortDescription) {
    parts.push(
      metadata.shortDescription
    );
  }

  const meta =
    parts.join(" • ");

  setText(
    "reportResultMeta",
    meta,
    "AI-generated evidence-based incident investigation"
  );
}

// =========================================
// SHOW REPORT
// =========================================

export function showReportResult() {
  const result =
    getElement("reportResult");

  if (!result) return;

  result.classList.remove("hidden");
}

// =========================================
// HIDE REPORT
// =========================================

export function hideReportResult() {
  const result =
    getElement("reportResult");

  if (!result) return;

  result.classList.add("hidden");
}

// =========================================
// RENDER COMPLETE REPORT
// =========================================

export function renderIncidentReport(
  report
) {
  if (!report) {
    throw new Error(
      "Cannot render an empty incident report."
    );
  }

  const metadata =
    report?.metadata || {};

  const overview =
    report?.incidentOverview || {};

  const status =
    report?.statusAssessment || {};

  const investigation =
    report?.investigation || {};

  const communication =
    report?.customerCommunication || {};

  const rootCause =
    report?.rootCause || {};

  const resolution =
    report?.resolutionAnalysis || {};

  // ---------------------------------------
  // Main sections
  // ---------------------------------------

  setHTML(
    "reportExecutiveSummary",
    renderParagraph(
      report?.executiveSummary,
      "No executive summary was returned."
    )
  );

  // ---------------------------------------
  // Status cards
  // ---------------------------------------

  const statusElement =
    getElement("reportStatus");

  if (statusElement) {
    statusElement.textContent =
      safeString(
        status?.status ||
        metadata?.status,
        "Unknown"
      );

    statusElement.className =
      `report-status-value ${statusClass(
        status?.status ||
        metadata?.status
      )}`;
  }

  const priorityElement =
    getElement("reportPriority");

  if (priorityElement) {
    priorityElement.textContent =
      safeString(
        metadata?.priority,
        "Unknown"
      );

    priorityElement.className =
      `report-status-value ${priorityClass(
        metadata?.priority
      )}`;
  }

  setText(
    "reportImpact",
    metadata?.impact,
    "Unknown"
  );

  const confidenceElement =
    getElement("reportConfidence");

  if (confidenceElement) {
    const confidence =
      normalizeConfidence(
        status?.confidence
      );

    confidenceElement.innerHTML =
      confidenceBadge(
        confidence
      );
  }

  // ---------------------------------------
  // Incident overview
  // ---------------------------------------

  setHTML(
    "reportIncidentOverview",
    `
      ${renderIncidentDetails(
        metadata
      )}

      ${renderIncidentOverview(
        overview
      )}
    `
  );

  // ---------------------------------------
  // Investigation
  // ---------------------------------------

  setHTML(
    "reportInvestigation",
    renderInvestigation(
      investigation
    )
  );

  // ---------------------------------------
  // Timeline
  // ---------------------------------------

  setHTML(
    "reportTimeline",
    renderTimeline(
      report?.timeline
    )
  );

  // ---------------------------------------
  // Communication
  // ---------------------------------------

  setHTML(
    "reportCommunication",
    renderCommunication(
      communication
    )
  );

  // ---------------------------------------
  // Attachments
  // ---------------------------------------

  setHTML(
    "reportAttachments",
    renderAttachments(
      report?.attachmentIntelligence
    )
  );

  // ---------------------------------------
  // Root cause
  // ---------------------------------------

  setHTML(
    "reportRootCause",
    renderRootCause(
      rootCause
    )
  );

  // ---------------------------------------
  // Resolution
  // ---------------------------------------

  setHTML(
    "reportResolution",
    renderResolution(
      resolution
    )
  );

  // ---------------------------------------
  // Outstanding actions
  // ---------------------------------------

  setHTML(
    "reportOutstandingActions",
    renderOutstandingActions(
      report?.outstandingActions
    )
  );

  // ---------------------------------------
  // Evidence
  // ---------------------------------------

  setHTML(
    "reportEvidence",
    renderEvidence(
      report?.evidenceMatrix
    )
  );

  // ---------------------------------------
  // AI assessment
  // ---------------------------------------

  setHTML(
    "reportAssessment",
    renderAssessment(
      report
    )
  );

  // ---------------------------------------
  // Meta
  // ---------------------------------------

  updateReportMeta(
    metadata
  );

  // ---------------------------------------
  // Display
  // ---------------------------------------

  showReportResult();

  // ---------------------------------------
  // Scroll report into view
  // ---------------------------------------

  const result =
    getElement("reportResult");

  result?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });

  return report;
}

// =========================================
// EXPORT DEFAULT
// =========================================

export default {
  renderIncidentReport,
  showReportResult,
  hideReportResult,
};
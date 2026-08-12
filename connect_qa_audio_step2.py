from pathlib import Path
import re

ROOT = Path("src")
SIDE_PANEL = ROOT / "sidepanel" / "sidepanel.js"

if not SIDE_PANEL.exists():
    raise SystemExit(f"ERROR: {SIDE_PANEL} not found")

text = SIDE_PANEL.read_text(encoding="utf-8")

# =========================================================
# 1. ADD QA AUDIO IMPORT
# =========================================================

import_line = 'import { analyzeQAAudio } from "../ai/qa/qa-audio.js";'

if import_line not in text:
    lines = text.splitlines()

    # Find the first import statement and insert immediately before it.
    first_import = next(
        (i for i, line in enumerate(lines) if line.strip().startswith("import ")),
        None
    )

    if first_import is None:
        raise SystemExit(
            "ERROR: Could not find an import section in sidepanel.js"
        )

    lines.insert(first_import, import_line)
    text = "\n".join(lines) + ("\n" if text.endswith("\n") else "")

# =========================================================
# 2. ADD QA AUDIO RESULT STATE
# =========================================================

state_marker = "let selectedQAAudioFile = null;"

state_block = r'''
let selectedQAAudioFile = null;

// Latest audio-analysis result.
// Step 2 stores the result here so Step 3 can feed it into
// the existing Q1-Q17 QA engine.
let currentQAAudioAnalysis = null;

// Latest incident context used during QA analysis.
let currentQAIncidentContext = null;
'''

if state_marker not in text:
    raise SystemExit(
        "ERROR: selectedQAAudioFile declaration was not found."
    )

if "let currentQAAudioAnalysis = null;" not in text:
    text = text.replace(
        state_marker,
        state_block.strip(),
        1
    )

# =========================================================
# 3. ADD INCIDENT CONTEXT HELPER
# =========================================================

helper_marker = "function formatQAAudioFileSize(bytes) {"

helper = r'''
function getCurrentQAIncidentContext() {
  // Try the most reliable existing incident context locations
  // used by the extension.

  const candidates = [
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
      return candidate;
    }
  }

  return {};
}

// ---------------------------------------------------------
// BUILD SAFE QA INCIDENT CONTEXT
// ---------------------------------------------------------
// Do not send unrelated browser/window state to the AI.
// Preserve the evidence already collected by the extension.

function buildQAIncidentContext() {
  const context = getCurrentQAIncidentContext();

  return {
    fields: context?.fields || {},
    incident: context?.incident || {},
    metadata: context?.metadata || {},

    timeline: context?.timeline || [],
    workNotes:
      context?.workNotes ||
      window.currentWorkNotes ||
      [],

    communications:
      context?.communications ||
      context?.emails ||
      window.currentEmails ||
      [],

    fieldChanges:
      context?.fieldChanges ||
      window.currentFieldChanges ||
      [],

    knowledge:
      context?.knowledge ||
      window.currentKnowledge ||
      [],

    attachments:
      context?.attachments ||
      [],

    currentPage:
      context?.currentPage ||
      context?.url ||
      "",

    // Keep the raw context available for future QA mapping,
    // but do not add unrelated browser objects.
    source: "AI Service Desk Copilot",
  };
}
'''

if "function buildQAIncidentContext()" not in text:
    if helper_marker not in text:
        raise SystemExit(
            "ERROR: Could not find QA audio helper insertion point."
        )

    text = text.replace(
        helper_marker,
        helper.strip() + "\n\n\n" + helper_marker,
        1
    )

# =========================================================
# 4. ADD STEP 2 ANALYSIS FUNCTION
# =========================================================

function_marker = "function updateQAAudioUI() {"

analysis_function = r'''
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
'''

if "async function runQAAudioAnalysis()" not in text:
    if function_marker not in text:
        raise SystemExit(
            "ERROR: Could not find updateQAAudioUI()."
        )

    text = text.replace(
        function_marker,
        analysis_function.strip() + "\n\n\n" + function_marker,
        1
    )

# =========================================================
# 5. REPLACE PLACEHOLDER GENERATE BUTTON LOGIC
# =========================================================

old_start = text.find(
    '  generate.addEventListener("click", () => {'
)

if old_start == -1:
    raise SystemExit(
        'ERROR: Existing QA generate click handler was not found.'
    )

# Find the end of this event listener.
# The existing block ends at the first "  });" after the handler.
search_pos = old_start
depth = 0
end_pos = None

# We use a conservative brace scanner that understands strings
# sufficiently for this known block.
brace_depth = 0
started = False
in_single = False
in_double = False
in_template = False
escaped = False

for i in range(old_start, len(text)):
    ch = text[i]

    if escaped:
        escaped = False
        continue

    if ch == "\\":
        escaped = True
        continue

    if not in_double and not in_template and ch == "'":
        in_single = not in_single
        continue

    if not in_single and not in_template and ch == '"':
        in_double = not in_double
        continue

    if not in_single and not in_double and ch == "`":
        in_template = not in_template
        continue

    if in_single or in_double or in_template:
        continue

    if ch == "{":
        brace_depth += 1
        started = True

    elif ch == "}":
        brace_depth -= 1

        if started and brace_depth == 0:
            # Find the semicolon ending the event listener.
            semicolon = text.find(");", i)

            if semicolon == -1:
                raise SystemExit(
                    "ERROR: Could not determine end of QA click handler."
                )

            end_pos = semicolon + 2
            break

if end_pos is None:
    raise SystemExit(
        "ERROR: Could not safely locate QA click handler end."
    )

new_handler = r'''  generate.addEventListener("click", async () => {
    if (!selectedQAAudioFile) {
      alert(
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
      const analysis =
        await runQAAudioAnalysis();

      if (status) {
        status.textContent =
          "Audio analysis completed successfully. QA scoring will be connected in the next step.";
      }

      console.log(
        "QA Step 2 result:",
        analysis
      );

      // Store the combined evidence for Step 3.
      window.currentQAAudioAnalysis =
        analysis.audio;

      window.currentQAIncidentContext =
        analysis.incident;

      // The result toolbar remains hidden for now.
      // Step 3 will populate the actual Q1-Q17 report.
      if (result) {
        result.classList.add("hidden");
      }

      alert(
        "Audio analysis completed successfully. Step 3 will now connect this evidence to the Q1-Q17 QA engine."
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

      alert(
        `QA audio analysis failed:\n\n${error?.message || error}`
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
  });'''

text = (
    text[:old_start]
    + new_handler
    + text[end_pos:]
)

# =========================================================
# 6. RESET QA ANALYSIS WHEN AUDIO IS REMOVED
# =========================================================

old_reset = r'''function resetQAAudio() {
  selectedQAAudioFile = null;'''

new_reset = r'''function resetQAAudio() {
  selectedQAAudioFile = null;

  currentQAAudioAnalysis = null;
  currentQAIncidentContext = null;

  window.currentQAAudioAnalysis = null;
  window.currentQAIncidentContext = null;'''

if old_reset in text:
    text = text.replace(
        old_reset,
        new_reset,
        1
    )

# =========================================================
# 7. WRITE FILE
# =========================================================

SIDE_PANEL.write_text(
    text.rstrip() + "\n",
    encoding="utf-8"
)

print("========================================")
print("STEP 2 COMPLETE")
print("========================================")
print()
print("Modified:")
print("  src/sidepanel/sidepanel.js")
print()
print("Connected:")
print("  Generate QA Report")
print("        ↓")
print("  current incident context")
print("        ↓")
print("  uploaded audio")
print("        ↓")
print("  qa-audio.js")
print("        ↓")
print("  Gemini 2.5 Flash Lite")
print()
print("Stored results:")
print("  window.currentQAAudioAnalysis")
print("  window.currentQAIncidentContext")
print()
print("Q1-Q17 scoring is NOT connected yet.")
print("Existing Incident AI / Chatbot / Reports were not intentionally modified.")

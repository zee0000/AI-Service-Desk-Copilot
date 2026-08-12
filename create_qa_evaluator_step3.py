from pathlib import Path

ROOT = Path("src")
QA_DIR = ROOT / "ai" / "qa"
SIDE_PANEL = ROOT / "sidepanel" / "sidepanel.js"

QA_DIR.mkdir(parents=True, exist_ok=True)

EVALUATOR = QA_DIR / "qa-evaluator.js"

# =========================================================
# CREATE QA EVALUATOR
# =========================================================

content = r'''// =========================================================
// AI CALL QA — EVALUATION ENGINE
// =========================================================
// Step 3
//
// Audio analysis
//      +
// Incident evidence
//      +
// KB / Tags / Assignment Group
//      +
// QA rules
//      ↓
// Gemini 2.5 Flash Lite
//      ↓
// Q1-Q17 structured evaluation
//
// This module is intentionally separate from the existing
// Incident AI and Chatbot engines.
// =========================================================

"use strict";

import {
  QA_RESULTS,
  QA_CRITERIA,
  VIDEO_VERIFICATION_TRIGGERS,
  buildQAContext,
  buildQAEvaluationPrompt,
  normalizeQAResult,
  calculateQAScore,
} from "./qa-engine.js";

const QA_MODEL =
  "google/gemini-2.5-flash-lite";

const OPENROUTER_URL =
  "https://openrouter.ai/api/v1/chat/completions";

// =========================================================
// OPENROUTER SETTINGS
// =========================================================

async function getSettings() {
  const settings =
    await chrome.storage.local.get([
      "openRouterApiKey",
    ]);

  if (!settings?.openRouterApiKey) {
    throw new Error(
      "OpenRouter API Key is missing. Configure it in Settings."
    );
  }

  return {
    apiKey: settings.openRouterApiKey,
  };
}

// =========================================================
// SAFE JSON CLEANUP
// =========================================================

function cleanJSON(value) {
  let result = String(value || "").trim();

  result = result
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const start =
    result.indexOf("{");

  const end =
    result.lastIndexOf("}");

  if (start >= 0 && end >= start) {
    result =
      result.substring(
        start,
        end + 1
      );
  }

  return result;
}

// =========================================================
// EXTRA QA RULES
// =========================================================

const QA_BUSINESS_RULES = `
=========================================================
QA BUSINESS RULES
=========================================================

Q1 — EVALUATION TYPE

Determine the interaction type from the incident/context
when available.

Possible values:

Call
Email Ticket
Chat

Do not invent the type.

---------------------------------------------------------

Q2 — AGENT NAME

Use the agent/assigned-to information from the incident.

Do not infer an agent name from unrelated text.

---------------------------------------------------------

Q3 — REGION

Use the region supplied by the incident/context.

Expected values may include:

PK
IN
CR

Do not invent a region.

---------------------------------------------------------

Q4 — CALL REFERENCE

For a call evaluation, use the supplied audio/file reference
when available.

If a reliable reference cannot be identified, return
UNDETERMINED.

Do not invent a reference number.

---------------------------------------------------------

Q5 — TICKET NUMBER

Use the incident number.

If no ticket/interaction number exists, return N/A according
to the QA form rule.

---------------------------------------------------------

Q6 — CALL OPENING

Determine whether the agent used an appropriate opening.

The expected opening is based on the QA form:

"Thank you for contacting/calling customer care."

Do not require exact word-for-word matching if the wording
is clearly equivalent and professionally appropriate.

---------------------------------------------------------

Q7 — DOCUMENTATION

Evaluate the incident together with the call.

Check whether the ticket contains appropriate:

- user/caller
- short description
- detailed description
- category
- category type/subcategory where available
- configuration item
- work notes
- relevant documentation

Do not mark NO merely because an optional field is absent.

Judge against the evidence available for the incident.

---------------------------------------------------------

Q8 — CORRECT RESOLUTION

This is a critical rule.

A correct resolution does NOT always mean that the first agent
personally fixed the issue.

A YES may be appropriate when the agent:

- correctly resolved the issue;
- correctly diagnosed the issue;
- correctly performed the required troubleshooting;
- correctly transferred/escalated the issue;
- routed the issue to the appropriate next team;
- provided the appropriate next action;
- correctly followed a relevant KB procedure.

If escalation/transfer was necessary and the agent correctly
handled it, that can constitute a correct resolution.

Use the attached KB when available.

Evaluate whether the KB actually supports the action taken.

Do NOT reject a resolution merely because the KB title differs
from the incident wording.

Compare:

- customer's actual problem;
- actions performed;
- technical outcome;
- escalation/transfer;
- KB instructions;
- incident notes.

A KB is relevant when its actual instructions/content support
the action or resolution performed during the interaction.

---------------------------------------------------------

Q9 — PROFESSIONAL HANDLING

Evaluate actual conversational behavior.

Check:

- politeness;
- listening;
- interruptions;
- clarity;
- respect;
- customer handling;
- appropriate hold procedure;
- remote-session privacy instruction;
- professional communication.

IMPORTANT:

Do NOT classify the agent as rude merely because:

- voice pitch is high;
- voice is loud;
- voice is energetic;
- voice is fast;
- accent is strong;
- speaking style is expressive.

Voice characteristics alone are NOT evidence of poor
professionalism.

Use actual words and interaction behavior.

---------------------------------------------------------

Q10 — FURTHER ASSISTANCE

Determine whether the agent offered further assistance.

Equivalent professional wording is acceptable.

---------------------------------------------------------

Q11 — CALL CLOSING

Determine whether the agent used an appropriate closing.

Expected QA wording:

"Thank you for contacting customer care."

Equivalent professional closing wording may be accepted
when it clearly satisfies the intent.

---------------------------------------------------------

Q12 — KB ATTACHED

This question primarily asks whether a KB article was attached
to the incident.

YES = KB is attached.

NO = no KB is attached.

N/A only when the interaction type/rules make this question
not applicable.

IMPORTANT:

Do not mark Q12 NO merely because the attached KB appears
irrelevant.

KB relevance is separately considered when evaluating Q8
and feedback.

---------------------------------------------------------

Q13 — TAGS

Tags are conditional.

Possible tags from the QA form include:

- SS Resolved
- AD Resolved
- No CI Available
- Unable To Transfer NC L2

Do NOT assume every incident requires a tag.

If the incident type/process does not require a tag,
return N/A.

If a tag is required, verify whether the appropriate tag
was actually attached.

Do not invent a tag requirement.

---------------------------------------------------------

Q14 — ASSIGNMENT GROUP

If the assignment group is Service Desk:

N/A

For non-Service Desk handling:

verify whether the incident was routed to the correct
assignment group based on the issue and available evidence.

Do not mark YES/NO without evidence.

---------------------------------------------------------

Q15 — VIDEO VERIFICATION

Video verification is mandatory before:

1. AD password reset
2. MFA reset through Azure portal
3. Providing sysadmin password

First determine whether one of these actions actually occurred
or was requested.

If none occurred:

N/A

If one occurred:

YES only when evidence shows video verification was performed.

NO when the required verification was not performed.

Do not infer video verification simply because a password reset
occurred.

---------------------------------------------------------

Q16 — CUSTOMER RECOMMENDATION SCORE

Use a 1-10 score.

Use professional judgment based on the complete interaction.

Guidance:

1-3 = very poor experience
4-5 = poor/below expectations
6 = acceptable but with notable weaknesses
7 = good/average positive experience
8 = very good
9 = excellent
10 = exceptional

Do not automatically give 10 to a technically correct call.

Consider the complete customer experience.

---------------------------------------------------------

Q17 — FEEDBACK

Provide useful human-readable feedback.

Separate:

- strengths
- coaching opportunities
- OTIs
- remarks

Feedback must be evidence-based.

Do not criticize voice pitch, accent, volume, or speaking style
unless actual behavior supports a customer-service concern.

=========================================================
EVIDENCE RULE
=========================================================

Every YES/NO decision must include concise evidence.

If evidence is insufficient:

use UNABLE_TO_DETERMINE instead of inventing facts.

=========================================================
`;


// =========================================================
// BUILD FINAL PROMPT
// =========================================================

function buildFinalQAPrompt({
  context,
  audioAnalysis,
}) {
  const basePrompt =
    buildQAEvaluationPrompt(
      context
    );

  return `
You are the final QA evaluator for an enterprise IT Service Desk.

You must evaluate the supplied interaction according to the
company QA Evaluation Form and the business rules below.

${QA_BUSINESS_RULES}

=========================================================
INCIDENT / QA CONTEXT
=========================================================

${JSON.stringify(
  context,
  null,
  2
)}

=========================================================
CALL AUDIO ANALYSIS
=========================================================

${JSON.stringify(
  audioAnalysis || {},
  null,
  2
)}

=========================================================
EXISTING QA ENGINE INSTRUCTIONS
=========================================================

${basePrompt}

=========================================================
OUTPUT REQUIREMENT
=========================================================

Return ONLY valid JSON.

Use this structure:

{
  "q1": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q2": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q3": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q4": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q5": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q6": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q7": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q8": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q9": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q10": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q11": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q12": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q13": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q14": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q15": {
    "answer": "",
    "evidence": "",
    "confidence": ""
  },

  "q16": {
    "answer": 0,
    "evidence": "",
    "confidence": ""
  },

  "q17": {
    "strengths": [],
    "coaching": [],
    "otis": [],
    "remarks": ""
  },

  "overall": {
    "score": 0,
    "maxScore": 0,
    "percentage": 0,
    "rating": "",
    "summary": ""
  }
}

Allowed binary answers:

YES
NO
N/A
UNABLE_TO_DETERMINE

Do not use other values for binary questions.

For Q16 use an integer from 1 to 10.

Do not include Markdown.
Do not include commentary outside JSON.
`;
}

// =========================================================
// NORMALIZE ANSWERS
// =========================================================

function normalizeAnswer(value) {
  const answer =
    String(value || "")
      .trim()
      .toUpperCase();

  if (
    answer === "YES" ||
    answer === "NO" ||
    answer === "N/A" ||
    answer === "UNABLE_TO_DETERMINE"
  ) {
    return answer;
  }

  return QA_RESULTS.UNDETERMINED;
}

// =========================================================
// EVALUATE QA
// =========================================================

export async function evaluateQA({
  incidentContext = {},
  audioAnalysis = {},
} = {}) {
  if (!audioAnalysis) {
    throw new Error(
      "Audio analysis is required before QA evaluation."
    );
  }

  console.log(
    "========================================"
  );

  console.log(
    "QA STEP 3 — FINAL EVALUATION"
  );

  console.log(
    "Incident Context:",
    incidentContext
  );

  console.log(
    "Audio Analysis:",
    audioAnalysis
  );

  console.log(
    "========================================"
  );

  // Use the existing QA engine's context builder.
  const qaContext =
    buildQAContext({
      incident:
        incidentContext?.incident ||
        incidentContext,

      fields:
        incidentContext?.fields ||
        {},

      metadata:
        incidentContext?.metadata ||
        {},

      timeline:
        incidentContext?.timeline ||
        [],

      workNotes:
        incidentContext?.workNotes ||
        [],

      communications:
        incidentContext?.communications ||
        [],

      fieldChanges:
        incidentContext?.fieldChanges ||
        [],

      knowledge:
        incidentContext?.knowledge ||
        [],

      attachments:
        incidentContext?.attachments ||
        [],

      audio: {
        fileName:
          audioAnalysis?.fileName ||
          "",

        referenceNumber:
          audioAnalysis?.callReference ||
          "",

        callReference:
          audioAnalysis?.callReference ||
          "",
      },

      transcript:
        audioAnalysis?.transcript ||
        "",
    });

  const prompt =
    buildFinalQAPrompt({
      context: qaContext,
      audioAnalysis,
    });

  const {
    apiKey,
  } = await getSettings();

  const response =
    await fetch(
      OPENROUTER_URL,
      {
        method: "POST",

        headers: {
          Authorization:
            `Bearer ${apiKey}`,

          "Content-Type":
            "application/json",

          "HTTP-Referer":
            "https://github.com",

          "X-Title":
            "AI Service Desk Copilot - QA",
        },

        body: JSON.stringify({
          model:
            QA_MODEL,

          temperature:
            0.1,

          max_tokens:
            10000,

          messages: [
            {
              role: "system",
              content:
                "You are an enterprise IT Service Desk QA evaluator. Use only supplied evidence. Never fabricate evidence."
            },

            {
              role: "user",
              content:
                prompt,
            },
          ],
        }),
      }
    );

  const json =
    await response.json();

  if (!response.ok) {
    throw new Error(
      json?.error?.message ||
      json?.message ||
      `QA evaluation failed (${response.status}).`
    );
  }

  const raw =
    json?.choices?.[0]?.message?.content ||
    "";

  if (!raw) {
    throw new Error(
      "QA evaluation returned an empty response."
    );
  }

  let parsed;

  try {
    parsed =
      JSON.parse(
        cleanJSON(raw)
      );
  } catch (error) {
    console.error(
      "QA JSON parsing failed:",
      raw
    );

    throw new Error(
      "Gemini returned an invalid QA JSON response."
    );
  }

  // Normalize through the existing QA engine.
  const normalized =
    normalizeQAResult(
      parsed,
      {
        context: qaContext,
        audioAnalysis,
      }
    );

  // Safety normalization for Q1-Q16.
  for (
    let i = 1;
    i <= 15;
    i++
  ) {
    const key =
      `q${i}`;

    if (
      normalized[key] &&
      typeof normalized[key] === "object"
    ) {
      normalized[key].answer =
        normalizeAnswer(
          normalized[key].answer
        );
    }
  }

  // Q16 is always 1-10.
  if (normalized.q16) {
    let score =
      Number(
        normalized.q16.answer
      );

    if (!Number.isFinite(score)) {
      score = 7;
    }

    score =
      Math.max(
        1,
        Math.min(
          10,
          Math.round(score)
        )
      );

    normalized.q16.answer =
      score;
  }

  normalized.overall =
    calculateQAScore(
      normalized
    );

  normalized.meta = {
    model:
      QA_MODEL,

    version:
      "3.0",

    evaluatedAt:
      new Date().toISOString(),

    evidenceSources: [
      "incident",
      "audio",
      "workNotes",
      "timeline",
      "communications",
      "knowledge",
      "attachments",
      "fieldChanges",
    ],
  };

  console.log(
    "========================================"
  );

  console.log(
    "QA FINAL RESULT"
  );

  console.log(
    normalized
  );

  console.log(
    "========================================"
  );

  return normalized;
}

export function getQAEvaluatorModel() {
  return QA_MODEL;
}

export function getQACriteriaForEvaluation() {
  return QA_CRITERIA.map(
    criterion => ({
      ...criterion,
    })
  );
}

export function getVideoVerificationTriggers() {
  return VIDEO_VERIFICATION_TRIGGERS.map(
    trigger => ({
      ...trigger,
      patterns: [],
    })
  );
}
'''

EVALUATOR.write_text(content, encoding="utf-8")

print(f"Created: {EVALUATOR}")

# =========================================================
# CONNECT STEP 3 TO SIDEPANEL
# =========================================================

sidepanel = SIDE_PANEL.read_text(encoding="utf-8")

import_line = (
    'import { evaluateQA } from "../ai/qa/qa-evaluator.js";'
)

if import_line not in sidepanel:
    lines = sidepanel.splitlines()

    # Place next to the existing QA audio import.
    audio_import = next(
        (
            i
            for i, line in enumerate(lines)
            if "qa-audio.js" in line
        ),
        None
    )

    if audio_import is not None:
        lines.insert(
            audio_import + 1,
            import_line
        )
    else:
        first_import = next(
            (
                i
                for i, line in enumerate(lines)
                if line.strip().startswith("import ")
            ),
            None
        )

        if first_import is None:
            raise SystemExit(
                "ERROR: No import section found in sidepanel.js"
            )

        lines.insert(
            first_import,
            import_line
        )

    sidepanel = "\n".join(lines) + "\n"

# =========================================================
# CONNECT EVALUATION AFTER AUDIO ANALYSIS
# =========================================================

old = r'''      const analysis =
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
      );'''

new = r'''      if (status) {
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

      if (status) {
        status.textContent =
          "Running Q1-Q17 QA evaluation...";
      }

      const qaResult =
        await evaluateQA({
          incidentContext:
            analysis.incident,

          audioAnalysis:
            analysis.audio,
        });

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

      alert(
        "QA evaluation completed successfully. Q1-Q17 results are now available in window.currentQAResult."
      );'''

if old not in sidepanel:
    raise SystemExit(
        "ERROR: Step 2 QA completion block was not found. "
        "No sidepanel.js modification was made."
    )

sidepanel = sidepanel.replace(
    old,
    new,
    1
)

# =========================================================
# RESET FINAL QA RESULT WHEN AUDIO IS REMOVED
# =========================================================

reset_old = (
    "  window.currentQAAudioAnalysis = null;\n"
    "  window.currentQAIncidentContext = null;"
)

reset_new = (
    "  window.currentQAAudioAnalysis = null;\n"
    "  window.currentQAIncidentContext = null;\n"
    "  window.currentQAResult = null;"
)

if reset_old in sidepanel and "window.currentQAResult = null;" not in sidepanel:
    sidepanel = sidepanel.replace(
        reset_old,
        reset_new,
        1
    )

SIDE_PANEL.write_text(
    sidepanel.rstrip() + "\n",
    encoding="utf-8"
)

print(f"Updated: {SIDE_PANEL}")

print()
print("========================================")
print("STEP 3 CREATED")
print("========================================")
print()
print("New engine:")
print("  src/ai/qa/qa-evaluator.js")
print()
print("Pipeline:")
print("  Audio")
print("    +")
print("  Incident")
print("    +")
print("  KB")
print("    +")
print("  Tags")
print("    +")
print("  Assignment Group")
print("    +")
print("  Work Notes / Timeline / Communications")
print("    ↓")
print("  Q1-Q17 evaluation")
print()
print("Result:")
print("  window.currentQAResult")
print()
print("No manual editing required.")

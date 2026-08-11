from pathlib import Path
from datetime import datetime
import shutil
import re

ROOT = Path.cwd()
FILE = ROOT / "src/sidepanel/sidepanel.js"

if not FILE.exists():
    raise SystemExit(f"ERROR: {FILE} not found")

text = FILE.read_text(encoding="utf-8")

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = FILE.with_name(f"sidepanel.js.backup_chat_context_{timestamp}")
shutil.copy2(FILE, backup)

old = """function buildAIChatIncidentContext() {
  return {
    fields: currentIncident?.fields || [],

    timeline: currentContext?.timeline || window.currentTimeline || [],

    workNotes: currentContext?.workNotes || window.currentWorkNotes || [],

    emails: currentContext?.communications || window.currentEmails || [],

    fieldChanges: currentContext?.fieldChanges || window.currentFieldChanges || [],

    attachments: currentAttachments || currentContext?.attachments || [],

    knowledge: currentContext?.knowledge || window.currentKnowledge || [],
  };
}"""

new = """function buildAIChatIncidentContext() {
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
}"""

if old not in text:
    raise SystemExit(
        "ERROR: Expected buildAIChatIncidentContext() block was not found. "
        "No changes were made."
    )

text = text.replace(old, new, 1)

FILE.write_text(text, encoding="utf-8")

print(f"Backup created: {backup}")
print("buildAIChatIncidentContext() patched successfully.")
print()
print("Validation:")
print(
    "  populatedArray helper:",
    "OK" if "const populatedArray" in text else "FAILED"
)
print(
    "  Work Notes populated fallback:",
    "OK" if "currentContext?.workNotes" in text and "window.currentWorkNotes" in text else "FAILED"
)
print(
    "  Old unsafe Work Notes expression:",
    "REMOVED"
    if "workNotes: currentContext?.workNotes || window.currentWorkNotes || []" not in text
    else "STILL PRESENT"
)

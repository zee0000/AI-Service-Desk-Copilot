from pathlib import Path
from datetime import datetime
import shutil

ROOT = Path.cwd()
FILE = ROOT / "src/sidepanel/sidepanel.js"

if not FILE.exists():
    raise SystemExit(f"ERROR: {FILE} not found")

text = FILE.read_text(encoding="utf-8")

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = FILE.with_name(
    f"sidepanel.js.backup_ai_context_paths_{timestamp}"
)

shutil.copy2(FILE, backup)

old = """const incidentContext = {
fields: currentIncident?.fields || [],
timeline: currentContext?.timeline || [],
workNotes: currentContext?.workNotes || window.currentWorkNotes || [],
emails: currentContext?.communications || window.currentEmails || [],
fieldChanges: currentContext?.fieldChanges || window.currentFieldChanges || [],
attachments: currentAttachments || currentContext?.attachments || [],
knowledge: currentContext?.knowledge || window.currentKnowledge || [],
};"""

new = """const incidentContext = buildAIChatIncidentContext();"""

if old not in text:
    # Try the normally formatted version as a fallback.
    old = """const incidentContext = {
  fields: currentIncident?.fields || [],
  timeline: currentContext?.timeline || [],
  workNotes: currentContext?.workNotes || window.currentWorkNotes || [],
  emails: currentContext?.communications || window.currentEmails || [],
  fieldChanges: currentContext?.fieldChanges || window.currentFieldChanges || [],
  attachments: currentAttachments || currentContext?.attachments || [],
  knowledge: currentContext?.knowledge || window.currentKnowledge || [],
};"""

if old not in text:
    raise SystemExit(
        "ERROR: summarizeIncident() context block was not found. "
        "No changes were made."
    )

text = text.replace(old, new, 1)

FILE.write_text(text, encoding="utf-8")

print(f"Backup created: {backup}")
print("summarizeIncident() now uses buildAIChatIncidentContext().")
print()
print("Validation:")
print(
    "  Old unsafe summarizeIncident context:",
    "REMOVED"
    if "workNotes: currentContext?.workNotes || window.currentWorkNotes || []" not in text
    else "STILL PRESENT"
)
print(
    "  Shared context builder:",
    "OK" if "const incidentContext = buildAIChatIncidentContext();" in text else "FAILED"
)

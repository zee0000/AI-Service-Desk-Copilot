from pathlib import Path
from datetime import datetime
import shutil
import re

FILES = [
    Path("src/ai/qa/qa-evaluator.js"),
    Path("src/sidepanel/sidepanel.js"),
]

for path in FILES:
    if not path.exists():
        raise SystemExit(f"ERROR: File not found: {path}")

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

for path in FILES:
    backup = path.with_name(
        f"{path.name}.backup_qa_evidence_{timestamp}"
    )
    shutil.copy2(path, backup)
    print(f"Backup: {backup}")


# =========================================================
# FIX 1 — QA EVALUATOR
# Map knowledge -> kb
# Preserve both forms for compatibility.
# =========================================================

path = Path("src/ai/qa/qa-evaluator.js")
text = path.read_text()

old = '''      knowledge:
        incidentContext?.knowledge ||
        [],

      attachments:
        incidentContext?.attachments ||
        [],'''

new = '''      /*
       * QA engine expects the KB evidence under "kb".
       * The sidepanel collects it as "knowledge".
       *
       * Preserve both representations so existing code remains
       * compatible while the QA prompt receives the actual KB.
       */
      kb:
        incidentContext?.kb ||
        incidentContext?.knowledge ||
        [],

      knowledge:
        incidentContext?.knowledge ||
        incidentContext?.kb ||
        [],

      attachments:
        incidentContext?.attachments ||
        [],'''

if old not in text:
    raise SystemExit(
        "ERROR: QA evaluator knowledge block not found. "
        "No evaluator changes made."
    )

text = text.replace(old, new, 1)

path.write_text(text)

print("FIX 1: QA evaluator KB mapping updated.")


# =========================================================
# FIX 2 — QA ENGINE
# Make buildQAContext accept knowledge as an alias for kb.
# =========================================================

path = Path("src/ai/qa/qa-engine.js")

if not path.exists():
    raise SystemExit("ERROR: src/ai/qa/qa-engine.js not found.")

text = path.read_text()

old_signature = '''export function buildQAContext({
  incident = {},
  transcript = "",
  audio = {},
  kb = [],
} = {}) {'''

new_signature = '''export function buildQAContext({
  incident = {},
  transcript = "",
  audio = {},
  kb = [],
  knowledge = [],
} = {}) {

  /*
   * "knowledge" is the name used by the ServiceNow/sidepanel
   * evidence collector.
   *
   * "kb" is the historical QA-engine name.
   *
   * Accept both so KB evidence cannot disappear between
   * the sidepanel and the QA prompt.
   */
  const effectiveKB =
    Array.isArray(kb) && kb.length
      ? kb
      : Array.isArray(knowledge)
        ? knowledge
        : [];'''

if old_signature not in text:
    raise SystemExit(
        "ERROR: buildQAContext signature not found. "
        "No QA engine changes made."
    )

text = text.replace(old_signature, new_signature, 1)


# Replace the KB field inside the returned context.
old_return_kb = '''    kb: asArray(kb),'''

new_return_kb = '''    kb: asArray(effectiveKB),

    /*
     * Keep the original naming available to downstream code.
     */
    knowledge: asArray(effectiveKB),'''

if old_return_kb in text:
    text = text.replace(old_return_kb, new_return_kb, 1)
else:
    # Try the likely direct form if asArray() is not used.
    old_return_kb_alt = '''    kb,
'''
    if old_return_kb_alt in text:
        text = text.replace(
            old_return_kb_alt,
            '''    kb: asArray(effectiveKB),

    knowledge: asArray(effectiveKB),
''',
            1
        )
    else:
        raise SystemExit(
            "ERROR: QA context KB return field not found."
        )

path.write_text(text)

print("FIX 2: QA engine now accepts knowledge as KB alias.")


# =========================================================
# FIX 3 — EVALUATOR CALL
# Explicitly pass BOTH kb and knowledge.
# =========================================================

path = Path("src/ai/qa/qa-evaluator.js")
text = path.read_text()

old = '''      knowledge:
        incidentContext?.knowledge ||
        [],

      attachments:
        incidentContext?.attachments ||
        [],'''

# The first occurrence was already replaced above, so this should
# no longer exist. Instead make sure the buildQAContext call has
# the explicit kb mapping.
if old in text:
    text = text.replace(
        old,
        '''      kb:
        incidentContext?.kb ||
        incidentContext?.knowledge ||
        [],

      knowledge:
        incidentContext?.knowledge ||
        incidentContext?.kb ||
        [],

      attachments:
        incidentContext?.attachments ||
        [],''',
        1
    )

path.write_text(text)


# =========================================================
# FIX 4 — SIDE PANEL
# Make buildQAIncidentContext preserve root-level evidence.
# =========================================================

path = Path("src/sidepanel/sidepanel.js")
text = path.read_text()

old = '''  return {
    fields: context?.fields || {},
    incident: context?.incident || {},
    metadata: context?.metadata || {},'''

new = '''  /*
   * Some ServiceNow collectors expose incident fields directly
   * on the context while others wrap them inside "incident".
   *
   * Preserve both forms instead of silently replacing the
   * incident with an empty object.
   */
  const incidentData =
    context?.incident &&
    typeof context.incident === "object" &&
    Object.keys(context.incident).length
      ? context.incident
      : context;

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

  return {
    fields:
      context?.fields ||
      incidentData?.fields ||
      {},

    incident:
      incidentData || {},

    metadata:
      context?.metadata ||
      incidentData?.metadata ||
      {},'''

if old not in text:
    raise SystemExit(
        "ERROR: sidepanel QA context return block not found."
    )

text = text.replace(old, new, 1)


old_knowledge = '''    knowledge:
      context?.knowledge ||
      window.currentKnowledge ||
      [],

    attachments:
      context?.attachments ||
      [],'''

new_knowledge = '''    knowledge:
      knowledgeData,

    /*
     * Also expose KB using the QA engine's historical name.
     */
    kb:
      knowledgeData,

    attachments:
      attachmentData,
'''

if old_knowledge not in text:
    raise SystemExit(
        "ERROR: sidepanel knowledge/attachments block not found."
    )

text = text.replace(old_knowledge, new_knowledge, 1)


# Add a concise evidence diagnostic before returning.
marker = '''  return {
    fields:
      context?.fields ||'''

if marker in text:
    diagnostic = '''  console.log(
    "QA EVIDENCE PIPELINE:",
    {
      incidentKeys:
        Object.keys(incidentData || {}),

      fieldCount:
        Object.keys(
          context?.fields ||
          incidentData?.fields ||
          {}
        ).length,

      knowledgeCount:
        knowledgeData.length,

      attachmentCount:
        attachmentData.length,

      knowledge:
        knowledgeData,

      incident:
        incidentData,
    }
  );

  return {
    fields:
      context?.fields ||'''

    text = text.replace(marker, diagnostic, 1)

path.write_text(text)

print("FIX 3: sidepanel QA evidence preservation updated.")


print()
print("=" * 70)
print("STEP 3.5 COMPLETED")
print("=" * 70)
print()
print("Updated:")
print(" - src/ai/qa/qa-evaluator.js")
print(" - src/ai/qa/qa-engine.js")
print(" - src/sidepanel/sidepanel.js")
print()
print("Fixed:")
print(" 1. knowledge -> kb mapping")
print(" 2. QA engine accepts kb and knowledge")
print(" 3. Root-level incident context preserved")
print(" 4. KB evidence preserved")
print(" 5. Attachment evidence preserved")
print(" 6. QA evidence pipeline diagnostic added")
print()
print("NO scoring rules were changed.")
print("NO Q6-Q17 rules were changed.")
print("=" * 70)

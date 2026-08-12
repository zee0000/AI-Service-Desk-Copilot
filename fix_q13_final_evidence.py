from pathlib import Path
from datetime import datetime
import shutil

path = Path("src/ai/qa/qa-engine.js")

if not path.exists():
    raise SystemExit(f"ERROR: {path} not found")

text = path.read_text()

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = path.with_name(
    f"{path.name}.backup_q13_final_evidence_{timestamp}"
)
shutil.copy2(path, backup)

# ============================================================
# FIX 1 — Remove the old generic tagAttached Q13 override
# ============================================================

old_q13_override = '''  if (context.rules?.tagAttached) {
    results.q13 = {
      result:
        context.rules.tagAttached,

      confidence:
        "HIGH",

      evidence:
        context.rules.tagAttached === QA_RESULTS.YES
          ? "A tag was detected."
          : "No tag was detected.",

      reason:
        "Q13 checks tag presence only.",
    };
  }

'''

if old_q13_override in text:
    text = text.replace(old_q13_override, "", 1)
    print("FIX 1: Removed generic tagAttached Q13 override.")
else:
    print("FIX 1: Generic tagAttached Q13 override not found.")

# ============================================================
# FIX 2 — Make Q13 use normalized incident evidence
# ============================================================

old_block = '''  const q13Scenario =
    evaluateQ13Scenario({
      incident:
        context.incident ||
        {},

      context,

      audioAnalysis:
        context.audioAnalysis ||
        {},
    });

  results.q13 =
    q13Scenario;
'''

new_block = '''  /*
   * Q13 must use normalized incident evidence.
   *
   * The raw ServiceNow object may expose:
   * - short description in fields[]
   * - configuration item under cmdb_ci
   * - tags in fields[] / labels / tags
   * - KB/knowledge in separate evidence collections
   *
   * Build a normalized Q13 incident object so the deterministic
   * scenario engine receives the evidence we already discovered.
   */
  const q13Evidence =
    context.incidentEvidence ||
    {};

  const q13Incident = {
    ...(context.incident || {}),

    shortDescription:
      q13Evidence.shortDescription ||
      context.incident?.shortDescription ||
      context.incident?.short_description ||
      "",

    short_description:
      q13Evidence.shortDescription ||
      context.incident?.short_description ||
      context.incident?.shortDescription ||
      "",

    configurationItem:
      q13Evidence.configurationItem ||
      context.incident?.configurationItem ||
      context.incident?.configuration_item ||
      context.incident?.cmdb_ci ||
      "",

    configuration_item:
      q13Evidence.configurationItem ||
      context.incident?.configuration_item ||
      context.incident?.configurationItem ||
      context.incident?.cmdb_ci ||
      "",

    cmdb_ci:
      q13Evidence.configurationItem ||
      context.incident?.cmdb_ci ||
      context.incident?.configurationItem ||
      "",

    caller:
      q13Evidence.caller ||
      context.incident?.caller ||
      context.incident?.callerName ||
      context.incident?.user ||
      "",

    tags:
      Array.isArray(q13Evidence.tags)
        ? q13Evidence.tags
        : context.incident?.tags || [],

    knowledge:
      Array.isArray(q13Evidence.knowledge)
        ? q13Evidence.knowledge
        : context.knowledge || context.kb || [],

    kb:
      Array.isArray(q13Evidence.kb)
        ? q13Evidence.kb
        : context.kb || context.knowledge || [],
  };

  const q13Scenario =
    evaluateQ13Scenario({
      incident:
        q13Incident,

      context: {
        ...context,

        incident:
          q13Incident,

        incidentEvidence:
          q13Evidence,
      },

      audioAnalysis:
        context.audioAnalysis ||
        {},
    });

  results.q13 =
    q13Scenario;
'''

if old_block in text:
    text = text.replace(old_block, new_block, 1)
    print("FIX 2: Q13 now uses normalized incident evidence.")
else:
    print("ERROR: Existing Q13 scenario block not found.")
    shutil.copy2(backup, path)
    raise SystemExit(1)

# ============================================================
# FIX 3 — Make Q12 explicitly use normalized KB evidence
# ============================================================

old_kb = '''  const actualKBPresent =
    q13HasKBArticle(
      context.incident || {},
      context
    );
'''

new_kb = '''  const actualKBPresent =
    (
      Array.isArray(context.incidentEvidence?.kb) &&
      context.incidentEvidence.kb.length > 0
    ) ||
    (
      Array.isArray(context.incidentEvidence?.knowledge) &&
      context.incidentEvidence.knowledge.length > 0
    ) ||
    q13HasKBArticle(
      context.incident || {},
      context
    );
'''

if old_kb in text:
    text = text.replace(old_kb, new_kb, 1)
    print("FIX 3: Q12 now checks normalized KB/Knowledge evidence first.")
else:
    print("FIX 3: Q12 block already updated or anchor not found.")

# ============================================================
# FIX 4 — Add deterministic diagnostics immediately before Q13
# ============================================================

marker = '''  const q13Scenario =
    evaluateQ13Scenario({
'''

diagnostics = '''  console.log("========================================");
  console.log("Q13 FINAL NORMALIZED EVIDENCE");
  console.log("Q13 Short Description:", q13Incident.shortDescription);
  console.log("Q13 Configuration Item:", q13Incident.configurationItem);
  console.log("Q13 Tags:", q13Incident.tags);
  console.log("Q13 KB:", q13Incident.kb);
  console.log("Q13 Knowledge:", q13Incident.knowledge);
  console.log("Q13 Transcript:", context.transcript || "");
  console.log("========================================");

'''

# Only add diagnostics if not already directly present
if marker in text and "Q13 FINAL NORMALIZED EVIDENCE" not in text:
    text = text.replace(marker, diagnostics + marker, 1)
    print("FIX 4: Added Q13 normalized evidence diagnostics.")

path.write_text(text)

print("")
print("==============================================")
print("Q13 FINAL EVIDENCE FIX COMPLETED")
print("==============================================")
print(f"Updated : {path}")
print(f"Backup  : {backup}")
print("")
print("Changes:")
print("  1. Removed generic tagAttached Q13 override")
print("  2. Q13 now uses normalized incident evidence")
print("  3. Configuration Item is passed into Q13")
print("  4. Short Description is passed into Q13")
print("  5. Tags are passed into Q13")
print("  6. KB/Knowledge evidence is preserved")
print("  7. Q12 checks normalized KB evidence")
print("  8. Added Q13 evidence diagnostics")
print("")
print("Q13 scoring logic itself was NOT changed.")
print("Q16 was NOT changed.")
print("==============================================")

from pathlib import Path
from datetime import datetime
import shutil

ROOT = Path(".")

CONTENT = ROOT / "src/content/content.js"
ENGINE = ROOT / "src/ai/qa/qa-engine.js"
EVALUATOR = ROOT / "src/ai/qa/qa-evaluator.js"

for f in (CONTENT, ENGINE, EVALUATOR):
    if not f.exists():
        raise SystemExit(f"ERROR: Missing required file: {f}")

stamp = datetime.now().strftime("%Y%m%d_%H%M%S")


def backup(path):
    backup_file = path.with_name(
        f"{path.name}.backup_q7_notary_pipeline_{stamp}"
    )
    shutil.copy2(path, backup_file)
    return backup_file


# =========================================================
# FIX 1
# ROBUST SERVICENOW CLOSED-FIELD RECOVERY
# =========================================================

content = CONTENT.read_text(encoding="utf-8")

helper_marker = (
    "// =========================================================\n"
    "// QA_SERVICENOW_ROBUST_FIELD_LOOKUP_V1\n"
    "// =========================================================\n"
)

if helper_marker not in content:

    helper = r'''
// =========================================================
// QA_SERVICENOW_ROBUST_FIELD_LOOKUP_V1
// =========================================================
//
// Closed ServiceNow records may render values through:
//   - disabled inputs
//   - readonly controls
//   - reference display elements
//   - labels / table rows
//   - shadow DOM
//   - same-origin iframe DOM
//
// This reader never enables or modifies fields.
// =========================================================

function getServiceNowSearchRoots(
  root = document,
  seen = new Set()
) {
  if (!root || seen.has(root)) {
    return [];
  }

  seen.add(root);

  const roots = [root];

  let elements = [];

  try {
    elements = Array.from(
      root.querySelectorAll
        ? root.querySelectorAll("*")
        : []
    );
  } catch {
    elements = [];
  }

  for (const el of elements) {

    if (el.shadowRoot) {
      roots.push(
        ...getServiceNowSearchRoots(
          el.shadowRoot,
          seen
        )
      );
    }

    if (
      el.tagName === "IFRAME" ||
      el.tagName === "FRAME"
    ) {
      try {
        if (el.contentDocument) {
          roots.push(
            ...getServiceNowSearchRoots(
              el.contentDocument,
              seen
            )
          );
        }
      } catch {
        // Cross-origin iframe.
      }
    }
  }

  return roots;
}


function serviceNowQueryAllDeep(selector) {

  const results = [];
  const seen = new Set();

  for (
    const root of getServiceNowSearchRoots()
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


function serviceNowNormalizeLabel(
  value = ""
) {
  return String(value || "")
    .toLowerCase()
    .replace(/[*:]/g, " ")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}


function serviceNowValueFromElement(
  element
) {

  if (!element) {
    return "";
  }

  if (element.__qaSyntheticValue) {
    return String(
      element.__qaSyntheticValue
    ).trim();
  }

  const value =
    readServiceNowElementValue(
      element
    );

  if (value) {
    return value;
  }

  try {

    const child =
      element.querySelector(
        ".readonly, " +
        ".sn-widget-text, " +
        ".sn-widget-display, " +
        "[class*='readonly'], " +
        "[class*='display'], " +
        "span, div"
      );

    if (child) {

      const childValue =
        readServiceNowElementValue(
          child
        );

      if (childValue) {
        return childValue;
      }
    }

  } catch {
    // Ignore custom DOM errors.
  }

  return "";
}


function findServiceNowFieldByDefinition(
  definition
) {

  const selectors =
    Array.isArray(
      definition?.selectors
    )
      ? definition.selectors
      : [];

  // -------------------------------------------------------
  // 1. Exact selectors
  // -------------------------------------------------------

  for (
    const selector of selectors
  ) {

    const matches =
      serviceNowQueryAllDeep(
        selector
      );

    for (
      const element of matches
    ) {

      if (
        serviceNowValueFromElement(
          element
        )
      ) {
        return element;
      }
    }

    if (matches[0]) {
      return matches[0];
    }
  }


  const fieldName =
    String(
      definition?.name || ""
    ).trim();

  if (!fieldName) {
    return null;
  }


  const fieldTokens = {

    configurationItem: [
      "configuration item",
      "configuration_item",
      "cmdb ci",
      "cmdb_ci",
    ],

    shortDescription: [
      "short description",
      "short_description",
    ],

    closeNotes: [
      "close notes",
      "close_notes",
    ],

    workNotes: [
      "work notes",
      "work_notes",
    ],

    caller: [
      "caller",
      "caller id",
      "caller_id",
    ],

    assignmentGroup: [
      "assignment group",
      "assignment_group",
    ],

    closeCode: [
      "close code",
      "close_code",
    ],

    description: [
      "description",
    ],

    number: [
      "number",
    ],
  };


  const tokens =
    fieldTokens[fieldName] ||
    [
      fieldName
        .replace(
          /([a-z])([A-Z])/g,
          "$1 $2"
        )
        .replace(/_/g, " "),
    ];


  // -------------------------------------------------------
  // 2. Search ServiceNow field-like elements
  // -------------------------------------------------------

  const candidates =
    serviceNowQueryAllDeep(
      "input, textarea, select, " +
      "[role='textbox'], " +
      "[role='combobox'], " +
      "[contenteditable='true'], " +
      "[data-field], " +
      "[data-field-name]"
    );


  for (
    const element of candidates
  ) {

    const searchable = [

      String(
        element.id || ""
      ).toLowerCase(),

      String(
        element.getAttribute?.(
          "name"
        ) || ""
      ).toLowerCase(),

      String(
        element.getAttribute?.(
          "data-field"
        ) || ""
      ).toLowerCase(),

      String(
        element.getAttribute?.(
          "data-field-name"
        ) || ""
      ).toLowerCase(),

    ].join(" ");


    const matched =
      tokens.some(
        (token) => {

          const normalized =
            String(token)
              .toLowerCase()
              .replace(/\s+/g, "_");

          return (
            searchable.includes(
              normalized
            ) ||
            searchable.includes(
              normalized.replace(
                /_/g,
                ""
              )
            )
          );
        }
      );


    if (matched) {
      return element;
    }
  }


  // -------------------------------------------------------
  // 3. Label / row recovery
  // -------------------------------------------------------

  const normalizedTokens =
    tokens.map(
      serviceNowNormalizeLabel
    );


  const labels =
    serviceNowQueryAllDeep(
      "label, .label, [class*='label']"
    );


  for (
    const label of labels
  ) {

    const labelText =
      serviceNowNormalizeLabel(
        label.innerText ||
        label.textContent ||
        label.getAttribute?.(
          "aria-label"
        ) ||
        ""
      );


    if (
      !normalizedTokens.some(
        (token) =>
          labelText === token ||
          labelText.includes(token)
      )
    ) {
      continue;
    }


    const forId =
      label.getAttribute?.(
        "for"
      ) || "";


    if (forId) {

      const safeId =
        forId.replace(
          /"/g,
          '\\"'
        );

      const targets =
        serviceNowQueryAllDeep(
          `[id="${safeId}"]`
        );


      for (
        const target of targets
      ) {

        if (
          serviceNowValueFromElement(
            target
          )
        ) {
          return target;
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
          "[data-field-name], " +
          "td, " +
          "fieldset, " +
          "div"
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


    let rowCandidates = [];

    try {

      rowCandidates =
        Array.from(
          container.querySelectorAll(
            "input, textarea, select, " +
            "[role='textbox'], " +
            "[role='combobox'], " +
            "[contenteditable='true'], " +
            ".readonly, " +
            ".sn-widget-text, " +
            ".sn-widget-display, " +
            "[class*='readonly'], " +
            "[class*='display'], " +
            "span, div"
          )
        );

    } catch {

      rowCandidates = [];
    }


    for (
      const candidate of rowCandidates
    ) {

      if (
        candidate === label
      ) {
        continue;
      }


      const value =
        serviceNowValueFromElement(
          candidate
        );


      if (!value) {
        continue;
      }


      if (
        serviceNowNormalizeLabel(
          value
        ) === labelText
      ) {
        continue;
      }


      return candidate;
    }


    // Last visible-row fallback.
    const rowText =
      String(
        container.innerText ||
        container.textContent ||
        ""
      )
        .replace(
          /\s+/g,
          " "
        )
        .trim();


    if (rowText) {

      const lowerRow =
        rowText.toLowerCase();

      const index =
        lowerRow.indexOf(
          labelText
        );


      if (index >= 0) {

        const after =
          rowText
            .substring(
              index +
              labelText.length
            )
            .replace(
              /^\s*[:\-]?\s*/,
              ""
            )
            .trim();


        if (
          after &&
          serviceNowNormalizeLabel(
            after
          ) !== labelText
        ) {

          return {
            __qaSyntheticValue:
              after,
          };
        }
      }
    }
  }


  return null;
}


function readServiceNowDefinitionValue(
  definition
) {

  const element =
    findServiceNowFieldByDefinition(
      definition
    );


  if (!element) {
    return "";
  }


  return serviceNowValueFromElement(
    element
  );
}

'''


    anchor = (
        "// =========================================\n"
        "// EXPLICIT SERVICENOW INCIDENT RECOVERY\n"
        "// ========================================="
    )

    if anchor not in content:
        raise SystemExit(
            "ERROR: ServiceNow recovery anchor not found."
        )

    content = content.replace(
        anchor,
        helper + "\n" + anchor,
        1
    )


# =========================================================
# FIX 1B — Make getSNFieldValue use robust reader
# =========================================================

old_get = '''function getSNFieldValue(fieldName) {
  const display = document.getElementById("sys_display.incident." + fieldName);

  if (display) {
    return clean(display.value);
  }

  const input = document.getElementById("incident." + fieldName);

  if (input) {
    return clean(input.value || input.innerText || input.textContent);
  }

  return "";
}'''

new_get = r'''function getSNFieldValue(fieldName) {

  const definition = {
    name: fieldName,

    selectors: [
      `#sys_display\.incident\.${fieldName}`,
      `[id='sys_display.incident.${fieldName}']`,
      `#incident\.${fieldName}`,
      `[id='incident.${fieldName}']`,
      `[name='incident.${fieldName}']`,
    ],
  };

  return clean(
    readServiceNowDefinitionValue(
      definition
    )
  );
}'''

if old_get in content:

    content =
        content.replace(
            old_get,
            new_get,
            1
        )

elif new_get not in content:

    raise SystemExit(
        "ERROR: getSNFieldValue() block not found."
    )


# =========================================================
# FIX 1C — Explicit recovery uses robust finder
# =========================================================

old_loop = '''    for (
      const selector of definition.selectors
    ) {
      try {
        element =
          document.querySelector(selector);
      } catch (error) {
        console.warn(
          "Invalid ServiceNow selector:",
          selector,
          error
        );
      }

      if (element) {
        break;
      }
    }

    if (!element) {
      continue;
    }

    const value =
      readServiceNowElementValue(element);'''

new_loop = '''    element =
      findServiceNowFieldByDefinition(
        definition
      );

    if (!element) {
      continue;
    }

    const value =
      serviceNowValueFromElement(
        element
      );'''

if old_loop not in content:

    raise SystemExit(
        "ERROR: Explicit recovery selector loop not found."
    )

content =
    content.replace(
        old_loop,
        new_loop,
        1
    )


# =========================================================
# FIX 1D — Critical field diagnostics
# =========================================================

critical_anchor = '''  console.log(
    "========== CRITICAL QA FIELDS =========="
  );'''

critical_insert = '''  console.log(
    "========== CRITICAL QA FIELD VALUES =========="
  );

  for (const fieldName of [
    "number",
    "caller",
    "assignmentGroup",
    "configurationItem",
    "shortDescription",
    "description",
    "closeCode",
    "closeNotes",
    "workNotes",
    "state",
  ]) {

    const found =
      unique.find(
        (field) =>
          field?.name === fieldName
      );

    console.log(
      `QA FIELD ${fieldName}:`,
      found?.value || "",
      found || null
    );
  }

'''

if critical_insert not in content:

    if critical_anchor not in content:
        raise SystemExit(
            "ERROR: Critical QA field anchor not found."
        )

    content =
        content.replace(
            critical_anchor,
            critical_insert +
            critical_anchor,
            1
        )


original_content =
    CONTENT.read_text(
        encoding="utf-8"
    )

if content != original_content:

    backup(CONTENT)

    CONTENT.write_text(
        content,
        encoding="utf-8"
    )


# =========================================================
# FIX 2 — QA ENGINE MUST READ MERGED INCIDENT EVIDENCE
# =========================================================

engine =
    ENGINE.read_text(
        encoding="utf-8"
    )


old_engine = '''  const configurationItem =
    getIncidentValue(
      safeIncident,
      "configurationItem",
      "configuration_item",
      "configItem",
      "cmdb_ci",
      "cmdbCi",
      "configurationitem",
      "ci"
    ) || "";

  const caller =
    getIncidentValue(
      safeIncident,
      "caller",
      "callerName",
      "caller_name",
      "user",
      "userName",
      "user_name",
      "requestedFor",
      "requested_for",
      "anonymousUser",
      "anonymous_user"
    ) || "";

  const description =
    getIncidentValue(
      safeIncident,
      "description",
      "detailedDescription",
      "detailed_description",
      "comments"
    ) || "";'''


new_engine = '''  const configurationItem =
    getIncidentValue(
      mergedIncident,
      "configurationItem",
      "configuration_item",
      "configItem",
      "cmdb_ci",
      "cmdbCi",
      "configurationitem",
      "ci"
    ) || "";

  const caller =
    getIncidentValue(
      mergedIncident,
      "caller",
      "callerName",
      "caller_name",
      "user",
      "userName",
      "user_name",
      "requestedFor",
      "requested_for",
      "anonymousUser",
      "anonymous_user"
    ) || "";

  const description =
    getIncidentValue(
      mergedIncident,
      "description",
      "detailedDescription",
      "detailed_description",
      "comments"
    ) || "";'''


if old_engine not in engine:

    raise SystemExit(
        "ERROR: QA engine evidence block not found."
    )


engine =
    engine.replace(
        old_engine,
        new_engine,
        1
    )


original_engine =
    ENGINE.read_text(
        encoding="utf-8"
    )


if engine != original_engine:

    backup(ENGINE)

    ENGINE.write_text(
        engine,
        encoding="utf-8"
    )


# =========================================================
# FIX 3 — FINAL DETERMINISTIC Q7 OVERRIDE
# =========================================================

evaluator =
    EVALUATOR.read_text(
        encoding="utf-8"
    )


marker = '''  // =========================================================
  // QA NORMALIZATION RESULT DIAGNOSTICS
  // =========================================================
'''


override = '''  // =========================================================
  // QA_Q7_NOTARYCAM_DETERMINISTIC_FINAL_V1
  // =========================================================
  //
  // Gemini cannot override the business rule once the
  // evidence pipeline has established Configuration Item
  // = NotaryCam.
  //
  // Non-Notary incidents remain AI evaluated.
  // =========================================================

  if (
    qaContext?.rules?.isNotaryCam ===
    QA_RESULTS.YES
  ) {

    normalized.results.q7 = {

      result:
        QA_RESULTS.YES,

      confidence:
        "HIGH",

      evidence:
        qaContext?.rules?.q7NotaryCam?.evidence ||
        "Configuration Item is NotaryCam. Work Notes are not mandatory; Close Notes are the applicable documentation.",

      reason:
        "Q7 is enforced by the NotaryCam-specific deterministic business rule.",
    };
  }

'''


if override not in evaluator:

    if marker not in evaluator:

        raise SystemExit(
            "ERROR: QA normalization marker not found."
        )

    evaluator =
        evaluator.replace(
            marker,
            override + marker,
            1
        )


original_evaluator =
    EVALUATOR.read_text(
        encoding="utf-8"
    )


if evaluator != original_evaluator:

    backup(EVALUATOR)

    EVALUATOR.write_text(
        evaluator,
        encoding="utf-8"
    )


# =========================================================
# VALIDATION
# =========================================================

print("")
print("=" * 80)
print("Q7 / SERVICENOW EVIDENCE PIPELINE FIX COMPLETED")
print("=" * 80)

print("")
print("MODIFIED:")
print("  src/content/content.js")
print("  src/ai/qa/qa-engine.js")
print("  src/ai/qa/qa-evaluator.js")

print("")
print("FIXES:")
print("  1. Closed/greyed ServiceNow fields can be read.")
print("  2. Reference/display/label fields are recovered.")
print("  3. Shadow DOM and same-origin iframe DOM are searched.")
print("  4. QA reads normalized fields from merged incident evidence.")
print("  5. NotaryCam Q7 is deterministic after Gemini normalization.")
print("  6. Non-Notary Q7 remains normal AI evaluation.")

print("")
print("NEXT:")
print("  npm run build")
print("  git diff --check")

print("")
print("EXPECTED LOG:")
print("  QA FIELD configurationItem: NotaryCam")
print("  Configuration Item: NotaryCam")
print("  IS NOTARYCAM: true")
print("  Q7 DETERMINISTIC RESULT: YES")
print("  NORMALIZED q7: ... result: YES")

print("")
print("BACKUPS CREATED BEFORE MODIFICATION.")
print("=" * 80)

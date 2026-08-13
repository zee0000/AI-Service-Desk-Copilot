from pathlib import Path
from datetime import datetime
import shutil
import re
import subprocess

ROOT = Path(".")
CONTENT = ROOT / "src/content/content.js"
ENGINE = ROOT / "src/ai/qa/qa-engine.js"

for f in (CONTENT, ENGINE):
    if not f.exists():
        raise SystemExit(f"ERROR: Missing file: {f}")

stamp = datetime.now().strftime("%Y%m%d_%H%M%S")


def backup(path):
    target = path.with_name(
        f"{path.name}.backup_q7_notary_real_{stamp}"
    )
    shutil.copy2(path, target)
    print(f"Backup: {target}")


# ============================================================
# FIX 1 — CONTENT.JS
# Robust ServiceNow field discovery for CLOSED records
# ============================================================

content = CONTENT.read_text(encoding="utf-8")

helper_marker = (
    "// =========================================================\n"
    "// QA_SERVICENOW_ROBUST_LOOKUP_V1\n"
    "// ========================================================="
)

helper = r'''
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
'''

if helper_marker not in content:

    anchor = (
        "// =========================================\n"
        "// EXPLICIT SERVICENOW INCIDENT RECOVERY\n"
        "// ========================================="
    )

    if anchor not in content:
        raise SystemExit(
            "ERROR: Could not locate ServiceNow recovery anchor."
        )

    content = content.replace(
        anchor,
        helper_marker + "\n" +
        helper + "\n" +
        anchor,
        1
    )

    print(
        "FIX 1A: Added robust ServiceNow DOM lookup."
    )
else:
    print(
        "FIX 1A: Robust DOM lookup already exists."
    )


# ============================================================
# FIX 1B — Replace recovery selector loop
# ============================================================

old_loop = r'''    let element = null;

    for (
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

new_loop = r'''    const lookup =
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
    );'''

if old_loop in content:

    content = content.replace(
        old_loop,
        new_loop,
        1
    )

    print(
        "FIX 1B: Explicit recovery now uses robust lookup."
    )

elif new_loop in content:

    print(
        "FIX 1B: Recovery lookup already patched."
    )

else:

    raise SystemExit(
        "ERROR: Could not locate explicit recovery selector loop."
    )


# ============================================================
# FIX 1C — Add final critical-field diagnostics
# ============================================================

diagnostic_marker = (
    'console.log(\n'
    '    "========================================"\n'
    '  );\n'
)

diagnostic_text = r'''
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

'''

if "QA CRITICAL SERVICENOW FIELDS" not in content:

    # Insert before the recovery function's final return section.
    anchor = '''  console.log(
    "SERVICENOW EXPLICIT FIELD RECOVERY"
  );'''

    if anchor in content:

        content = content.replace(
            anchor,
            diagnostic_text + "\n" + anchor,
            1
        )

        print(
            "FIX 1C: Added critical ServiceNow field diagnostics."
        )

    else:

        print(
            "WARNING: Could not add critical diagnostics."
        )


# Save content.js if changed.
original_content = CONTENT.read_text(
    encoding="utf-8"
)

if content != original_content:

    backup(CONTENT)

    CONTENT.write_text(
        content,
        encoding="utf-8"
    )

    print(
        "content.js updated."
    )

else:

    print(
        "content.js already contains requested changes."
    )


# ============================================================
# FIX 2 — QA ENGINE: USE mergedIncident
# ============================================================

engine = ENGINE.read_text(
    encoding="utf-8"
)

replacements = [

(
'''  const configurationItem =
    getIncidentValue(
      safeIncident,
      "configurationItem",
      "configuration_item",
      "configItem",
      "cmdb_ci",
      "cmdbCi",
      "configurationitem",
      "ci"
    ) || "";''',

'''  const configurationItem =
    getIncidentValue(
      mergedIncident,
      "configurationItem",
      "configuration_item",
      "configItem",
      "cmdb_ci",
      "cmdbCi",
      "configurationitem",
      "ci"
    ) || "";'''
),

(
'''  const caller =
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
    ) || "";''',

'''  const caller =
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
    ) || "";'''
),

(
'''  const description =
    getIncidentValue(
      safeIncident,
      "description",
      "detailedDescription",
      "detailed_description",
      "comments"
    ) || "";''',

'''  const description =
    getIncidentValue(
      mergedIncident,
      "description",
      "detailedDescription",
      "detailed_description",
      "comments"
    ) || "";'''
),

]

engine_changed = False

for old, new in replacements:

    if old in engine:

        engine = engine.replace(
            old,
            new,
            1
        )

        engine_changed = True

    elif new in engine:

        pass

    else:

        raise SystemExit(
            "ERROR: Expected QA engine evidence block not found."
        )


# Remove duplicate rules.isNotaryCam property if present.
duplicate_rule = '''      isNotaryCam:
        isNotaryCam
          ? QA_RESULTS.YES
          : QA_RESULTS.NO,
    },
  };
}'''

if engine.count(
    duplicate_rule
) > 1:

    # This situation should not normally happen.
    print(
        "WARNING: Multiple duplicate Q7 rule blocks detected."
    )


# ============================================================
# FIX 2B — HARD ENFORCE NOTARYCAM Q7
# ============================================================

loop_marker = '''  for (let id = 6; id <= 15; id += 1) {
    results[`q${id}`] =
      normalizeItem(
        rawResults[`q${id}`]
      );
  }'''

override = r'''
  /*
   * =========================================================
   * Q7 — FINAL NOTARYCAM DETERMINISTIC ENFORCEMENT
   * =========================================================
   *
   * If the normalized Configuration Item is NotaryCam,
   * Gemini cannot override the company business rule.
   *
   * NotaryCam:
   *   Q7 = YES
   *   Work Notes are NOT mandatory
   *   Close Notes are applicable
   *
   * Other incidents remain AI evaluated.
   * =========================================================
   */

  const finalQ7IsNotaryCam =
    context?.rules?.isNotaryCam ===
      QA_RESULTS.YES ||
    context?.incidentEvidence?.isNotaryCam ===
      true ||
    context?.q7NotaryCam?.result ===
      QA_RESULTS.YES ||
    context?.rules?.q7NotaryCam?.result ===
      QA_RESULTS.YES;

  if (finalQ7IsNotaryCam) {

    results.q7 = {

      result:
        QA_RESULTS.YES,

      confidence:
        "HIGH",

      evidence:
        "Configuration Item is NotaryCam. " +
        "Work Notes are not mandatory for NotaryCam calls. " +
        "Close Notes are the applicable incident documentation.",

      reason:
        "Final Q7 result enforced by the deterministic NotaryCam business rule.",
    };

    console.log(
      "Q7 FINAL DETERMINISTIC OVERRIDE: YES"
    );
  }
'''

if loop_marker not in engine:

    raise SystemExit(
        "ERROR: Q6-Q15 normalization loop not found."
    )

if "Q7 FINAL DETERMINISTIC OVERRIDE" not in engine:

    engine = engine.replace(
        loop_marker,
        loop_marker + "\n" + override,
        1
    )

    engine_changed = True

    print(
        "FIX 2: Added final deterministic NotaryCam Q7 enforcement."
    )

else:

    print(
        "FIX 2: Final NotaryCam Q7 enforcement already exists."
    )


if engine_changed:

    backup(ENGINE)

    ENGINE.write_text(
        engine,
        encoding="utf-8"
    )

    print(
        "qa-engine.js updated."
    )

else:

    print(
        "qa-engine.js already contains requested changes."
    )


# ============================================================
# VALIDATION
# ============================================================

print("")
print("=" * 80)
print("VALIDATING JAVASCRIPT")
print("=" * 80)

for js in (CONTENT, ENGINE):

    result = subprocess.run(
        ["node", "--check", str(js)],
        capture_output=True,
        text=True
    )

    if result.returncode != 0:

        print(
            result.stderr
        )

        raise SystemExit(
            f"ERROR: JavaScript syntax validation failed: {js}"
        )

    print(
        f"PASS: {js}"
    )


# ============================================================
# FINAL STATIC CHECKS
# ============================================================

content_final = CONTENT.read_text(
    encoding="utf-8"
)

engine_final = ENGINE.read_text(
    encoding="utf-8"
)

checks = {

    "robust DOM helper":
        "qaServiceNowFindDefinition" in content_final,

    "recovery uses robust lookup":
        "qaServiceNowFindDefinition(" in content_final,

    "mergedIncident Configuration Item":
        '''getIncidentValue(
      mergedIncident,
      "configurationItem"''' in engine_final,

    "mergedIncident caller":
        '''getIncidentValue(
      mergedIncident,
      "caller"''' in engine_final,

    "mergedIncident description":
        '''getIncidentValue(
      mergedIncident,
      "description"''' in engine_final,

    "deterministic Q7 override":
        "Q7 FINAL DETERMINISTIC OVERRIDE" in engine_final,
}

print("")
print("=" * 80)
print("STATIC VALIDATION")
print("=" * 80)

failed = False

for name, passed in checks.items():

    print(
        ("PASS" if passed else "FAIL"),
        "-",
        name
    )

    if not passed:
        failed = True


if failed:

    raise SystemExit(
        "ERROR: One or more static checks failed."
    )


print("")
print("=" * 80)
print("FIX COMPLETED SUCCESSFULLY")
print("=" * 80)
print("")
print("IMPORTANT:")
print("The previous broken fix_q7_notary_pipeline.py was NOT used.")
print("")
print("Changed:")
print("  src/content/content.js")
print("  src/ai/qa/qa-engine.js")
print("")
print("The next build is now testing the actual changes.")
print("")
print("Run:")
print("  npm run build")
print("  git diff --check")
print("")
print("Then reload the extension and Analyze Page.")
print("")
print("Look specifically for:")
print("  QA FIELD configurationItem: NotaryCam")
print("  Configuration Item: NotaryCam")
print("  IS NOTARYCAM: true")
print("  Q7 FINAL DETERMINISTIC OVERRIDE: YES")
print("  NORMALIZED q7: ... result: YES")
print("=" * 80)

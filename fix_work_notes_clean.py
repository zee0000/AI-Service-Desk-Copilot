from pathlib import Path
from datetime import datetime
import re
import shutil

FILE = Path("src/content/content.js")

if not FILE.exists():
    raise SystemExit(f"ERROR: {FILE} not found.")

# ---------------------------------------------------------
# BACKUP
# ---------------------------------------------------------

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = FILE.with_name(
    f"content.js.backup_worknotes_clean_{timestamp}"
)

shutil.copy2(FILE, backup)

print(f"Backup created: {backup}")

# ---------------------------------------------------------
# CLEAN WORK NOTE FUNCTION
# ---------------------------------------------------------

new_function = r'''function cleanWorkNoteBody(value) {
  if (!value) return "";

  let text = String(value).trim();

  // Remove ServiceNow journal metadata that sometimes gets
  // appended to the visible Work Notes content.
  text = text.replace(
    /contentFromId\s*\(\s*['"][^'"]+['"]\s*\)/gi,
    ""
  );

  // Remove journal-content-value(...) fragments.
  text = text.replace(
    /journal-content-value\s*\([^)]*\)/gi,
    ""
  );

  // Remove obvious ServiceNow internal journal references.
  text = text.replace(
    /\bcontentFromId\b[^;]*;?/gi,
    ""
  );

  // Decode HTML and remove HTML tags safely.
  try {
    const parser = new DOMParser();

    const doc = parser.parseFromString(
      text,
      "text/html"
    );

    // Remove scripts/styles if present.
    doc.querySelectorAll("script, style").forEach(
      (element) => element.remove()
    );

    // Convert links to their visible text.
    doc.querySelectorAll("a").forEach((link) => {
      const linkText =
        link.textContent?.trim() || "";

      if (linkText) {
        link.replaceWith(
          doc.createTextNode(linkText)
        );
      } else {
        link.remove();
      }
    });

    text =
      doc.body?.textContent ||
      doc.body?.innerText ||
      text;
  } catch (error) {
    console.warn(
      "Unable to parse Work Notes HTML:",
      error
    );
  }

  // Decode common HTML entities that may remain.
  const entityDecoder = document.createElement("textarea");
  entityDecoder.innerHTML = text;
  text = entityDecoder.value;

  // Remove remaining HTML tags.
  text = text.replace(/<[^>]*>/g, " ");

  // Remove ServiceNow internal journal-value fragments.
  text = text.replace(
    /\bjournal-content-value\b[^)]*\)/gi,
    ""
  );

  // Remove contentFromId fragments after decoding.
  text = text.replace(
    /contentFromId\s*\([^)]*\)/gi,
    ""
  );

  // Normalize whitespace.
  text = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .trim();

  return text;
}


function getWorkNotes() {
  const notes = [];

  const cards = document.querySelectorAll(
    "#sn_form_inline_stream_entries li.h-card, .h-card"
  );

  console.log(
    "========== WORK NOTES SCAN =========="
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

    const normalizedType = rawType
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();

    console.log(
      `WORK NOTE CARD ${index}:`,
      {
        rawType,
        normalizedType
      }
    );

    if (
      !normalizedType.includes("work notes")
    ) {
      return;
    }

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

    const date =
      card
        .querySelector(".date-calendar")
        ?.innerText
        ?.trim() ||
      rawType
        .replace(/work notes/i, "")
        .replace("•", "")
        .trim();

    let rawBody = "";

    // -----------------------------------------------------
    // PRIMARY SOURCE
    // -----------------------------------------------------

    const summary =
      card.querySelector(
        ".sn-card-component_summary"
      );

    if (summary) {
      rawBody =
        summary.innerHTML ||
        summary.innerText ||
        "";
    }

    // -----------------------------------------------------
    // FALLBACKS
    // -----------------------------------------------------

    if (!rawBody) {
      const records =
        card.querySelector(
          ".sn-card-component_records"
        );

      if (records) {
        rawBody =
          records.innerHTML ||
          records.innerText ||
          "";
      }
    }

    if (!rawBody) {
      const selectors = [
        ".sn-stream-input-decorator",
        ".sn-card-component-content",
        ".sn-card-component-body",
        ".sn-card-component-text",
        ".sn-card-component-description"
      ];

      for (const selector of selectors) {

        const element =
          card.querySelector(selector);

        if (element) {
          rawBody =
            element.innerHTML ||
            element.innerText ||
            "";

          if (rawBody.trim()) {
            break;
          }
        }
      }
    }

    // -----------------------------------------------------
    // LAST FALLBACK
    // -----------------------------------------------------

    if (!rawBody) {
      rawBody =
        card.innerHTML || "";
    }

    // -----------------------------------------------------
    // CLEAN BODY
    // -----------------------------------------------------

    const body =
      cleanWorkNoteBody(rawBody);

    notes.push({
      author,
      date,
      body
    });

    console.log(
      `WORK NOTE ${notes.length}:`,
      {
        author,
        date,
        rawBody,
        cleanedBody: body
      }
    );
  });

  console.log(
    "========== WORK NOTES RESULT =========="
  );

  console.log(
    "TOTAL WORK NOTES:",
    notes.length
  );

  console.table(notes);

  return notes;
}'''

# ---------------------------------------------------------
# FIND getWorkNotes()
# ---------------------------------------------------------

pattern = re.compile(
    r"function\s+getWorkNotes\s*\(\s*\)\s*\{.*?\n\}",
    re.DOTALL
)

match = pattern.search(text)

if not match:
    raise SystemExit(
        "ERROR: Existing getWorkNotes() was not found."
    )

# ---------------------------------------------------------
# ALSO REMOVE PREVIOUS cleanWorkNoteBody IF PRESENT
# ---------------------------------------------------------

clean_pattern = re.compile(
    r"function\s+cleanWorkNoteBody\s*\(\s*value\s*\)\s*\{.*?\n\}\s*\n*",
    re.DOTALL
)

text_without_old_cleaner = clean_pattern.sub(
    "",
    text
)

# Re-find function after removing old helper.
match = pattern.search(text_without_old_cleaner)

if not match:
    raise SystemExit(
        "ERROR: getWorkNotes() disappeared unexpectedly."
    )

# ---------------------------------------------------------
# INSERT NEW FUNCTIONS
# ---------------------------------------------------------

text = (
    text_without_old_cleaner[:match.start()]
    + new_function
    + text_without_old_cleaner[match.end():]
)

FILE.write_text(
    text,
    encoding="utf-8"
)

print()
print("Work Notes cleaner installed successfully.")

# ---------------------------------------------------------
# VALIDATION
# ---------------------------------------------------------

updated = FILE.read_text(
    encoding="utf-8"
)

get_count = len(
    re.findall(
        r"function\s+getWorkNotes\s*\(",
        updated
    )
)

clean_count = len(
    re.findall(
        r"function\s+cleanWorkNoteBody\s*\(",
        updated
    )
)

print()
print("========== VALIDATION ==========")
print(
    f"getWorkNotes() definitions: {get_count}"
)
print(
    f"cleanWorkNoteBody() definitions: {clean_count}"
)

checks = [
    "DOMParser",
    "contentFromId",
    "journal-content-value",
    "sn-card-component_summary",
    "TOTAL WORK NOTES:",
]

for check in checks:
    if check in updated:
        print(f"OK: {check}")
    else:
        print(f"WARNING: Missing {check}")

print()
print("DONE.")
print()
print("Run:")
print("  git diff --check")
print("  npm run build")

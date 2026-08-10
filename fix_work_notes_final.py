from pathlib import Path
from datetime import datetime
import re
import shutil

FILE = Path("src/content/content.js")

if not FILE.exists():
    raise SystemExit(f"ERROR: {FILE} not found.")

text = FILE.read_text(encoding="utf-8")

# ---------------------------------------------------------
# BACKUP
# ---------------------------------------------------------

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = FILE.with_name(
    f"content.js.backup_worknotes_final_{timestamp}"
)

shutil.copy2(FILE, backup)

print(f"Backup created: {backup}")

# ---------------------------------------------------------
# COMPLETE WORK NOTES FUNCTION
# ---------------------------------------------------------

new_function = r'''function getWorkNotes() {

  const notes = [];

  // -------------------------------------------------------
  // CLEAN SERVICE NOW JOURNAL TEXT
  // -------------------------------------------------------

  function cleanBody(value) {

    if (!value) {
      return "";
    }

    let text = String(value);

    console.log("RAW WORK NOTE BODY:", text);

    // -----------------------------------------------------
    // Decode escaped HTML repeatedly.
    // -----------------------------------------------------

    for (let i = 0; i < 3; i++) {

      const textarea =
        document.createElement("textarea");

      textarea.innerHTML = text;

      const decoded = textarea.value;

      if (decoded === text) {
        break;
      }

      text = decoded;
    }

    console.log(
      "DECODED WORK NOTE BODY:",
      text
    );

    // -----------------------------------------------------
    // Remove ServiceNow internal journal metadata.
    // -----------------------------------------------------

    text = text.replace(
      /encapsulate\s*\(\s*journal-content[^)]*\)\s*;?/gi,
      ""
    );

    text = text.replace(
      /encapsulate\s*\(\s*['"]?journal-content[^)]*\)\s*;?/gi,
      ""
    );

    text = text.replace(
      /contentFromId\s*\(\s*['"]?journal-content[^)]*\)\s*;?/gi,
      ""
    );

    text = text.replace(
      /contentFromId\s*\([^)]*\)\s*;?/gi,
      ""
    );

    text = text.replace(
      /journal-content-value_[a-zA-Z0-9_-]+/gi,
      ""
    );

    // -----------------------------------------------------
    // Remove common escaped versions too.
    // -----------------------------------------------------

    text = text.replace(
      /&lt;script[\s\S]*?&lt;\/script&gt;/gi,
      ""
    );

    // -----------------------------------------------------
    // Convert BR tags to line breaks.
    // -----------------------------------------------------

    text = text.replace(
      /<br\s*\/?>/gi,
      "\n"
    );

    // -----------------------------------------------------
    // Convert paragraph endings to line breaks.
    // -----------------------------------------------------

    text = text.replace(
      /<\/p>/gi,
      "\n"
    );

    // -----------------------------------------------------
    // Convert hyperlinks to their visible text.
    //
    // Example:
    // <a href="...">KB0004313</a>
    //
    // becomes:
    // KB0004313
    // -----------------------------------------------------

    text = text.replace(
      /<a\b[^>]*>(.*?)<\/a>/gis,
      "$1"
    );

    // -----------------------------------------------------
    // Remove remaining HTML tags.
    // -----------------------------------------------------

    text = text.replace(
      /<[^>]+>/g,
      ""
    );

    // -----------------------------------------------------
    // Remove any remaining ServiceNow metadata.
    // -----------------------------------------------------

    text = text.replace(
      /encapsulate\s*\([^)]*\)/gi,
      ""
    );

    text = text.replace(
      /contentFromId\s*\([^)]*\)/gi,
      ""
    );

    text = text.replace(
      /journal-content-value_[a-zA-Z0-9_-]+/gi,
      ""
    );

    // -----------------------------------------------------
    // Remove leftover JavaScript-looking fragments.
    // -----------------------------------------------------

    text = text.replace(
      /\bcontentFromId\b/gi,
      ""
    );

    text = text.replace(
      /\bencapsulate\b/gi,
      ""
    );

    // -----------------------------------------------------
    // Decode entities one final time.
    // -----------------------------------------------------

    try {

      const textarea =
        document.createElement("textarea");

      textarea.innerHTML = text;

      text = textarea.value;

    } catch (error) {

      console.warn(
        "Final entity decoding failed:",
        error
      );

    }

    // -----------------------------------------------------
    // Normalize whitespace.
    // -----------------------------------------------------

    text = text
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .replace(/[ \t]+/g, " ")
      .replace(/[ \t]*\n[ \t]*/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    // -----------------------------------------------------
    // Remove leftover punctuation-only endings.
    // -----------------------------------------------------

    text = text.replace(
      /[\s;,:]+$/,
      ""
    ).trim();

    console.log(
      "FINAL CLEAN WORK NOTE BODY:",
      text
    );

    return text;
  }

  // -------------------------------------------------------
  // FIND ACTIVITY CARDS
  // -------------------------------------------------------

  const cards = document.querySelectorAll(
    "#sn_form_inline_stream_entries li.h-card, .h-card"
  );

  console.log(
    "========== WORK NOTES =========="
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

    const normalizedType =
      rawType
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

    if (
      !normalizedType.includes("work notes")
    ) {
      return;
    }

    // -----------------------------------------------------
    // AUTHOR
    // -----------------------------------------------------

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

    // -----------------------------------------------------
    // DATE
    // -----------------------------------------------------

    const date =
      card
        .querySelector(".date-calendar")
        ?.innerText
        ?.trim() ||
      rawType
        .replace(/work notes/i, "")
        .replace("•", "")
        .trim();

    // -----------------------------------------------------
    // GET RAW BODY
    // -----------------------------------------------------

    let rawBody = "";

    const summary =
      card.querySelector(
        ".sn-card-component_summary"
      );

    if (summary) {

      rawBody =
        summary.innerHTML ||
        summary.textContent ||
        "";

    }

    // -----------------------------------------------------
    // FALLBACK
    // -----------------------------------------------------

    if (!rawBody) {

      const records =
        card.querySelector(
          ".sn-card-component_records"
        );

      if (records) {

        rawBody =
          records.innerHTML ||
          records.textContent ||
          "";

      }

    }

    // -----------------------------------------------------
    // OTHER FALLBACK SELECTORS
    // -----------------------------------------------------

    if (!rawBody) {

      const selectors = [
        ".sn-card-component-content",
        ".sn-card-component-body",
        ".sn-card-component-text",
        ".sn-card-component-description"
      ];

      for (
        const selector of selectors
      ) {

        const element =
          card.querySelector(selector);

        if (
          element &&
          (
            element.innerHTML ||
            element.textContent
          )
        ) {

          rawBody =
            element.innerHTML ||
            element.textContent ||
            "";

          break;

        }

      }

    }

    // -----------------------------------------------------
    // CLEAN THE BODY RIGHT HERE
    // -----------------------------------------------------

    const body =
      cleanBody(rawBody);

    // -----------------------------------------------------
    // ONLY ADD CLEAN DATA
    // -----------------------------------------------------

    notes.push({
      author: author,
      date: date,
      body: body
    });

    console.log(
      "CLEAN WORK NOTE:",
      {
        author,
        date,
        body
      }
    );

  });

  console.log(
    "========== FINAL WORK NOTES =========="
  );

  console.log(
    "TOTAL WORK NOTES:",
    notes.length
  );

  console.table(notes);

  return notes;
}'''

# ---------------------------------------------------------
# FIND EXISTING getWorkNotes()
# ---------------------------------------------------------

pattern = re.compile(
    r"function\s+getWorkNotes\s*\(\s*\)\s*\{.*?\n\}",
    re.DOTALL
)

matches = list(pattern.finditer(text))

if len(matches) == 0:
    raise SystemExit(
        "ERROR: getWorkNotes() was not found."
    )

if len(matches) > 1:
    raise SystemExit(
        f"ERROR: Found {len(matches)} getWorkNotes() functions. "
        "Stopping to avoid damaging the file."
    )

match = matches[0]

print(
    "Found existing getWorkNotes() function."
)

# ---------------------------------------------------------
# REPLACE
# ---------------------------------------------------------

text = (
    text[:match.start()]
    + new_function
    + text[match.end():]
)

FILE.write_text(
    text,
    encoding="utf-8"
)

# ---------------------------------------------------------
# VALIDATION
# ---------------------------------------------------------

updated = FILE.read_text(
    encoding="utf-8"
)

count = len(
    re.findall(
        r"function\s+getWorkNotes\s*\(",
        updated
    )
)

print()
print("========== VALIDATION ==========")
print(
    f"getWorkNotes() definitions: {count}"
)

checks = [
    "function getWorkNotes()",
    "cleanBody(value)",
    "FINAL CLEAN WORK NOTE BODY:",
    "TOTAL WORK NOTES:",
    "sn-card-component_summary",
    "encapsulate",
    "contentFromId",
    "journal-content-value_"
]

for check in checks:

    if check in updated:
        print(f"OK: {check}")
    else:
        print(f"WARNING: Missing {check}")

print()
print("DONE.")
print()
print("Now run:")
print("  git diff --check")
print("  npm run build")

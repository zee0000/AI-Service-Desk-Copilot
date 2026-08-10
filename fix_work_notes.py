from pathlib import Path
from datetime import datetime
import re
import shutil

ROOT = Path.cwd()
FILE = ROOT / "src/content/content.js"

if not FILE.exists():
    raise SystemExit(f"ERROR: {FILE} not found.")

text = FILE.read_text(encoding="utf-8")

# ---------------------------------------------------------
# BACKUP
# ---------------------------------------------------------

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = FILE.with_name(
    f"content.js.backup_worknotes_{timestamp}"
)

shutil.copy2(FILE, backup)

print(f"Backup created: {backup}")

# ---------------------------------------------------------
# NEW WORK NOTES FUNCTION
# ---------------------------------------------------------

new_function = r'''function getWorkNotes() {
  const notes = [];

  const cards = document.querySelectorAll(
    "#sn_form_inline_stream_entries li.h-card, .h-card"
  );

  console.log("========== WORK NOTES SCAN ==========");
  console.log("Activity cards found:", cards.length);

  cards.forEach((card, index) => {
    const timeElement =
      card.querySelector(".sn-card-component-time");

    const rawType =
      timeElement?.innerText?.trim() ||
      timeElement?.textContent?.trim() ||
      "";

    const normalizedType = rawType
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();

    console.log(`WORK NOTE CARD ${index}:`, {
      rawType,
      normalizedType,
      card,
    });

    if (!normalizedType.includes("work notes")) {
      return;
    }

    const author =
      card.querySelector(".sn-card-component-createdby")
        ?.innerText?.trim() ||
      card.querySelector(".sn-card-component-createdby")
        ?.textContent?.trim() ||
      "";

    const date =
      card.querySelector(".date-calendar")
        ?.innerText?.trim() ||
      rawType
        .replace(/work notes/i, "")
        .replace("•", "")
        .trim();

    let body =
      card.querySelector(".sn-card-component_summary")
        ?.innerText?.trim() ||
      "";

    // Fallback 1
    if (!body) {
      const summary =
        card.querySelector(".sn-card-component_summary");

      if (summary) {
        body = summary.textContent?.trim() || "";
      }
    }

    // Fallback 2
    if (!body) {
      const records =
        card.querySelector(".sn-card-component_records");

      if (records) {
        body = records.innerText?.trim() || "";
      }
    }

    // Fallback 3
    if (!body) {
      const possibleBodySelectors = [
        ".sn-stream-input-decorator",
        ".sn-card-component-content",
        ".sn-card-component-body",
        ".sn-card-component-text",
        ".sn-card-component-description"
      ];

      for (const selector of possibleBodySelectors) {
        const element = card.querySelector(selector);

        if (element?.innerText?.trim()) {
          body = element.innerText.trim();
          break;
        }
      }
    }

    // Last fallback
    if (!body) {
      const cardText =
        card.innerText
          ?.replace(rawType, "")
          ?.replace(author, "")
          ?.trim();

      if (cardText) {
        body = cardText;
      }
    }

    notes.push({
      author,
      date,
      body,
    });

    console.log(`WORK NOTE ${notes.length}:`, {
      author,
      date,
      body,
    });
  });

  console.log("========== WORK NOTES RESULT ==========");
  console.log("TOTAL WORK NOTES:", notes.length);
  console.table(notes);

  return notes;
}'''

# ---------------------------------------------------------
# LOCATE EXISTING FUNCTION
# ---------------------------------------------------------

pattern = re.compile(
    r"function\s+getWorkNotes\s*\(\s*\)\s*\{.*?\n\}",
    re.DOTALL
)

match = pattern.search(text)

if not match:
    raise SystemExit(
        "ERROR: Existing getWorkNotes() function was not found."
    )

old_function = match.group(0)

print(
    "Existing getWorkNotes() found at "
    f"characters {match.start()} - {match.end()}"
)

# ---------------------------------------------------------
# REPLACE FUNCTION
# ---------------------------------------------------------

text = (
    text[:match.start()]
    + new_function
    + text[match.end():]
)

FILE.write_text(text, encoding="utf-8")

print("getWorkNotes() replaced successfully.")

# ---------------------------------------------------------
# VALIDATION
# ---------------------------------------------------------

updated = FILE.read_text(encoding="utf-8")

count = len(
    re.findall(
        r"function\s+getWorkNotes\s*\(",
        updated
    )
)

print()
print("========== VALIDATION ==========")
print(f"getWorkNotes() definitions found: {count}")

if count != 1:
    print("WARNING: Expected exactly one getWorkNotes() function.")
else:
    print("OK: Exactly one getWorkNotes() function exists.")

required = [
    'normalizedType.includes("work notes")',
    'TOTAL WORK NOTES:',
    '.sn-card-component-createdby',
    '.sn-card-component_summary',
    '.sn-card-component_records',
]

for item in required:
    if item in updated:
        print(f"OK: {item}")
    else:
        print(f"WARNING: Missing {item}")

print()
print("DONE.")
print()
print("Next commands:")
print("  git diff --check")
print("  npm run build")

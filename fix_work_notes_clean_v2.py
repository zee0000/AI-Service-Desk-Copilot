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
    f"content.js.backup_worknotes_clean_v2_{timestamp}"
)

shutil.copy2(FILE, backup)

print(f"Backup created: {backup}")

# ---------------------------------------------------------
# NEW CLEANER
# ---------------------------------------------------------

new_cleaner = r'''function cleanWorkNoteBody(value) {
  if (!value) return "";

  let text = String(value).trim();

  console.log("WORK NOTE RAW BODY:", text);

  // -------------------------------------------------------
  // STEP 1
  // Decode escaped HTML entities first.
  //
  // Example:
  // &lt;br /&gt;
  // becomes:
  // <br />
  // -------------------------------------------------------

  try {
    const decoder = document.createElement("textarea");
    decoder.innerHTML = text;
    text = decoder.value;
  } catch (error) {
    console.warn(
      "Initial Work Notes entity decoding failed:",
      error
    );
  }

  // -------------------------------------------------------
  // STEP 2
  // Remove ServiceNow internal journal functions.
  // -------------------------------------------------------

  text = text.replace(
    /encapsulate\s*\(\s*journal-content-value_[^)]*\)\s*\)?/gi,
    ""
  );

  text = text.replace(
    /contentFromId\s*\(\s*journal-content-value_[^)]*\)\s*\)?/gi,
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

  // -------------------------------------------------------
  // STEP 3
  // Parse the NOW-decoded HTML.
  // -------------------------------------------------------

  try {
    const parser = new DOMParser();

    const doc = parser.parseFromString(
      text,
      "text/html"
    );

    // Remove scripts/styles.
    doc
      .querySelectorAll("script, style")
      .forEach((element) => element.remove());

    // Replace links with their visible text.
    doc
      .querySelectorAll("a")
      .forEach((link) => {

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

    // Get clean visible text.
    text =
      doc.body?.innerText ||
      doc.body?.textContent ||
      text;

  } catch (error) {
    console.warn(
      "Work Notes HTML parsing failed:",
      error
    );
  }

  // -------------------------------------------------------
  // STEP 4
  // Decode entities one more time.
  // -------------------------------------------------------

  try {
    const decoder = document.createElement("textarea");
    decoder.innerHTML = text;
    text = decoder.value;
  } catch (error) {
    console.warn(
      "Second Work Notes entity decoding failed:",
      error
    );
  }

  // -------------------------------------------------------
  // STEP 5
  // Remove any remaining HTML tags.
  // -------------------------------------------------------

  text = text.replace(
    /<br\s*\/?>/gi,
    "\n"
  );

  text = text.replace(
    /<\/p>/gi,
    "\n"
  );

  text = text.replace(
    /<[^>]*>/g,
    " "
  );

  // -------------------------------------------------------
  // STEP 6
  // Remove ServiceNow internal fragments again.
  // -------------------------------------------------------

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

  // -------------------------------------------------------
  // STEP 7
  // Remove common leftover punctuation created by
  // the ServiceNow journal metadata.
  // -------------------------------------------------------

  text = text.replace(
    /\s*;\s*$/g,
    ""
  );

  text = text.replace(
    /\s*\)\s*;\s*$/g,
    ""
  );

  // -------------------------------------------------------
  // STEP 8
  // Normalize whitespace.
  // -------------------------------------------------------

  text = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  console.log(
    "WORK NOTE CLEANED BODY:",
    text
  );

  return text;
}'''

# ---------------------------------------------------------
# FIND EXISTING CLEANER
# ---------------------------------------------------------

pattern = re.compile(
    r"function\s+cleanWorkNoteBody\s*\(\s*value\s*\)\s*\{.*?\n\}",
    re.DOTALL
)

match = pattern.search(text)

if not match:
    raise SystemExit(
        "ERROR: cleanWorkNoteBody() was not found."
    )

print(
    "Existing cleanWorkNoteBody() found."
)

# ---------------------------------------------------------
# REPLACE
# ---------------------------------------------------------

text = (
    text[:match.start()]
    + new_cleaner
    + text[match.end():]
)

FILE.write_text(
    text,
    encoding="utf-8"
)

print(
    "cleanWorkNoteBody() replaced successfully."
)

# ---------------------------------------------------------
# VALIDATION
# ---------------------------------------------------------

updated = FILE.read_text(
    encoding="utf-8"
)

clean_count = len(
    re.findall(
        r"function\s+cleanWorkNoteBody\s*\(",
        updated
    )
)

get_count = len(
    re.findall(
        r"function\s+getWorkNotes\s*\(",
        updated
    )
)

print()
print("========== VALIDATION ==========")
print(
    f"cleanWorkNoteBody() definitions: {clean_count}"
)
print(
    f"getWorkNotes() definitions: {get_count}"
)

checks = [
    "DOMParser",
    "encapsulate",
    "contentFromId",
    "journal-content-value_",
    "querySelectorAll(\"a\")",
    "textContent",
]

for check in checks:
    if check in updated:
        print(f"OK: {check}")
    else:
        print(f"WARNING: Missing {check}")

if clean_count != 1:
    print(
        "WARNING: Expected exactly one cleanWorkNoteBody()."
    )

if get_count != 1:
    print(
        "WARNING: Expected exactly one getWorkNotes()."
    )

print()
print("DONE.")
print()
print("Next:")
print("  git diff --check")
print("  npm run build")

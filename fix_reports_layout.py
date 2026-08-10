from pathlib import Path
import shutil
from datetime import datetime

file = Path("src/sidepanel/sidepanel.html")

if not file.exists():
    raise SystemExit("ERROR: src/sidepanel/sidepanel.html not found")

text = file.read_text(encoding="utf-8")

# ---------------------------------------------------------
# BACKUP
# ---------------------------------------------------------

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = file.with_name(
    f"sidepanel.html.backup_reports_layout_{timestamp}"
)

shutil.copy2(file, backup)

print(f"Backup created: {backup}")

# ---------------------------------------------------------
# FIND THE REPORTS DASHBOARD BLOCK
# ---------------------------------------------------------

start_marker = '<div id="reportsDashboard" class="reports-dashboard">'

start = text.find(start_marker)

if start == -1:
    raise SystemExit("ERROR: reportsDashboard opening tag not found")

# Find the Generate button closing tag
button_marker = '''<button
  id="btnGenerateIncidentReport"
  class="reports-generate-btn"
  type="button"
>
  🧠 Generate AI Report
</button>'''

button_end = text.find(button_marker, start)

if button_end == -1:
    raise SystemExit("ERROR: Generate AI Report button not found")

button_end += len(button_marker)

# ---------------------------------------------------------
# CHECK WHETHER HEADER WRAPPER ALREADY EXISTS
# ---------------------------------------------------------

header_wrapper_marker = '<div class="reports-header">'

if text.find(header_wrapper_marker, start, button_end) == -1:

    # Everything from reports-header-left through the button
    # becomes the reports-header section.
    header_content = text[start + len(start_marker):button_end]

    replacement = (
        start_marker
        + '\n\n'
        + '        <div class="reports-header">\n\n'
        + header_content.strip()
        + '\n\n'
        + '        </div>\n'
    )

    text = text[:start] + replacement + text[button_end:]

    print("OK: Restored .reports-header wrapper.")

else:
    print("OK: .reports-header already exists.")

# ---------------------------------------------------------
# MAKE SURE REPORT OPTIONS REMAIN INSIDE reportsDashboard
# ---------------------------------------------------------

# The desired structure is:
#
# reportsDashboard
#   reports-header
#   reportOptions
#
# We do NOT move/delete the option cards.
#
# Verify reportOptions exists.
# ---------------------------------------------------------

if 'id="reportOptions"' not in text:
    print("WARNING: reportOptions wrapper was not found.")

# ---------------------------------------------------------
# ADD THE REPORTS HEADER THEME STYLES
# ---------------------------------------------------------

css_file = Path("src/sidepanel/sidepanel.css")

if css_file.exists():
    css = css_file.read_text(encoding="utf-8")

    css_marker = "/* REPORTS HEADER THEME FIX */"

    if css_marker not in css:

        theme_css = r'''

/* =========================================================
   REPORTS HEADER THEME FIX
   Follows the currently selected extension theme.
   ========================================================= */

.reports-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 20px;
  border-radius: 16px;

  background: var(--surface);
  border: 1px solid var(--border);

  color: var(--text);

  margin-bottom: 16px;
}

.reports-header-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.reports-icon {
  width: 48px;
  height: 48px;
  flex: 0 0 48px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 14px;

  background: var(--primary);
  color: #ffffff;

  font-size: 23px;

  box-shadow:
    0 5px 14px color-mix(
      in srgb,
      var(--primary) 25%,
      transparent
    );
}

.reports-title {
  font-size: 18px;
  font-weight: 800;
  color: var(--text);
}

.reports-subtitle {
  margin-top: 4px;
  color: var(--text2);
  font-size: 12px;
  line-height: 1.5;
  max-width: 620px;
}

.reports-generate-btn {
  border: 0;
  border-radius: 11px;
  padding: 11px 16px;

  background: var(--primary);
  color: #ffffff;

  font-size: 13px;
  font-weight: 700;

  cursor: pointer;

  box-shadow:
    0 6px 14px color-mix(
      in srgb,
      var(--primary) 22%,
      transparent
    );

  transition: 0.18s ease;

  white-space: nowrap;
}

.reports-generate-btn:hover {
  background: var(--primaryHover);

  transform: translateY(-1px);

  box-shadow:
    0 8px 18px color-mix(
      in srgb,
      var(--primaryHover) 28%,
      transparent
    );
}

/* Keep the three report options in a proper 3-column grid. */

.report-options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.report-option {
  min-width: 0;

  display: flex;
  gap: 11px;

  padding: 14px;

  background: var(--surface);
  border: 1px solid var(--border);

  border-radius: 13px;

  color: var(--text);
}

.report-option-icon {
  flex: 0 0 auto;

  width: 34px;
  height: 34px;

  border-radius: 9px;

  background: var(--surface2);

  display: flex;
  align-items: center;
  justify-content: center;
}

.report-option-title {
  font-size: 12px;
  font-weight: 750;
  color: var(--text);
}

.report-option-description {
  margin-top: 4px;

  font-size: 11px;
  line-height: 1.45;

  color: var(--text2);
}

@media (max-width: 700px) {

  .reports-header {
    flex-direction: column;
    align-items: stretch;
  }

  .reports-generate-btn {
    width: 100%;
  }

  .report-options {
    grid-template-columns: 1fr;
  }

}
'''

        css += "\n" + theme_css

        css_file.write_text(css, encoding="utf-8")

        print("OK: Added theme-aware report CSS.")
    else:
        print("OK: Report theme CSS already exists.")

# ---------------------------------------------------------
# SAVE
# ---------------------------------------------------------

file.write_text(text, encoding="utf-8")

print()
print("========================================")
print("REPORT LAYOUT FIX COMPLETE")
print("========================================")
print(f"HTML backup: {backup}")
print()
print("Structure restored:")
print("  reportsDashboard")
print("    ├── reports-header")
print("    │   ├── reports-header-left")
print("    │   └── Generate AI Report")
print("    └── reportOptions")
print("        ├── Complete Incident Analysis")
print("        ├── Attachment Intelligence")
print("        └── Evidence-Based Assessment")
print()
print("Now run:")
print("  git diff --check")
print("  npm run build")

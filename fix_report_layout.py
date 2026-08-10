from pathlib import Path
from datetime import datetime
import shutil
import re

ROOT = Path.cwd()
html = ROOT / "src/sidepanel/sidepanel.html"

if not html.exists():
    raise SystemExit(f"ERROR: {html} not found")

text = html.read_text(encoding="utf-8")

# ---------------------------------------------------------
# BACKUP
# ---------------------------------------------------------

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = html.with_name(
    f"sidepanel.html.backup_report_layout_{timestamp}"
)

shutil.copy2(html, backup)

print(f"Backup created: {backup}")

# ---------------------------------------------------------
# FIND REPORT DASHBOARD
# ---------------------------------------------------------

dashboard_start = text.find(
    '<div id="reportsDashboard" class="reports-dashboard">'
)

if dashboard_start == -1:
    raise SystemExit(
        "ERROR: reportsDashboard container was not found."
    )

# ---------------------------------------------------------
# FIND GENERATE BUTTON
# ---------------------------------------------------------

button_pattern = re.compile(
    r'(<button\s+'
    r'id="btnGenerateIncidentReport"'
    r'[^>]*>'
    r'.*?'
    r'</button>)',
    re.DOTALL
)

button_match = button_pattern.search(
    text,
    dashboard_start
)

if not button_match:
    raise SystemExit(
        "ERROR: btnGenerateIncidentReport button was not found."
    )

button_end = button_match.end()

# ---------------------------------------------------------
# CHECK WHAT COMES AFTER THE BUTTON
# ---------------------------------------------------------

after_button = text[button_end:]

# Remove whitespace only for checking
check = after_button.lstrip()

# ---------------------------------------------------------
# FIX CASE:
# REPORT OPTIONS ARE STILL INSIDE REPORTS DASHBOARD
# ---------------------------------------------------------

if check.startswith('<div class="report-option">'):

    print(
        "Found report options directly inside reportsDashboard."
    )

    insertion_position = (
        button_end +
        len(after_button) -
        len(check)
    )

    # Insert closing reportsDashboard container.
    text = (
        text[:insertion_position]
        + "\n\n</div>\n\n"
        + text[insertion_position:]
    )

    print(
        "FIX APPLIED: Closed reportsDashboard before "
        "the first report-option."
    )

else:
    print(
        "No direct report-option found after the "
        "Generate AI Report button."
    )

    # -----------------------------------------------------
    # SAFETY CHECK
    # -----------------------------------------------------

    # Look for the first report-option after the button.
    option_position = text.find(
        '<div class="report-option">',
        button_end
    )

    if option_position == -1:
        print(
            "WARNING: No report-option element found."
        )
    else:
        # Check the text between the button and option.
        between = text[button_end:option_position].strip()

        if "</div>" not in between:
            text = (
                text[:option_position]
                + "\n\n</div>\n\n"
                + text[option_position:]
            )

            print(
                "FIX APPLIED: Added missing closing "
                "reportsDashboard container."
            )
        else:
            print(
                "Layout structure appears to already "
                "contain a closing div."
            )

# ---------------------------------------------------------
# WRITE FILE
# ---------------------------------------------------------

html.write_text(text, encoding="utf-8")

print()
print("=========================================")
print("REPORT LAYOUT FIX COMPLETE")
print("=========================================")
print(f"File: {html}")
print(f"Backup: {backup}")
print()
print("Now run:")
print("  git diff --check")
print("  npm run build")
print()

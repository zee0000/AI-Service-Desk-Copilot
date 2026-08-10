from pathlib import Path
import shutil
from datetime import datetime

css_file = Path("src/sidepanel/sidepanel.css")

if not css_file.exists():
    raise SystemExit("ERROR: src/sidepanel/sidepanel.css not found")

# Backup
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup = css_file.with_name(
    f"sidepanel.css.backup_reports_dashboard_{timestamp}"
)

shutil.copy2(css_file, backup)

print(f"Backup created: {backup}")

css = css_file.read_text(encoding="utf-8")

marker = "/* REPORTS DASHBOARD FINAL LAYOUT FIX */"

if marker in css:
    print("Reports dashboard fix already exists.")
else:

    fix = r'''

/* =========================================================
   REPORTS DASHBOARD FINAL LAYOUT FIX
   The Reports dashboard must be a vertical container.
   The header goes full width.
   The three report options go underneath in a 3-column grid.
   ========================================================= */

#reportsDashboard {
  display: block !important;

  width: 100% !important;
  max-width: 100% !important;

  box-sizing: border-box !important;

  color: var(--text) !important;
}


/* ---------------------------------------------------------
   REPORT HEADER
   --------------------------------------------------------- */

#reportsDashboard .reports-header {
  display: flex !important;

  width: 100% !important;
  max-width: 100% !important;

  box-sizing: border-box !important;

  align-items: center !important;
  justify-content: space-between !important;

  gap: 18px !important;

  padding: 20px !important;

  margin: 0 0 16px 0 !important;

  border-radius: 16px !important;

  background: var(--surface) !important;

  border: 1px solid var(--border) !important;

  color: var(--text) !important;
}


/* ---------------------------------------------------------
   HEADER LEFT
   --------------------------------------------------------- */

#reportsDashboard .reports-header-left {
  display: flex !important;

  flex: 1 1 auto !important;

  min-width: 0 !important;

  align-items: center !important;

  gap: 14px !important;
}


/* ---------------------------------------------------------
   REPORT ICON
   --------------------------------------------------------- */

#reportsDashboard .reports-icon {
  flex: 0 0 48px !important;

  width: 48px !important;
  height: 48px !important;

  display: flex !important;

  align-items: center !important;
  justify-content: center !important;

  border-radius: 14px !important;

  background: var(--primary) !important;

  color: #ffffff !important;

  font-size: 23px !important;
}


/* ---------------------------------------------------------
   TITLE
   --------------------------------------------------------- */

#reportsDashboard .reports-title {
  color: var(--text) !important;

  font-size: 18px !important;

  font-weight: 800 !important;

  white-space: normal !important;
}


/* ---------------------------------------------------------
   SUBTITLE
   --------------------------------------------------------- */

#reportsDashboard .reports-subtitle {
  color: var(--text2) !important;

  margin-top: 4px !important;

  font-size: 12px !important;

  line-height: 1.5 !important;

  max-width: 620px !important;
}


/* ---------------------------------------------------------
   GENERATE BUTTON
   --------------------------------------------------------- */

#reportsDashboard .reports-generate-btn {
  flex: 0 0 auto !important;

  width: auto !important;

  min-width: 160px !important;

  white-space: nowrap !important;

  border: 0 !important;

  border-radius: 11px !important;

  padding: 11px 16px !important;

  background: var(--primary) !important;

  color: #ffffff !important;

  font-size: 13px !important;

  font-weight: 700 !important;

  cursor: pointer !important;
}

#reportsDashboard .reports-generate-btn:hover {
  background: var(--primaryHover) !important;
}


/* ---------------------------------------------------------
   REPORT OPTIONS
   --------------------------------------------------------- */

#reportsDashboard .report-options {
  display: grid !important;

  width: 100% !important;
  max-width: 100% !important;

  box-sizing: border-box !important;

  grid-template-columns:
    repeat(3, minmax(0, 1fr)) !important;

  gap: 12px !important;

  margin: 0 !important;
}


/* ---------------------------------------------------------
   INDIVIDUAL OPTION CARDS
   --------------------------------------------------------- */

#reportsDashboard .report-option {
  display: flex !important;

  width: auto !important;
  min-width: 0 !important;

  box-sizing: border-box !important;

  align-items: flex-start !important;

  gap: 11px !important;

  padding: 14px !important;

  background: var(--surface) !important;

  border: 1px solid var(--border) !important;

  border-radius: 13px !important;

  color: var(--text) !important;
}


/* ---------------------------------------------------------
   OPTION ICON
   --------------------------------------------------------- */

#reportsDashboard .report-option-icon {
  flex: 0 0 34px !important;

  width: 34px !important;
  height: 34px !important;

  display: flex !important;

  align-items: center !important;
  justify-content: center !important;

  border-radius: 9px !important;

  background: var(--surface2) !important;
}


/* ---------------------------------------------------------
   OPTION TEXT
   --------------------------------------------------------- */

#reportsDashboard .report-option-title {
  color: var(--text) !important;

  font-size: 12px !important;

  font-weight: 750 !important;
}

#reportsDashboard .report-option-description {
  color: var(--text2) !important;

  margin-top: 4px !important;

  font-size: 11px !important;

  line-height: 1.45 !important;
}


/* ---------------------------------------------------------
   MOBILE / NARROW SIDE PANEL
   --------------------------------------------------------- */

@media (max-width: 700px) {

  #reportsDashboard .reports-header {
    flex-direction: column !important;

    align-items: stretch !important;
  }

  #reportsDashboard .reports-generate-btn {
    width: 100% !important;
  }

  #reportsDashboard .report-options {
    grid-template-columns: 1fr !important;
  }

}

'''

    css += "\n" + fix

    css_file.write_text(css, encoding="utf-8")

    print("OK: Final Reports dashboard CSS added.")

print()
print("==============================================")
print("REPORTS DASHBOARD CSS FIX COMPLETE")
print("==============================================")
print()
print("The layout is now forced to:")
print()
print("  Reports")
print("      ↓")
print("  Full-width AI Incident Report Center")
print("      ↓")
print("  Complete Analysis | Attachment | Evidence")
print()
print("Theme variables are preserved.")
print()
print("Now run:")
print("  git diff --check")
print("  npm run build")

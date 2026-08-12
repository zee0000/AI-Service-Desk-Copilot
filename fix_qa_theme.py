from pathlib import Path
import shutil
from datetime import datetime

CSS = Path("src/sidepanel/sidepanel.css")

if not CSS.exists():
    raise SystemExit(f"ERROR: {CSS} not found")

content = CSS.read_text(encoding="utf-8")

# ---------------------------------------------------------
# BACKUP
# ---------------------------------------------------------

backup = CSS.with_name(
    f"sidepanel.css.backup-{datetime.now().strftime('%Y%m%d-%H%M%S')}"
)

shutil.copy2(CSS, backup)

print(f"Backup created: {backup}")

# ---------------------------------------------------------
# REMOVE PREVIOUS VERSION OF THIS PATCH
# ---------------------------------------------------------

START = "/* =========================================================\n   QA ANALYSIS — SELECTED THEME INTEGRATION\n   ========================================================= */"

if START in content:
    content = content.split(START)[0].rstrip() + "\n"

# ---------------------------------------------------------
# THEME-AWARE QA STYLING
# ---------------------------------------------------------

patch = r"""

/* =========================================================
   QA ANALYSIS — SELECTED THEME INTEGRATION
   =========================================================
   Uses the existing global theme variables:

   --surface
   --surface2
   --text
   --text2
   --border
   --primary
   --primaryHover
   --gradient-main
   --gradient-soft
   --gradient-button

   DO NOT hard-code QA colors here.
   ========================================================= */


/* ---------------------------------------------------------
   QA MAIN CARD
   --------------------------------------------------------- */

.qa-analysis-card {
  background: var(--surface) !important;
  border-color: var(--border) !important;
  color: var(--text) !important;
}


/* ---------------------------------------------------------
   QA DASHBOARD
   --------------------------------------------------------- */

.qa-analysis-dashboard {
  background: transparent !important;
  color: var(--text) !important;
}


/* ---------------------------------------------------------
   QA HEADER / HERO
   --------------------------------------------------------- */

.qa-header {
  background: var(--gradient-soft) !important;
  border-color: var(--border) !important;
  color: var(--text) !important;
}


/* Keep all header text theme-aware */

.qa-header *,
.qa-title,
.qa-subtitle {
  color: var(--text) !important;
}

.qa-subtitle {
  color: var(--text2) !important;
}


/* ---------------------------------------------------------
   QA HEADER ICON
   --------------------------------------------------------- */

.qa-icon {
  background: var(--gradient-button) !important;
  color: #ffffff !important;

  box-shadow:
    0 8px 20px color-mix(
      in srgb,
      var(--primary) 28%,
      transparent
    ) !important;
}


/* ---------------------------------------------------------
   UPLOAD SECTION
   --------------------------------------------------------- */

.qa-upload-section {
  background: transparent !important;
  color: var(--text) !important;
}


/* ---------------------------------------------------------
   AUDIO DROPZONE
   --------------------------------------------------------- */

.qa-audio-dropzone {
  background: var(--gradient-soft) !important;

  border-color: var(--border) !important;

  color: var(--text) !important;

  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease !important;
}


.qa-audio-dropzone:hover,
.qa-audio-dropzone:focus,
.qa-audio-dropzone.dragover {
  border-color: var(--primary) !important;

  background:
    linear-gradient(
      135deg,
      color-mix(
        in srgb,
        var(--surface) 78%,
        var(--primary) 22%
      ),
      var(--surface2)
    ) !important;

  box-shadow:
    0 8px 24px color-mix(
      in srgb,
      var(--primary) 18%,
      transparent
    ) !important;
}


/* ---------------------------------------------------------
   UPLOAD ICON
   --------------------------------------------------------- */

.qa-upload-icon {
  background: var(--gradient-soft) !important;

  color: var(--primary) !important;

  border: 1px solid var(--border) !important;

  box-shadow:
    0 6px 16px color-mix(
      in srgb,
      var(--primary) 14%,
      transparent
    ) !important;
}


/* ---------------------------------------------------------
   UPLOAD TEXT
   --------------------------------------------------------- */

.qa-upload-title {
  color: var(--text) !important;
}

.qa-upload-description,
.qa-upload-formats {
  color: var(--text2) !important;
}


/* ---------------------------------------------------------
   CHOOSE AUDIO FILE BUTTON
   --------------------------------------------------------- */

.qa-upload-btn {
  background: var(--gradient-button) !important;

  border-color: transparent !important;

  color: #ffffff !important;

  box-shadow:
    0 8px 18px color-mix(
      in srgb,
      var(--primary) 24%,
      transparent
    ) !important;
}


.qa-upload-btn:hover {
  background: var(--gradient-main) !important;

  color: #ffffff !important;

  box-shadow:
    0 10px 22px color-mix(
      in srgb,
      var(--primary) 32%,
      transparent
    ) !important;
}


/* ---------------------------------------------------------
   SELECTED AUDIO
   --------------------------------------------------------- */

.qa-selected-audio {
  background: var(--surface2) !important;

  border-color: var(--border) !important;

  color: var(--text) !important;
}


.qa-selected-audio-icon {
  background: var(--gradient-soft) !important;

  color: var(--primary) !important;

  border-color: var(--border) !important;
}


.qa-selected-audio-name {
  color: var(--text) !important;
}


.qa-selected-audio-meta {
  color: var(--text2) !important;
}


/* ---------------------------------------------------------
   REMOVE AUDIO
   --------------------------------------------------------- */

.qa-remove-audio-btn {
  background: var(--surface2) !important;

  border-color: var(--border) !important;

  color: var(--text2) !important;
}


.qa-remove-audio-btn:hover {
  background: var(--surface) !important;

  border-color: var(--primary) !important;

  color: var(--primary) !important;
}


/* ---------------------------------------------------------
   GENERATE QA AREA
   --------------------------------------------------------- */

.qa-generate-area {
  background: transparent !important;

  color: var(--text) !important;
}


/* ---------------------------------------------------------
   GENERATE QA REPORT BUTTON
   --------------------------------------------------------- */

.qa-generate-btn {
  background: var(--gradient-button) !important;

  border-color: transparent !important;

  color: #ffffff !important;

  box-shadow:
    0 10px 24px color-mix(
      in srgb,
      var(--primary) 28%,
      transparent
    ) !important;
}


.qa-generate-btn:hover:not(:disabled) {
  background: var(--gradient-main) !important;

  color: #ffffff !important;

  box-shadow:
    0 12px 28px color-mix(
      in srgb,
      var(--primary) 36%,
      transparent
    ) !important;

  transform: translateY(-1px);
}


.qa-generate-btn:disabled {
  background: var(--surface2) !important;

  border-color: var(--border) !important;

  color: var(--text2) !important;

  box-shadow: none !important;
}


/* ---------------------------------------------------------
   GENERATE NOTE
   --------------------------------------------------------- */

.qa-generate-note {
  color: var(--text2) !important;
}


/* ---------------------------------------------------------
   QA LOADING
   --------------------------------------------------------- */

.qa-loading {
  background: var(--surface) !important;

  border-color: var(--border) !important;

  color: var(--text) !important;
}


.qa-loading-spinner {
  border-color: var(--border) !important;

  border-top-color: var(--primary) !important;

  border-right-color: var(--primary) !important;
}


.qa-loading-title {
  color: var(--text) !important;
}


.qa-loading-status {
  color: var(--text2) !important;
}


/* ---------------------------------------------------------
   QA RESULT
   --------------------------------------------------------- */

.qa-result {
  background: var(--surface) !important;

  border-color: var(--border) !important;

  color: var(--text) !important;
}


/* ---------------------------------------------------------
   QA RESULT TOOLBAR
   --------------------------------------------------------- */

.qa-result-toolbar {
  background: var(--surface2) !important;

  border-color: var(--border) !important;

  color: var(--text) !important;
}


.qa-result-title {
  color: var(--text) !important;
}


.qa-result-meta {
  color: var(--text2) !important;
}


/* ---------------------------------------------------------
   QA EXPORT ACTIONS
   --------------------------------------------------------- */

.qa-export-actions {
  color: var(--text) !important;
}


/* ---------------------------------------------------------
   QA EXPORT BUTTONS
   --------------------------------------------------------- */

.qa-export-btn {
  background: var(--surface) !important;

  border-color: var(--border) !important;

  color: var(--text) !important;
}


.qa-export-btn:hover:not(:disabled) {
  background: var(--gradient-soft) !important;

  border-color: var(--primary) !important;

  color: var(--primary) !important;
}


.qa-export-btn:disabled {
  background: var(--surface2) !important;

  border-color: var(--border) !important;

  color: var(--text2) !important;

  opacity: 0.55 !important;
}


/* ---------------------------------------------------------
   QA EXPORT BUTTON ACCENTS
   --------------------------------------------------------- */

.qa-export-btn.word,
.qa-export-btn.pdf,
.qa-export-btn.excel {
  border-color: var(--border) !important;
}


/* ---------------------------------------------------------
   ACCESSIBILITY / FOCUS
   --------------------------------------------------------- */

.qa-upload-btn:focus-visible,
.qa-generate-btn:focus-visible,
.qa-remove-audio-btn:focus-visible,
.qa-export-btn:focus-visible,
.qa-audio-dropzone:focus-visible {
  outline: 2px solid var(--primary) !important;

  outline-offset: 2px !important;
}


/* ---------------------------------------------------------
   QA MOBILE
   --------------------------------------------------------- */

@media (max-width: 700px) {

  .qa-header {
    background: var(--gradient-soft) !important;
  }

  .qa-audio-dropzone {
    background: var(--gradient-soft) !important;
  }

}
"""

content = content.rstrip() + "\n" + patch.strip() + "\n"

CSS.write_text(content, encoding="utf-8")

print("==============================================")
print("QA THEME PATCH APPLIED SUCCESSFULLY")
print("==============================================")
print(f"CSS file : {CSS}")
print(f"Backup   : {backup}")
print()
print("QA now uses:")
print("  --surface")
print("  --surface2")
print("  --text")
print("  --text2")
print("  --border")
print("  --primary")
print("  --primaryHover")
print("  --gradient-main")
print("  --gradient-soft")
print("  --gradient-button")
print()
print("No HTML or JavaScript was modified.")
print("==============================================")

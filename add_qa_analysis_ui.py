from pathlib import Path
from datetime import datetime
import re
import shutil
import sys

ROOT = Path("src/sidepanel")
HTML = ROOT / "sidepanel.html"
CSS = ROOT / "sidepanel.css"
JS = ROOT / "sidepanel.js"

for path in (HTML, CSS, JS):
    if not path.exists():
        print(f"ERROR: Missing file: {path}")
        sys.exit(1)

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

# ---------------------------------------------------------
# BACKUPS
# ---------------------------------------------------------

for path in (HTML, CSS, JS):
    backup = path.with_suffix(path.suffix + f".backup_{timestamp}")
    shutil.copy2(path, backup)
    print(f"Backup created: {backup}")

# ---------------------------------------------------------
# QA HTML
# ---------------------------------------------------------

QA_HTML = r'''
      <!-- =====================================================
           AI CALL QA ANALYSIS
           ===================================================== -->

      <div class="dashboard-card dashboard-full qa-analysis-card">

        <div class="dashboard-card-header">
          <div class="dashboard-card-title">
            🎧 QA Analysis
          </div>
        </div>

        <div id="qaAnalysisDashboard" class="qa-analysis-dashboard">

          <!-- QA HEADER -->
          <div class="qa-header">

            <div class="qa-header-left">

              <div class="qa-icon">
                🎧
              </div>

              <div>
                <div class="qa-title">
                  Automatic Call Quality Assurance
                </div>

                <div class="qa-subtitle">
                  Upload an agent call recording and evaluate the call
                  against the closed incident and QA standards.
                </div>
              </div>

            </div>

          </div>


          <!-- AUDIO UPLOAD -->
          <div class="qa-upload-section">

            <input
              id="qaAudioInput"
              type="file"
              accept=".mp3,.wav,.m4a,.mp4,.aac,.ogg,.webm,audio/*"
              hidden
            />

            <div
              id="qaAudioDropZone"
              class="qa-audio-dropzone"
              tabindex="0"
              role="button"
              aria-label="Upload agent call recording"
            >

              <div class="qa-upload-icon">
                🎵
              </div>

              <div class="qa-upload-title">
                Upload Agent Call Recording
              </div>

              <div class="qa-upload-description">
                Drag and drop an audio file here or choose a file
                from your computer.
              </div>

              <button
                id="btnChooseQAAudio"
                class="qa-upload-btn"
                type="button"
              >
                🎧 Choose Audio File
              </button>

              <div class="qa-upload-formats">
                MP3 • WAV • M4A • MP4 • AAC • OGG • WebM
              </div>

            </div>


            <!-- SELECTED AUDIO -->
            <div
              id="qaSelectedAudio"
              class="qa-selected-audio hidden"
            >

              <div class="qa-selected-audio-icon">
                🎵
              </div>

              <div class="qa-selected-audio-info">

                <div
                  id="qaAudioFileName"
                  class="qa-selected-audio-name"
                >
                  —
                </div>

                <div
                  id="qaAudioFileMeta"
                  class="qa-selected-audio-meta"
                >
                  —
                </div>

              </div>

              <button
                id="btnRemoveQAAudio"
                class="qa-remove-audio-btn"
                type="button"
                title="Remove audio"
              >
                ✕
              </button>

            </div>

          </div>


          <!-- GENERATE -->
          <div class="qa-generate-area">

            <button
              id="btnGenerateQAReport"
              class="qa-generate-btn"
              type="button"
              disabled
            >
              🧠 Generate QA Report
            </button>

            <div class="qa-generate-note">
              The current incident and its available evidence will be
              evaluated together with the uploaded call recording.
            </div>

          </div>


          <!-- LOADING -->
          <div
            id="qaLoading"
            class="qa-loading hidden"
          >

            <div class="qa-loading-spinner"></div>

            <div>
              <div class="qa-loading-title">
                Analyzing Call...
              </div>

              <div
                id="qaLoadingStatus"
                class="qa-loading-status"
              >
                Preparing audio for QA evaluation.
              </div>
            </div>

          </div>


          <!-- RESULT / EXPORTS -->
          <div
            id="qaResult"
            class="qa-result hidden"
          >

            <div class="qa-result-toolbar">

              <div>

                <div class="qa-result-title">
                  QA Evaluation Complete
                </div>

                <div
                  id="qaResultMeta"
                  class="qa-result-meta"
                >
                  AI-assisted call quality evaluation
                </div>

              </div>

              <div class="qa-export-actions">

                <button
                  id="btnExportQAWord"
                  class="qa-export-btn word"
                  type="button"
                  disabled
                >
                  📝 Word
                </button>

                <button
                  id="btnExportQAPDF"
                  class="qa-export-btn pdf"
                  type="button"
                  disabled
                >
                  📄 PDF
                </button>

                <button
                  id="btnExportQAExcel"
                  class="qa-export-btn excel"
                  type="button"
                  disabled
                >
                  📊 Excel
                </button>

              </div>

            </div>

          </div>

        </div>

      </div>
'''

# ---------------------------------------------------------
# INSERT HTML AFTER THE REPORTS DASHBOARD CARD
# ---------------------------------------------------------

html = HTML.read_text(encoding="utf-8")

if 'id="qaAnalysisDashboard"' in html:
    print("QA Analysis UI already exists. Skipping HTML insertion.")
else:
    reports_start = html.find('<div id="reportsDashboard" class="reports-dashboard">')

    if reports_start == -1:
        print("ERROR: reportsDashboard marker not found.")
        sys.exit(1)

    # Find the matching closing </div> for reportsDashboard.
    tag_pattern = re.compile(r'<div\b[^>]*>|</div\s*>', re.I)

    depth = 0
    reports_end = None

    for match in tag_pattern.finditer(html, reports_start):
        token = match.group(0).lower()

        if token.startswith("<div"):
            depth += 1
        else:
            depth -= 1

            if depth == 0:
                reports_end = match.end()
                break

    if reports_end is None:
        print("ERROR: Could not locate closing tag for reportsDashboard.")
        sys.exit(1)

    # The reportsDashboard is inside the Reports dashboard-card.
    # Insert QA immediately after the entire Reports dashboard-card.
    card_end_pattern = re.compile(r'</div\s*>', re.I)

    depth = 0
    card_end = None

    for match in card_end_pattern.finditer(html, reports_end):
        # We need the next closing div that closes the dashboard-card.
        # Verify that this closing tag is followed by another dashboard
        # section or the next recognizable dashboard element.
        tail = html[match.end():match.end() + 500]

        if "dashboard-card" in tail or "dashboard-full" in tail:
            card_end = match.end()
            break

    # Safer fallback:
    # Find the dashboard-card opening immediately before reportsDashboard,
    # then use balanced div counting from that opening.
    if card_end is None:
        card_open = html.rfind('<div class="dashboard-card dashboard-full">', 0, reports_start)

        if card_open == -1:
            print("ERROR: Could not locate Reports dashboard-card.")
            sys.exit(1)

        depth = 0
        for match in tag_pattern.finditer(html, card_open):
            token = match.group(0).lower()

            if token.startswith("<div"):
                depth += 1
            else:
                depth -= 1

                if depth == 0:
                    card_end = match.end()
                    break

    if card_end is None:
        print("ERROR: Could not determine end of Reports dashboard-card.")
        sys.exit(1)

    html = html[:card_end] + "\n\n" + QA_HTML + html[card_end:]

    HTML.write_text(html, encoding="utf-8")

    print("HTML: QA Analysis section added successfully.")

# ---------------------------------------------------------
# QA CSS
# ---------------------------------------------------------

QA_CSS = r'''

/* =========================================================
   AI CALL QA ANALYSIS
   ========================================================= */

.qa-analysis-card {
  overflow: hidden;
}

.qa-analysis-dashboard {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* HEADER */

.qa-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 20px;
  border-radius: 16px;
  background:
    linear-gradient(
      135deg,
      rgba(14, 165, 233, 0.10),
      rgba(99, 102, 241, 0.08),
      rgba(168, 85, 247, 0.06)
    );
  border: 1px solid rgba(99, 102, 241, 0.16);
}

.qa-header-left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.qa-icon {
  width: 48px;
  height: 48px;
  flex: 0 0 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  background:
    linear-gradient(
      135deg,
      #0ea5e9,
      #6366f1,
      #a855f7
    );
  color: white;
  font-size: 22px;
  box-shadow:
    0 7px 18px rgba(99, 102, 241, 0.24);
}

.qa-title {
  font-size: 18px;
  font-weight: 800;
  color: #16213a;
}

.qa-subtitle {
  margin-top: 4px;
  color: #64748b;
  font-size: 12px;
  line-height: 1.5;
  max-width: 680px;
}

/* UPLOAD */

.qa-upload-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.qa-audio-dropzone {
  min-height: 185px;
  padding: 28px 20px;
  border-radius: 15px;
  border: 1.5px dashed #cbd5e1;
  background:
    linear-gradient(
      135deg,
      #f8fbff,
      #f8f7ff,
      #ffffff
    );
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  cursor: pointer;
  transition: 0.18s ease;
  outline: none;
}

.qa-audio-dropzone:hover,
.qa-audio-dropzone:focus {
  border-color: #6366f1;
  background:
    linear-gradient(
      135deg,
      #f0f9ff,
      #eef2ff,
      #faf5ff
    );
  box-shadow:
    0 7px 20px rgba(99, 102, 241, 0.10);
}

.qa-audio-dropzone.dragover {
  border-color: #8b5cf6;
  background:
    linear-gradient(
      135deg,
      #e0f2fe,
      #eef2ff,
      #f5f3ff
    );
  transform: translateY(-1px);
}

.qa-upload-icon {
  width: 50px;
  height: 50px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
  background:
    linear-gradient(
      135deg,
      #e0f2fe,
      #e0e7ff,
      #f3e8ff
    );
  font-size: 23px;
}

.qa-upload-title {
  color: #1e293b;
  font-size: 14px;
  font-weight: 800;
}

.qa-upload-description {
  margin-top: 5px;
  color: #64748b;
  font-size: 11px;
}

.qa-upload-btn {
  margin-top: 13px;
  border: 0;
  border-radius: 9px;
  padding: 9px 14px;
  background:
    linear-gradient(
      135deg,
      #0ea5e9,
      #6366f1
    );
  color: white;
  font-size: 11px;
  font-weight: 750;
  cursor: pointer;
  box-shadow:
    0 5px 12px rgba(99, 102, 241, 0.20);
}

.qa-upload-btn:hover {
  transform: translateY(-1px);
}

.qa-upload-formats {
  margin-top: 9px;
  color: #94a3b8;
  font-size: 10px;
}

/* SELECTED AUDIO */

.qa-selected-audio {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 14px;
  border-radius: 12px;
  border: 1px solid #dbe5f0;
  background: #f8fafc;
}

.qa-selected-audio.hidden,
.qa-loading.hidden,
.qa-result.hidden {
  display: none;
}

.qa-selected-audio-icon {
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background:
    linear-gradient(
      135deg,
      #dbeafe,
      #ede9fe
    );
  font-size: 17px;
}

.qa-selected-audio-info {
  min-width: 0;
  flex: 1;
}

.qa-selected-audio-name {
  color: #1e293b;
  font-size: 12px;
  font-weight: 750;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qa-selected-audio-meta {
  margin-top: 3px;
  color: #64748b;
  font-size: 10px;
}

.qa-remove-audio-btn {
  width: 29px;
  height: 29px;
  border: 1px solid #fecaca;
  border-radius: 8px;
  background: #fff1f2;
  color: #dc2626;
  cursor: pointer;
  font-weight: 800;
}

.qa-remove-audio-btn:hover {
  background: #fee2e2;
}

/* GENERATE */

.qa-generate-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 4px 0 2px;
}

.qa-generate-btn {
  min-width: 220px;
  border: 0;
  border-radius: 11px;
  padding: 11px 17px;
  background:
    linear-gradient(
      135deg,
      #0ea5e9,
      #6366f1,
      #8b5cf6
    );
  color: white;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  box-shadow:
    0 7px 16px rgba(99, 102, 241, 0.22);
  transition: 0.18s ease;
}

.qa-generate-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow:
    0 9px 20px rgba(99, 102, 241, 0.28);
}

.qa-generate-btn:disabled {
  opacity: 0.48;
  cursor: not-allowed;
  box-shadow: none;
}

.qa-generate-note {
  max-width: 600px;
  text-align: center;
  color: #94a3b8;
  font-size: 10px;
  line-height: 1.45;
}

/* LOADING */

.qa-loading {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 17px;
  border-radius: 13px;
  background: #f8fafc;
  border: 1px solid #dbe5f0;
}

.qa-loading-spinner {
  width: 26px;
  height: 26px;
  flex: 0 0 26px;
  border: 3px solid #dbeafe;
  border-top-color: #6366f1;
  border-radius: 50%;
  animation: qaSpin 0.8s linear infinite;
}

@keyframes qaSpin {
  to {
    transform: rotate(360deg);
  }
}

.qa-loading-title {
  color: #1e293b;
  font-size: 13px;
  font-weight: 750;
}

.qa-loading-status {
  margin-top: 3px;
  color: #64748b;
  font-size: 11px;
}

/* RESULT */

.qa-result {
  display: flex;
  flex-direction: column;
}

.qa-result-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 15px 17px;
  border-radius: 13px;
  background:
    linear-gradient(
      135deg,
      #0f172a,
      #172554,
      #312e81
    );
  color: white;
}

.qa-result-title {
  font-size: 14px;
  font-weight: 800;
}

.qa-result-meta {
  margin-top: 3px;
  color: #a5b4fc;
  font-size: 10px;
}

.qa-export-actions {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.qa-export-btn {
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 8px;
  padding: 8px 10px;
  background: rgba(255, 255, 255, 0.08);
  color: white;
  cursor: pointer;
  font-size: 11px;
  font-weight: 700;
}

.qa-export-btn:disabled {
  opacity: 0.40;
  cursor: not-allowed;
}

.qa-export-btn.word {
  border-color: #60a5fa;
}

.qa-export-btn.pdf {
  border-color: #f87171;
}

.qa-export-btn.excel {
  border-color: #4ade80;
}

/* RESPONSIVE */

@media (max-width: 650px) {

  .qa-header {
    padding: 16px;
  }

  .qa-header-left {
    align-items: flex-start;
  }

  .qa-result-toolbar {
    flex-direction: column;
    align-items: flex-start;
  }

  .qa-export-actions {
    width: 100%;
    justify-content: flex-start;
  }

}
'''

css = CSS.read_text(encoding="utf-8")

if ".qa-analysis-dashboard" in css:
    print("CSS: QA styles already exist. Skipping CSS insertion.")
else:
    CSS.write_text(css.rstrip() + "\n" + QA_CSS + "\n", encoding="utf-8")
    print("CSS: QA styles added successfully.")

# ---------------------------------------------------------
# QA JAVASCRIPT
# ---------------------------------------------------------

QA_JS = r'''

// =========================================================
// AI CALL QA ANALYSIS
// =========================================================

let selectedQAAudioFile = null;

function formatQAAudioFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "Unknown size";
  }

  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function updateQAAudioUI() {
  const selected = document.getElementById("qaSelectedAudio");
  const dropZone = document.getElementById("qaAudioDropZone");
  const name = document.getElementById("qaAudioFileName");
  const meta = document.getElementById("qaAudioFileMeta");
  const generate = document.getElementById("btnGenerateQAReport");

  if (!selected || !dropZone || !name || !meta || !generate) {
    return;
  }

  if (!selectedQAAudioFile) {
    selected.classList.add("hidden");
    dropZone.classList.remove("hidden");
    name.textContent = "—";
    meta.textContent = "—";
    generate.disabled = true;
    return;
  }

  selected.classList.remove("hidden");
  dropZone.classList.add("hidden");

  name.textContent = selectedQAAudioFile.name;

  const type =
    selectedQAAudioFile.type ||
    "Audio file";

  meta.textContent =
    `${type} • ${formatQAAudioFileSize(selectedQAAudioFile.size)}`;

  generate.disabled = false;
}

function setQAAudioFile(file) {
  if (!file) {
    return;
  }

  const allowedExtensions =
    /\.(mp3|wav|m4a|mp4|aac|ogg|webm)$/i;

  const isAudio =
    String(file.type || "").startsWith("audio/") ||
    allowedExtensions.test(file.name);

  if (!isAudio) {
    alert(
      "Please select a supported audio file such as MP3, WAV, M4A, MP4, AAC, OGG, or WebM."
    );
    return;
  }

  selectedQAAudioFile = file;

  console.log(
    "QA audio selected:",
    file.name,
    file.type,
    file.size
  );

  updateQAAudioUI();
}

function resetQAAudio() {
  selectedQAAudioFile = null;

  const input =
    document.getElementById("qaAudioInput");

  if (input) {
    input.value = "";
  }

  updateQAAudioUI();
}

function initQAAnalysisUI() {
  const input =
    document.getElementById("qaAudioInput");

  const choose =
    document.getElementById("btnChooseQAAudio");

  const dropZone =
    document.getElementById("qaAudioDropZone");

  const remove =
    document.getElementById("btnRemoveQAAudio");

  const generate =
    document.getElementById("btnGenerateQAReport");

  if (!input || !choose || !dropZone || !remove || !generate) {
    console.warn(
      "QA Analysis UI elements were not found."
    );
    return;
  }

  choose.addEventListener("click", (event) => {
    event.stopPropagation();
    input.click();
  });

  dropZone.addEventListener("click", (event) => {
    if (event.target.closest("#btnChooseQAAudio")) {
      return;
    }

    input.click();
  });

  dropZone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      input.click();
    }
  });

  input.addEventListener("change", () => {
    const file = input.files?.[0];

    if (file) {
      setQAAudioFile(file);
    }
  });

  remove.addEventListener("click", () => {
    resetQAAudio();
  });

  [
    "dragenter",
    "dragover",
  ].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      event.stopPropagation();
      dropZone.classList.add("dragover");
    });
  });

  [
    "dragleave",
    "drop",
  ].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      event.stopPropagation();
      dropZone.classList.remove("dragover");
    });
  });

  dropZone.addEventListener("drop", (event) => {
    const file =
      event.dataTransfer?.files?.[0];

    if (file) {
      setQAAudioFile(file);
    }
  });

  generate.addEventListener("click", () => {

    if (!selectedQAAudioFile) {
      alert("Please upload an agent call recording first.");
      return;
    }

    const loading =
      document.getElementById("qaLoading");

    const result =
      document.getElementById("qaResult");

    const status =
      document.getElementById("qaLoadingStatus");

    if (result) {
      result.classList.add("hidden");
    }

    if (loading) {
      loading.classList.remove("hidden");
    }

    if (status) {
      status.textContent =
        "Audio uploaded successfully. QA analysis engine will be connected in the next step.";
    }

    console.log(
      "QA report generation requested:",
      selectedQAAudioFile.name
    );

    // -----------------------------------------------------
    // IMPORTANT:
    // This is intentionally NOT calling the AI yet.
    //
    // The next implementation step will connect:
    // audio -> transcription -> incident context -> QA engine
    // -----------------------------------------------------

    setTimeout(() => {

      if (loading) {
        loading.classList.add("hidden");
      }

      alert(
        "Audio upload is working. The QA analysis engine will be connected next."
      );

    }, 700);

  });

  updateQAAudioUI();

  console.log(
    "AI Call QA Analysis UI initialized."
  );
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initQAAnalysisUI,
    { once: true }
  );
} else {
  initQAAnalysisUI();
}
'''

js = JS.read_text(encoding="utf-8")

if "let selectedQAAudioFile = null;" in js:
    print("JS: QA logic already exists. Skipping JS insertion.")
else:
    JS.write_text(
        js.rstrip() + "\n" + QA_JS + "\n",
        encoding="utf-8"
    )
    print("JS: QA logic added successfully.")

print()
print("==============================================")
print("QA ANALYSIS UI INSTALLATION COMPLETE")
print("==============================================")
print()
print("Next commands:")
print("  git diff --check")
print("  npm run build")
print()
print("The actual AI QA engine is intentionally NOT connected yet.")
print("This step only establishes the UI and audio-selection layer.")

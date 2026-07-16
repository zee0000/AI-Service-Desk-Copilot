// =========================================
// AI SERVICE DESK COPILOT
// SIDE PANEL JAVASCRIPT
// =========================================


// =========================================
// GLOBAL STATE
// =========================================

let currentTab = null;


// =========================================
// DOM ELEMENTS
// =========================================

const dashboardView =
  document.getElementById(
    "dashboardView"
  );


const copilotView =
  document.getElementById(
    "copilotView"
  );


const openCopilot =
  document.getElementById(
    "openCopilot"
  );


const openServiceNow =
  document.getElementById(
    "openServiceNow"
  );


const openWebexQA =
  document.getElementById(
    "openWebexQA"
  );


const openSettings =
  document.getElementById(
    "openSettings"
  );


const backButton =
  document.getElementById(
    "backButton"
  );


const dashboardCurrentPage =
  document.getElementById(
    "dashboardCurrentPage"
  );


const currentPage =
  document.getElementById(
    "currentPage"
  );


const response =
  document.getElementById(
    "response"
  );


const fieldSelectionSection =
  document.getElementById(
    "fieldSelectionSection"
  );


const toggleFieldSelection =
  document.getElementById(
    "toggleFieldSelection"
  );


const fieldSelectionPanel =
  document.getElementById(
    "fieldSelectionPanel"
  );


const fieldCheckboxes =
  document.getElementById(
    "fieldCheckboxes"
  );


const selectAllFields =
  document.getElementById(
    "selectAllFields"
  );


const deselectAllFields =
  document.getElementById(
    "deselectAllFields"
  );


const summarize =
  document.getElementById(
    "summarize"
  );


const troubleshoot =
  document.getElementById(
    "troubleshoot"
  );


const generateWorkNote =
  document.getElementById(
    "generateWorkNote"
  );


const analyzeQA =
  document.getElementById(
    "analyzeQA"
  );


const askAI =
  document.getElementById(
    "askAI"
  );


const userQuestion =
  document.getElementById(
    "userQuestion"
  );


// =========================================
// INITIALIZE SIDE PANEL
// =========================================

document.addEventListener(

  "DOMContentLoaded",

  async () => {

    await initializeSidePanel();

  }

);


// =========================================
// INITIALIZE
// =========================================

async function initializeSidePanel() {


  await loadCurrentTab();


  updateCurrentPageDisplay();


  setupNavigation();


  setupAIButtons();


  setupFieldManager();


}


// =========================================
// LOAD CURRENT TAB
// =========================================

async function loadCurrentTab() {


  const tabs =
    await chrome.tabs.query({

      active:
        true,

      currentWindow:
        true

    });


  if (
    tabs &&
    tabs.length >
    0
  ) {

    currentTab =
      tabs[0];

  }

}


// =========================================
// UPDATE CURRENT PAGE DISPLAY
// =========================================

function updateCurrentPageDisplay() {


  if (
    !currentTab
  ) {

    dashboardCurrentPage.textContent =
      "Unable to detect current page.";

    currentPage.textContent =
      "Unable to detect current page.";

    return;

  }


  const url =
    currentTab.url ||
    "Unknown page";


  dashboardCurrentPage.textContent =
    url;


  currentPage.textContent =
    url;

}


// =========================================
// NAVIGATION
// =========================================

function setupNavigation() {


  openCopilot.addEventListener(

    "click",

    async () => {


      showCopilotView();


      await analyzeCurrentPage();

    }

  );


  backButton.addEventListener(

    "click",

    () => {

      showDashboardView();

    }

  );


  openServiceNow.addEventListener(

    "click",

    () => {


      showCopilotView();


      response.innerHTML = `

        <div class="response-placeholder">

          <span>
            🎫
          </span>

          <p>

            ServiceNow tools are ready.

          </p>

        </div>

      `;

    }

  );


  openWebexQA.addEventListener(

    "click",

    () => {


      showCopilotView();


      response.innerHTML = `

        <div class="response-placeholder">

          <span>
            📊
          </span>

          <p>

            Webex QA Copilot is ready.

          </p>

        </div>

      `;

    }

  );


  openSettings.addEventListener(

    "click",

    () => {


      response.innerHTML = `

        <div class="response-placeholder">

          <span>
            ⚙️
          </span>

          <p>

            Settings will be available soon.

          </p>

        </div>

      `;

    }

  );

}


// =========================================
// SHOW DASHBOARD
// =========================================

function showDashboardView() {


  dashboardView.classList.remove(
    "hidden-view"
  );


  dashboardView.classList.add(
    "active-view"
  );


  copilotView.classList.remove(
    "active-view"
  );


  copilotView.classList.add(
    "hidden-view"
  );

}


// =========================================
// SHOW COPILOT
// =========================================

function showCopilotView() {


  dashboardView.classList.remove(
    "active-view"
  );


  dashboardView.classList.add(
    "hidden-view"
  );


  copilotView.classList.remove(
    "hidden-view"
  );


  copilotView.classList.add(
    "active-view"
  );

}


// =========================================
// SETUP AI BUTTONS
// =========================================

function setupAIButtons() {


  summarize.addEventListener(

    "click",

    async () => {

      await executeAITool(
        "SUMMARY"
      );

    }

  );


  troubleshoot.addEventListener(

    "click",

    async () => {

      await executeAITool(
        "TROUBLESHOOT"
      );

    }

  );


  generateWorkNote.addEventListener(

    "click",

    async () => {

      await executeAITool(
        "WORK_NOTE"
      );

    }

  );


  analyzeQA.addEventListener(

    "click",

    async () => {

      await executeAITool(
        "QA_ANALYSIS"
      );

    }

  );


  askAI.addEventListener(

    "click",

    async () => {


      const question =
        userQuestion.value.trim();


      if (
        !question
      ) {

        showResponse(

          "Please enter a question first."

        );

        return;

      }


      showResponse(

        "Your AI question has been received. AI integration will be connected next."

      );

    }

  );

}


// =========================================
// ANALYZE CURRENT PAGE
// =========================================

async function analyzeCurrentPage() {


  showResponse(

    "Analyzing current page..."

  );


  if (
    !currentTab ||
    !currentTab.id
  ) {


    showResponse(

      "Unable to identify the current browser tab."

    );


    return;

  }


  try {


    await ensureContentScript();


    const pageResponse =
      await chrome.tabs.sendMessage(

        currentTab.id,

        {

          type:
            "ANALYZE_PAGE"

        }

      );


    if (
      !pageResponse ||
      !pageResponse.success
    ) {


      showResponse(

        "The current page could not be analyzed."

      );


      return;

    }


    if (
      pageResponse.incident
    ) {


      const fields =
        pageResponse
          .incident
          .fields ||
        [];


      fieldSelectionSection.style.display =
        "block";


      await renderFieldSelection(

        fields

      );


      await renderVisibleFields(

        fields

      );


      return;

    }


    showResponse(

      "This page is not currently recognized as a ServiceNow incident."

    );


  } catch (
    error
  ) {


    console.error(

      "Analyze page error:",

      error

    );


    showResponse(

      "Unable to communicate with the current page. Please reload the ServiceNow page and try again."

    );

  }

}


// =========================================
// ENSURE CONTENT SCRIPT
// =========================================

async function ensureContentScript() {


  try {


    await chrome.tabs.sendMessage(

      currentTab.id,

      {

        type:
          "PING"

      }

    );


  } catch (
    error
  ) {


    await chrome.scripting.executeScript({

      target: {

        tabId:
          currentTab.id

      },

      files: [

        "src/content/content.js"

      ]

    });


  }

}


// =========================================
// FIELD MANAGER SETUP
// =========================================

function setupFieldManager() {


  toggleFieldSelection.addEventListener(

    "click",

    () => {


      fieldSelectionPanel.classList.toggle(

        "hidden"

      );

    }

  );


  selectAllFields.addEventListener(

    "click",

    async () => {


      const checkboxes =
        fieldCheckboxes.querySelectorAll(

          "input[type='checkbox']"

        );


      for (
        const checkbox
        of checkboxes
      ) {


        checkbox.checked =
          true;


        await saveFieldPreference(

          checkbox.dataset.fieldName,

          true

        );

      }


      const incident =
        await getCurrentIncidentData();


      if (
        incident
      ) {


        await renderVisibleFields(

          incident.fields

        );

      }

    }

  );


  deselectAllFields.addEventListener(

    "click",

    async () => {


      const checkboxes =
        fieldCheckboxes.querySelectorAll(

          "input[type='checkbox']"

        );


      for (
        const checkbox
        of checkboxes
      ) {


        checkbox.checked =
          false;


        await saveFieldPreference(

          checkbox.dataset.fieldName,

          false

        );

      }


      response.innerHTML = `

        <div class="response-placeholder">

          <span>
            👁️
          </span>

          <p>

            All fields are currently hidden.

          </p>

        </div>

      `;

    }

  );

}


// =========================================
// RENDER FIELD CHECKBOXES
// =========================================

async function renderFieldSelection(

  fields

) {


  if (
    !fields ||
    fields.length ===
    0
  ) {


    fieldCheckboxes.innerHTML = `

      <p>

        No fields detected on this page.

      </p>

    `;


    return;

  }


  const preferences =
    await getFieldPreferences();


  fieldCheckboxes.innerHTML =
    "";


  fields.forEach(

    (
      field
    ) => {


      const fieldName =
        field.name;


      const isVisible =
        preferences[
          fieldName
        ] !== false;


      const label =
        document.createElement(

          "label"

        );


      label.className =
        "field-checkbox";


      const checkbox =
        document.createElement(

          "input"

        );


      checkbox.type =
        "checkbox";


      checkbox.checked =
        isVisible;


      checkbox.dataset.fieldName =
        fieldName;


      const span =
        document.createElement(

          "span"

        );


      span.textContent =
        fieldName;


      checkbox.addEventListener(

        "change",

        async () => {


          await saveFieldPreference(

            fieldName,

            checkbox.checked

          );


          const incident =
            await getCurrentIncidentData();


          if (
            incident
          ) {


            await renderVisibleFields(

              incident.fields

            );

          }

        }

      );


      label.appendChild(
        checkbox
      );


      label.appendChild(
        span
      );


      fieldCheckboxes.appendChild(
        label
      );

    }

  );

}


// =========================================
// GET CURRENT INCIDENT DATA
// =========================================

async function getCurrentIncidentData() {


  if (
    !currentTab ||
    !currentTab.id
  ) {

    return null;

  }


  try {


    await ensureContentScript();


    const result =
      await chrome.tabs.sendMessage(

        currentTab.id,

        {

          type:
            "GET_INCIDENT_DATA"

        }

      );


    if (
      result &&
      result.success
    ) {

      return result.incident;

    }


    return null;


  } catch (
    error
  ) {


    console.error(

      "Unable to get incident data:",

      error

    );


    return null;

  }

}


// =========================================
// GET SAVED FIELD PREFERENCES
// =========================================

async function getFieldPreferences() {


  const result =
    await chrome.storage.local.get(

      "visibleFields"

    );


  return result.visibleFields || {};

}


// =========================================
// SAVE FIELD PREFERENCE
// =========================================

async function saveFieldPreference(

  fieldName,

  isVisible

) {


  const preferences =
    await getFieldPreferences();


  preferences[fieldName] =
    isVisible;


  await chrome.storage.local.set({

    visibleFields:
      preferences

  });

}


// =========================================
// RENDER VISIBLE FIELDS
// =========================================

async function renderVisibleFields(

  fields

) {


  if (
    !fields ||
    fields.length ===
    0
  ) {


    showResponse(

      "No ServiceNow fields were detected."

    );


    return;

  }


  const preferences =
    await getFieldPreferences();


  const visibleFields =
    fields.filter(

      (
        field
      ) => {


        return preferences[
          field.name
        ] !== false;

      }

    );


  if (
    visibleFields.length ===
    0
  ) {


    showResponse(

      "All fields are currently hidden. Use Manage Fields to select the fields you want to display."

    );


    return;

  }


  let html = `

    <div class="incident-fields">

  `;


  visibleFields.forEach(

    (
      field
    ) => {


      html += `

        <div class="incident-field">

          <div class="incident-field-name">

            ${escapeHtml(
              field.name
            )}

          </div>


          <div class="incident-field-value">

            ${escapeHtml(

              field.value ||
              "No value"

            )}

          </div>

        </div>

      `;

    }

  );


  html += `

    </div>

  `;


  response.innerHTML =
    html;

}


// =========================================
// AI TOOL PLACEHOLDER
// =========================================

async function executeAITool(

  toolType

) {


  const incident =
    await getCurrentIncidentData();


  if (
    !incident
  ) {


    showResponse(

      "No ServiceNow incident data is available."

    );


    return;

  }


  const preferences =
    await getFieldPreferences();


  const visibleFields =
    incident.fields.filter(

      (
        field
      ) => {


        return preferences[
          field.name
        ] !== false;

      }

    );


  if (
    visibleFields.length ===
    0
  ) {


    showResponse(

      "Please select at least one field before using an AI tool."

    );


    return;

  }


  let toolName =
    "";


  if (
    toolType ===
    "SUMMARY"
  ) {

    toolName =
      "Summarize Page";

  }


  if (
    toolType ===
    "TROUBLESHOOT"
  ) {

    toolName =
      "Troubleshoot Issue";

  }


  if (
    toolType ===
    "WORK_NOTE"
  ) {

    toolName =
      "Generate Work Note";

  }


  if (
    toolType ===
    "QA_ANALYSIS"
  ) {

    toolName =
      "Analyze QA";

  }


  let fieldText =
    "";


  visibleFields.forEach(

    (
      field
    ) => {


      fieldText +=

        `${field.name}: ${field.value}\n`;

    }

  );


  showResponse(`

    <div>

      <h3>
        ${toolName}
      </h3>

      <p>

        The following selected ServiceNow fields will be sent to the AI:

      </p>

      <pre>${escapeHtml(
        fieldText
      )}</pre>

      <p>

        OpenRouter/NVIDIA AI integration will be connected in the next step.

      </p>

    </div>

  `);

}


// =========================================
// DISPLAY RESPONSE
// =========================================

function showResponse(

  message

) {


  response.innerHTML = `

    <div>

      ${message}

    </div>

  `;

}


// =========================================
// HTML ESCAPE
// =========================================

function escapeHtml(

  value

) {


  const div =
    document.createElement(

      "div"

    );


  div.textContent =
    value;


  return div.innerHTML;

}
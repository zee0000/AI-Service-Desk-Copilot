// =========================================
// AI SERVICE DESK COPILOT
// SIDE PANEL JAVASCRIPT
// =========================================


// =========================================
// GLOBAL STATE
// =========================================

let currentTab = null;

let currentIncident = null;

let allFields = [];

let availableFields = [];

let selectedFields = [];

let selectedAvailableField = null;

let selectedDisplayField = null;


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


const availableFieldsContainer =
  document.getElementById(
    "availableFields"
  );


const selectedFieldsContainer =
  document.getElementById(
    "selectedFields"
  );


const availableFieldCount =
  document.getElementById(
    "availableFieldCount"
  );


const selectedFieldCount =
  document.getElementById(
    "selectedFieldCount"
  );


const moveFieldRight =
  document.getElementById(
    "moveFieldRight"
  );


const moveFieldLeft =
  document.getElementById(
    "moveFieldLeft"
  );


const moveFieldUp =
  document.getElementById(
    "moveFieldUp"
  );


const moveFieldDown =
  document.getElementById(
    "moveFieldDown"
  );


const saveFieldPreferences =
  document.getElementById(
    "saveFieldPreferences"
  );


const fieldSaveStatus =
  document.getElementById(
    "fieldSaveStatus"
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
// INITIALIZE
// =========================================

document.addEventListener(

  "DOMContentLoaded",

  async () => {

    await initializeSidePanel();

  }

);


// =========================================
// INITIALIZE SIDE PANEL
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
// UPDATE PAGE DISPLAY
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

      showResponse(

        "🎫 ServiceNow tools are ready."

      );

    }

  );


  openWebexQA.addEventListener(

    "click",

    () => {

      showCopilotView();

      showResponse(

        "📊 Webex QA Copilot is ready."

      );

    }

  );


  openSettings.addEventListener(

    "click",

    () => {

      showCopilotView();

      showResponse(

        "⚙️ Settings will be available soon."

      );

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
// AI BUTTONS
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

        `Your question is ready for AI analysis:<br><br>${escapeHtml(
          question
        )}`

      );

    }

  );

}


// =========================================
// ANALYZE CURRENT PAGE
// =========================================

async function analyzeCurrentPage() {


  showLoading(

    "Analyzing current ServiceNow page..."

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


      currentIncident =
        pageResponse.incident;


      allFields =
        normalizeFields(

          currentIncident.fields

        );


      fieldSelectionSection.style.display =
        "block";


      await loadSavedFieldLayout();


      renderFieldManager();


      renderIncidentAnalysis();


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
// NORMALIZE FIELDS
// =========================================

function normalizeFields(

  fields

) {


  if (
    !Array.isArray(
      fields
    )
  ) {

    return [];

  }


  return fields

    .filter(

      field =>

        field &&
        field.name

    )

    .map(

      field => ({

        name:
          String(
            field.name
          ),

        value:
          field.value ===
          null ||
          field.value ===
          undefined

            ? ""

            :

            String(
              field.value
            )

      })

    );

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


  moveFieldRight.addEventListener(

    "click",

    () => {

      moveSelectedFieldRight();

    }

  );


  moveFieldLeft.addEventListener(

    "click",

    () => {

      moveSelectedFieldLeft();

    }

  );


  moveFieldUp.addEventListener(

    "click",

    () => {

      moveSelectedFieldUp();

    }

  );


  moveFieldDown.addEventListener(

    "click",

    () => {

      moveSelectedFieldDown();

    }

  );


  saveFieldPreferences.addEventListener(

    "click",

    async () => {

      await saveFieldLayout();

    }

  );

}


// =========================================
// LOAD SAVED FIELD LAYOUT
// =========================================

async function loadSavedFieldLayout() {


  const result =
    await chrome.storage.local.get(

      "serviceNowFieldLayout"

    );


  const savedLayout =
    result.serviceNowFieldLayout;


  if (
    Array.isArray(
      savedLayout
    ) &&
    savedLayout.length >
    0
  ) {


    selectedFields =
      savedLayout

        .map(

          fieldName =>

            allFields.find(

              field =>

                field.name ===
                fieldName

            )

        )

        .filter(

          Boolean

        );


    const selectedNames =
      selectedFields.map(

        field =>

          field.name

      );


    availableFields =
      allFields.filter(

        field =>

          !selectedNames.includes(

            field.name

          )

      );


    return;

  }


  // First time:
  // automatically select all fields

  selectedFields =
    [
      ...allFields
    ];


  availableFields =
    [];

}


// =========================================
// RENDER FIELD MANAGER
// =========================================

function renderFieldManager() {


  renderAvailableFields();


  renderSelectedFields();


  availableFieldCount.textContent =
    availableFields.length;


  selectedFieldCount.textContent =
    selectedFields.length;

}


// =========================================
// RENDER AVAILABLE FIELDS
// =========================================

function renderAvailableFields() {


  availableFieldsContainer.innerHTML =
    "";


  if (
    availableFields.length ===
    0
  ) {


    availableFieldsContainer.innerHTML = `

      <div
        class="empty-field-message"
      >

        All available fields are selected.

      </div>

    `;


    return;

  }


  availableFields.forEach(

    (

      field,

      index

    ) => {


      const item =
        createFieldItem(

          field,

          index,

          false

        );


      availableFieldsContainer.appendChild(

        item

      );

    }

  );

}


// =========================================
// RENDER SELECTED FIELDS
// =========================================

function renderSelectedFields() {


  selectedFieldsContainer.innerHTML =
    "";


  if (
    selectedFields.length ===
    0
  ) {


    selectedFieldsContainer.innerHTML = `

      <div
        class="empty-field-message"
      >

        No selected fields.

      </div>

    `;


    return;

  }


  selectedFields.forEach(

    (

      field,

      index

    ) => {


      const item =
        createFieldItem(

          field,

          index,

          true

        );


      selectedFieldsContainer.appendChild(

        item

      );

    }

  );

}


// =========================================
// CREATE FIELD ITEM
// =========================================

function createFieldItem(

  field,

  index,

  isSelected

) {


  const item =
    document.createElement(

      "div"

    );


  item.className =
    "field-item";


  item.dataset.fieldName =
    field.name;


  if (
    isSelected &&
    selectedDisplayField ===
    field.name
  ) {

    item.classList.add(

      "selected"

    );

  }


  const number =
    document.createElement(

      "span"

    );


  number.className =
    "field-item-number";


  number.textContent =
    isSelected

      ? index + 1

      : "•";


  const name =
    document.createElement(

      "span"

    );


  name.className =
    "field-item-name";


  name.textContent =
    field.name;


  item.appendChild(
    number
  );


  item.appendChild(
    name
  );


  item.addEventListener(

    "click",

    () => {


      if (
        isSelected
      ) {

        selectedDisplayField =
          field.name;

      } else {

        selectedAvailableField =
          field.name;

      }


      renderFieldManager();

    }

  );


  return item;

}


// =========================================
// MOVE FIELD RIGHT
// =========================================

function moveSelectedFieldRight() {


  if (
    !selectedAvailableField
  ) {

    showFieldStatus(

      "Select an available field first."

    );

    return;

  }


  const field =
    availableFields.find(

      item =>

        item.name ===
        selectedAvailableField

    );


  if (
    !field
  ) {

    return;

  }


  availableFields =
    availableFields.filter(

      item =>

        item.name !==
        selectedAvailableField

    );


  selectedFields.push(

    field

  );


  selectedDisplayField =
    field.name;


  selectedAvailableField =
    null;


  renderFieldManager();


  renderIncidentAnalysis();

}


// =========================================
// MOVE FIELD LEFT
// =========================================

function moveSelectedFieldLeft() {


  if (
    !selectedDisplayField
  ) {

    showFieldStatus(

      "Select a selected field first."

    );

    return;

  }


  const field =
    selectedFields.find(

      item =>

        item.name ===
        selectedDisplayField

    );


  if (
    !field
  ) {

    return;

  }


  selectedFields =
    selectedFields.filter(

      item =>

        item.name !==
        selectedDisplayField

    );


  availableFields.push(

    field

  );


  selectedDisplayField =
    null;


  renderFieldManager();


  renderIncidentAnalysis();

}


// =========================================
// MOVE FIELD UP
// =========================================

function moveSelectedFieldUp() {


  if (
    !selectedDisplayField
  ) {

    showFieldStatus(

      "Select a selected field first."

    );

    return;

  }


  const index =
    selectedFields.findIndex(

      field =>

        field.name ===
        selectedDisplayField

    );


  if (
    index <=
    0
  ) {

    return;

  }


  const temp =
    selectedFields[
      index -
      1
    ];


  selectedFields[
    index -
    1
  ] =
    selectedFields[
      index
    ];


  selectedFields[
    index
  ] =
    temp;


  renderFieldManager();


  renderIncidentAnalysis();

}


// =========================================
// MOVE FIELD DOWN
// =========================================

function moveSelectedFieldDown() {


  if (
    !selectedDisplayField
  ) {

    showFieldStatus(

      "Select a selected field first."

    );

    return;

  }


  const index =
    selectedFields.findIndex(

      field =>

        field.name ===
        selectedDisplayField

    );


  if (
    index ===
    -1 ||
    index >=
    selectedFields.length -
    1
  ) {

    return;

  }


  const temp =
    selectedFields[
      index +
      1
    ];


  selectedFields[
    index +
    1
  ] =
    selectedFields[
      index
    ];


  selectedFields[
      index
  ] =
    temp;


  renderFieldManager();


  renderIncidentAnalysis();

}


// =========================================
// SAVE FIELD LAYOUT
// =========================================

async function saveFieldLayout() {


  const fieldNames =
    selectedFields.map(

      field =>

        field.name

    );


  await chrome.storage.local.set({

    serviceNowFieldLayout:

      fieldNames

  });


  showFieldStatus(

    "✓ Preferences saved successfully."

  );


  renderIncidentAnalysis();

}


// =========================================
// SHOW FIELD SAVE STATUS
// =========================================

function showFieldStatus(

  message

) {


  fieldSaveStatus.textContent =
    message;


  setTimeout(

    () => {

      fieldSaveStatus.textContent =
        "";

    },

    3000

  );

}


// =========================================
// RENDER CONSOLIDATED INCIDENT ANALYSIS
// =========================================

function renderIncidentAnalysis() {


  if (
    !currentIncident
  ) {

    return;

  }


  if (
    selectedFields.length ===
    0
  ) {


    response.innerHTML = `

      <div
        class="response-placeholder"
      >

        <span>
          👁️
        </span>


        <p>

          No fields selected for display.

          Configure your field layout above.

        </p>

      </div>

    `;


    return;

  }


  const shortFields =
    [];


  const longFields =
    [];


  selectedFields.forEach(

    field => {


      const value =
        field.value ||
        "No value";


      if (
        isLongTextField(

          field.name,

          value

        )

      ) {

        longFields.push(

          field

        );

      } else {

        shortFields.push(

          field

        );

      }

    }

  );


  let html = `

    <div
      class="incident-analysis"
    >


      <div
        class="incident-analysis-header"
      >

        <div
          class="incident-analysis-title"
        >

          🎫 ServiceNow Incident

        </div>


        <div
          class="incident-analysis-subtitle"
        >

          Organized view of your selected incident fields

        </div>

      </div>

  `;


  if (
    shortFields.length >
    0
  ) {


    html += `

      <div
        class="incident-summary-grid"
      >

    `;


    shortFields.forEach(

      field => {


        html += `

          <div
            class="incident-summary-card"
          >

            <div
              class="incident-summary-label"
            >

              ${escapeHtml(
                field.name
              )}

            </div>


            <div
              class="incident-summary-value"
            >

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

  }


  longFields.forEach(

    field => {


      html += `

        <div
          class="incident-long-field"
        >

          <div
            class="incident-long-field-title"
          >

            📝 ${escapeHtml(
              field.name
            )}

          </div>


          <div
            class="incident-long-field-value"
          >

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
// IDENTIFY LONG TEXT FIELDS
// =========================================

function isLongTextField(

  fieldName,

  value

) {


  const longFieldNames = [

    "Description",

    "Work Notes",

    "Additional Comments",

    "Comments",

    "Resolution Notes",

    "Close Notes",

    "Short Description"

  ];


  if (
    longFieldNames.includes(

      fieldName

    )

  ) {

    return true;

  }


  if (
    value.length >
    180
  ) {

    return true;

  }


  return false;

}


// =========================================
// AI TOOL EXECUTION
// =========================================

async function executeAITool(

  toolType

) {


  if (
    !currentIncident
  ) {


    await analyzeCurrentPage();


    return;

  }


  if (
    selectedFields.length ===
    0
  ) {


    showResponse(

      "Please select at least one field before using an AI tool."

    );


    return;

  }


  const fieldData =
    selectedFields

      .map(

        field =>

          `${field.name}: ${field.value}`

      )

      .join(

        "\n\n"

      );


  let toolName =
    "";


  switch (
    toolType
  ) {


    case "SUMMARY":

      toolName =
        "Summarize Page";

      break;


    case "TROUBLESHOOT":

      toolName =
        "Troubleshoot Issue";

      break;


    case "WORK_NOTE":

      toolName =
        "Generate Work Note";

      break;


    case "QA_ANALYSIS":

      toolName =
        "Analyze QA";

      break;

  }


  showResponse(`

    <div
      class="incident-analysis"
    >


      <div
        class="incident-analysis-header"
      >

        <div
          class="incident-analysis-title"
        >

          🤖 ${toolName}

        </div>


        <div
          class="incident-analysis-subtitle"
        >

          Selected incident fields are ready for AI processing.

        </div>

      </div>


      <div
        class="incident-long-field"
      >

        <div
          class="incident-long-field-title"
        >

          📋 Selected Data

        </div>


        <div
          class="incident-long-field-value"
        >

          ${escapeHtml(
            fieldData
          )}

        </div>

      </div>


      <div
        class="incident-long-field"
      >

        <div
          class="incident-long-field-title"
        >

          🚀 AI Integration

        </div>


        <div
          class="incident-long-field-value"
        >

          The selected data is ready to be sent to OpenRouter or NVIDIA AI.

        </div>

      </div>


    </div>

  `);

}


// =========================================
// LOADING DISPLAY
// =========================================

function showLoading(

  message

) {


  response.innerHTML = `

    <div
      class="response-placeholder"
    >

      <span>
        ⏳
      </span>


      <p>

        ${escapeHtml(
          message
        )}

      </p>

    </div>

  `;

}


// =========================================
// RESPONSE DISPLAY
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
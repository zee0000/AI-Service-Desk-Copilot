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
document.getElementById("dashboardView");

const copilotView =
document.getElementById("copilotView");

const openCopilot =
document.getElementById("openCopilot");

const openServiceNow =
document.getElementById("openServiceNow");

const openWebexQA =
document.getElementById("openWebexQA");

const openSettings =
document.getElementById("openSettings");

const backButton =
document.getElementById("backButton");

const dashboardCurrentPage =
document.getElementById("dashboardCurrentPage");

const currentPage =
document.getElementById("currentPage");

const response =
document.getElementById("response");

const toggleFieldSelection =
document.getElementById("toggleFieldSelection");

const fieldSelectionPanel =
document.getElementById("fieldSelectionPanel");

const availableFieldsContainer =
document.getElementById("availableFields");

const selectedFieldsContainer =
document.getElementById("selectedFields");

const availableFieldCount =
document.getElementById("availableFieldCount");

const selectedFieldCount =
document.getElementById("selectedFieldCount");

const moveFieldRight =
document.getElementById("moveFieldRight");

const moveFieldLeft =
document.getElementById("moveFieldLeft");

const saveFieldPreferences =
document.getElementById("saveFieldPreferences");

const fieldSaveStatus =
document.getElementById("fieldSaveStatus");

const summarize =
document.getElementById("summarize");

const troubleshoot =
document.getElementById("troubleshoot");

const generateWorkNote =
document.getElementById("generateWorkNote");

const analyzeQA =
document.getElementById("analyzeQA");

const askAI =
document.getElementById("askAI");

const userQuestion =
document.getElementById("userQuestion");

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

  active: true,

  currentWindow: true

});

if (
tabs &&
tabs.length > 0
) {

currentTab =
  tabs[0];

}

}

// =========================================
// UPDATE CURRENT PAGE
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

    '<div class="incident-analysis">' +

    '<div class="incident-analysis-header">' +

    '<div class="incident-analysis-title">' +

    '🤖 AI Question' +

    '</div>' +

    '</div>' +

    '<div class="incident-long-field">' +

    '<div class="incident-long-field-value">' +

    escapeHtml(
      question
    ) +

    '</div>' +

    '</div>' +

    '</div>'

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
      type: "ANALYZE_PAGE"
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
    type: "PING"
  }

);

} catch (
error
) {

await chrome.scripting.executeScript({

  target: {
    tabId: currentTab.id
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
      field.value === null ||
      field.value === undefined

        ? ""

        :

        String(
          field.value
        )

  })
);

}

// =========================================
// FIELD MANAGER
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

  selectField();

}

);

moveFieldLeft.addEventListener(
"click",
() => {

  unselectField();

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
savedLayout.length > 0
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

// FIRST TIME ONLY
// All fields start on the left side.

selectedFields =
[];

availableFields =
[
...allFields
];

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
availableFields.length === 0
) {

availableFieldsContainer.innerHTML =

  '<div class="empty-field-message">' +

  'All fields are currently selected.' +

  '</div>';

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
selectedFields.length === 0
) {

selectedFieldsContainer.innerHTML =

  '<div class="empty-field-message">' +

  'No fields selected.' +

  '</div>';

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
// MOVE FIELD TO SELECTED
// =========================================

function selectField() {

if (
!selectedAvailableField
) {

showFieldStatus(
  "Select a field from Available Fields first."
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
// MOVE FIELD TO AVAILABLE
// =========================================

function unselectField() {

if (
!selectedDisplayField
) {

showFieldStatus(
  "Select a field from Selected Fields first."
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
// SAVE FIELD PREFERENCES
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
// SHOW SAVE STATUS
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
// RENDER INCIDENT ANALYSIS
// =========================================

function renderIncidentAnalysis() {

if (
!currentIncident
) {

return;

}

if (
selectedFields.length === 0
) {

response.innerHTML =

  '<div class="response-placeholder">' +

  '<span>👁️</span>' +

  '<p>' +

  'No fields selected for display. ' +

  'Use Manage Fields to select fields.' +

  '</p>' +

  '</div>';

return;

}

let html =

'<div class="incident-analysis">' +

'<div class="incident-analysis-header">' +

'<div class="incident-analysis-title">' +

'🎫 Incident Analysis' +

'</div>' +

'<div class="incident-analysis-subtitle">' +

'Selected ServiceNow incident information' +

'</div>' +

'</div>';

selectedFields.forEach(
field => {

  const value =
    field.value &&
    field.value.trim()

      ? field.value

      : "No value";


  const isLong =
    isLongTextField(
      field.name,
      value
    );


  if (
    isLong
  ) {


    html +=

      '<div class="incident-long-field">' +

      '<div class="incident-field-row">' +

      '<div class="incident-field-label">' +

      escapeHtml(
        field.name
      ) +

      '</div>' +

      '</div>' +

      '<div class="incident-long-field-value">' +

      escapeHtml(
        value
      ) +

      '</div>' +

      '</div>';


  } else {


    html +=

      '<div class="incident-field-row">' +

      '<div class="incident-field-label">' +

      escapeHtml(
        field.name
      ) +

      '</div>' +

      '<div class="incident-field-value">' +

      escapeHtml(
        value
      ) +

      '</div>' +

      '</div>';

  }

}

);

html +=
'</div>';

response.innerHTML =
html;

}

// =========================================
// LONG TEXT FIELDS
// =========================================

function isLongTextField(
fieldName,
value
) {

const longFieldNames = [

"Description",

"Work notes",

"Additional comments",

"Additional comments (Customer visible)",

"Comments",

"Close notes",

"Close notes (Customer visible)",

"Information"

];

if (
longFieldNames.includes(
fieldName
)
) {

return true;

}

if (
value.length > 180
) {

return true;

}

return false;

}

// =========================================
// AI TOOLS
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
selectedFields.length === 0
) {

showResponse(
  "Please select at least one field first."
);

return;

}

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

const selectedData =
selectedFields

  .map(
    field =>
      field.name +
      ": " +
      field.value
  )

  .join(
    "\n\n"
  );

showResponse(

'<div class="incident-analysis">' +

'<div class="incident-analysis-header">' +

'<div class="incident-analysis-title">' +

'🤖 ' +

escapeHtml(
  toolName
) +

'</div>' +

'<div class="incident-analysis-subtitle">' +

'Selected incident fields ready for AI processing.' +

'</div>' +

'</div>' +

'<div class="incident-long-field">' +

'<div class="incident-field-row">' +

'<div class="incident-field-label">' +

'SELECTED DATA' +

'</div>' +

'</div>' +

'<div class="incident-long-field-value">' +

escapeHtml(
  selectedData
) +

'</div>' +

'</div>' +

'</div>'

);

}

// =========================================
// LOADING
// =========================================

function showLoading(
message
) {

response.innerHTML =

'<div class="response-placeholder">' +

'<span>⏳</span>' +

'<p>' +

escapeHtml(
  message
) +

'</p>' +

'</div>';

}

// =========================================
// SHOW RESPONSE
// =========================================

function showResponse(
message
) {

response.innerHTML =

'<div>' +

message +

'</div>';

}

// =========================================
// ESCAPE HTML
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

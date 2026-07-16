// =========================================
// AI SERVICE DESK COPILOT
// SIDE PANEL SCRIPT
// =========================================


// -----------------------------------------
// Wait Until Side Panel Is Loaded
// -----------------------------------------

document.addEventListener(
  "DOMContentLoaded",
  async () => {


    // =====================================
    // GET VIEWS
    // =====================================

    const dashboardView =
      document.getElementById(
        "dashboardView"
      );


    const copilotView =
      document.getElementById(
        "copilotView"
      );


    // =====================================
    // GET NAVIGATION ELEMENTS
    // =====================================

    const openCopilotButton =
      document.getElementById(
        "openCopilot"
      );


    const openServiceNowButton =
      document.getElementById(
        "openServiceNow"
      );


    const openWebexQAButton =
      document.getElementById(
        "openWebexQA"
      );


    const openSettingsButton =
      document.getElementById(
        "openSettings"
      );


    const backButton =
      document.getElementById(
        "backButton"
      );


    // =====================================
    // GET CURRENT PAGE ELEMENTS
    // =====================================

    const dashboardCurrentPage =
      document.getElementById(
        "dashboardCurrentPage"
      );


    const currentPageElement =
      document.getElementById(
        "currentPage"
      );


    // =====================================
    // GET AI TOOL ELEMENTS
    // =====================================

    const responseElement =
      document.getElementById(
        "response"
      );


    const summarizeButton =
      document.getElementById(
        "summarize"
      );


    const troubleshootButton =
      document.getElementById(
        "troubleshoot"
      );


    const generateWorkNoteButton =
      document.getElementById(
        "generateWorkNote"
      );


    const analyzeQAButton =
      document.getElementById(
        "analyzeQA"
      );


    const askAIButton =
      document.getElementById(
        "askAI"
      );


    const userQuestion =
      document.getElementById(
        "userQuestion"
      );


    // =====================================
    // CURRENT TAB
    // =====================================

    let currentTab =
      null;


    // =====================================
    // GET ACTIVE TAB
    // =====================================

    try {


      const tabs =
        await chrome.tabs.query({

          active:
            true,

          currentWindow:
            true

        });


      currentTab =
        tabs[0];


    }


    catch (
      error
    ) {


      console.error(
        "Unable to get current tab:",
        error
      );


    }


    // =====================================
    // DISPLAY CURRENT PAGE
    // =====================================

    function displayCurrentPage() {


      if (
        currentTab &&
        currentTab.url
      ) {


        dashboardCurrentPage.textContent =
          currentTab.url;


        currentPageElement.textContent =
          currentTab.url;


      }


      else {


        dashboardCurrentPage.textContent =
          "Unable to detect current page.";


        currentPageElement.textContent =
          "Unable to detect current page.";


      }


    }


    displayCurrentPage();


    // =====================================
    // DETECT PAGE TYPE
    // =====================================

    function getPageType() {


      if (
        !currentTab ||
        !currentTab.url
      ) {


        return "Unknown Page";


      }


      const url =
        currentTab.url;


      if (
        url.includes(
          ".service-now.com"
        )
      ) {


        return "ServiceNow";


      }


      if (
        url.includes(
          "webex.com"
        )
      ) {


        return "Webex";


      }


      return "General Web Page";


    }


    // =====================================
    // ENSURE CONTENT SCRIPT EXISTS
    // =====================================

    async function ensureContentScript() {


      if (
        !currentTab ||
        !currentTab.id
      ) {


        throw new Error(
          "No active browser tab found."
        );


      }


      const response =
        await chrome.runtime.sendMessage({

          type:
            "ENSURE_CONTENT_SCRIPT",

          tabId:
            currentTab.id

        });


      if (
        !response ||
        !response.success
      ) {


        throw new Error(
          "Unable to load content script."
        );


      }


      return true;


    }


    // =====================================
    // ANALYZE CURRENT PAGE
    // =====================================

    async function analyzeCurrentPage() {


      try {


        // ---------------------------------
        // Show Loading State
        // ---------------------------------

        currentPageElement.textContent =
          "Analyzing current page...";


        responseElement.innerHTML = `

          <div
            class="response-placeholder"
          >

            <span>
              ⏳
            </span>

            <p>
              Reading the current page...
            </p>

          </div>

        `;


        // ---------------------------------
        // Ensure Content Script
        // ---------------------------------

        await ensureContentScript();


        // ---------------------------------
        // Request Page Data
        // ---------------------------------

        const pageResponse =
          await chrome.tabs.sendMessage(

            currentTab.id,

            {

              type:
                "ANALYZE_PAGE"

            }

          );


        // ---------------------------------
        // Check Response
        // ---------------------------------

        if (
          !pageResponse ||
          !pageResponse.success
        ) {


          throw new Error(
            "No data was returned from the page."
          );


        }


        // ---------------------------------
        // Display Current Page
        // ---------------------------------

        currentPageElement.textContent =
          pageResponse.page.url;


        // ---------------------------------
        // ServiceNow Incident
        // ---------------------------------

        if (
          pageResponse.incident
        ) {


          const pageText =
            pageResponse.incident.text;


          const limitedText =
            pageText.substring(
              0,
              5000
            );


          responseElement.innerHTML = `

            <strong>
              🎫 ServiceNow Incident Detected
            </strong>

            <br><br>

            <div
              class="incident-preview"
            >

              <strong>
                Page:
              </strong>

              ServiceNow Incident

              <br><br>

              <strong>
                URL:
              </strong>

              ${pageResponse.page.url}

              <br><br>

              <strong>
                Page Content Preview:
              </strong>

              <br><br>

              <pre
                style="
                  white-space: pre-wrap;
                  font-family: inherit;
                  font-size: 12px;
                  line-height: 1.5;
                "
              >${escapeHtml(
                limitedText
              )}</pre>

            </div>

          `;


        }


        // ---------------------------------
        // General Page
        // ---------------------------------

        else {


          const limitedText =
            pageResponse.text.substring(
              0,
              5000
            );


          responseElement.innerHTML = `

            <strong>
              🌐 Page Analyzed
            </strong>

            <br><br>

            <strong>
              Page Content Preview:
            </strong>

            <br><br>

            <pre
              style="
                white-space: pre-wrap;
                font-family: inherit;
                font-size: 12px;
                line-height: 1.5;
              "
            >${escapeHtml(
              limitedText
            )}</pre>

          `;


        }


      }


      catch (
        error
      ) {


        console.error(
          "Page analysis error:",
          error
        );


        currentPageElement.textContent =
          "Unable to analyze current page.";


        responseElement.innerHTML = `

          <strong>
            ⚠️ Analysis Failed
          </strong>

          <br><br>

          The extension could not read
          the current page.

          <br><br>

          <small>
            ${escapeHtml(
              error.message
            )}
          </small>

        `;


      }


    }


    // =====================================
    // ESCAPE HTML
    // =====================================

    function escapeHtml(
      text
    ) {


      const div =
        document.createElement(
          "div"
        );


      div.textContent =
        text;


      return div.innerHTML;


    }


    // =====================================
    // AUTOMATIC PAGE ANALYSIS
    // =====================================

    if (
      getPageType() ===
      "ServiceNow"
    ) {


      await analyzeCurrentPage();


    }


    // =====================================
    // OPEN AI COPILOT
    // =====================================

    openCopilotButton.addEventListener(

      "click",

      () => {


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

    );


    // =====================================
    // BACK TO DASHBOARD
    // =====================================

    backButton.addEventListener(

      "click",

      () => {


        copilotView.classList.remove(
          "active-view"
        );


        copilotView.classList.add(
          "hidden-view"
        );


        dashboardView.classList.remove(
          "hidden-view"
        );


        dashboardView.classList.add(
          "active-view"
        );


      }

    );


    // =====================================
    // SERVICENOW TOOLS
    // =====================================

    openServiceNowButton.addEventListener(

      "click",

      () => {


        openCopilotButton.click();


        responseElement.innerHTML = `

          <strong>
            🎫 ServiceNow Tools
          </strong>

          <br><br>

          ServiceNow tools will be added
          in the next development phase.

        `;


      }

    );


    // =====================================
    // WEBEX QA
    // =====================================

    openWebexQAButton.addEventListener(

      "click",

      () => {


        openCopilotButton.click();


        responseElement.innerHTML = `

          <strong>
            📊 Webex QA Copilot
          </strong>

          <br><br>

          Webex QA analysis tools will be
          added in the next development phase.

        `;


      }

    );


    // =====================================
    // SETTINGS
    // =====================================

    openSettingsButton.addEventListener(

      "click",

      () => {


        openCopilotButton.click();


        responseElement.innerHTML = `

          <strong>
            ⚙️ Settings
          </strong>

          <br><br>

          AI provider settings will be
          added in the next development phase.

        `;


      }

    );


    // =====================================
    // SUMMARIZE PAGE
    // =====================================

    summarizeButton.addEventListener(

      "click",

      async () => {


        await analyzeCurrentPage();


      }

    );


    // =====================================
    // TROUBLESHOOT ISSUE
    // =====================================

    troubleshootButton.addEventListener(

      "click",

      async () => {


        await analyzeCurrentPage();


      }

    );


    // =====================================
    // GENERATE WORK NOTE
    // =====================================

    generateWorkNoteButton.addEventListener(

      "click",

      async () => {


        await analyzeCurrentPage();


      }

    );


    // =====================================
    // ANALYZE QA
    // =====================================

    analyzeQAButton.addEventListener(

      "click",

      async () => {


        await analyzeCurrentPage();


      }

    );


    // =====================================
    // ASK AI
    // =====================================

    askAIButton.addEventListener(

      "click",

      async () => {


        const question =
          userQuestion.value.trim();


        if (
          !question
        ) {


          responseElement.innerHTML = `

            <strong>
              ⚠️ Please enter a question first.
            </strong>

          `;


          return;


        }


        await analyzeCurrentPage();


      }

    );


  }

);
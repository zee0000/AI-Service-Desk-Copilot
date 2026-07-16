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
    // GET CURRENT ACTIVE TAB
    // =====================================

    let currentTab = null;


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


    catch (error) {


      console.error(
        "Unable to detect current tab:",
        error
      );


      dashboardCurrentPage.textContent =
        "Unable to detect current page.";


      currentPageElement.textContent =
        "Unable to detect current page.";


    }


    // =====================================
    // SHOW AI COPILOT VIEW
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
    // SERVICENOW BUTTON
    // =====================================

    openServiceNowButton.addEventListener(
      "click",
      () => {


        responseElement.innerHTML = `

          <strong>
            🎫 ServiceNow Tools
          </strong>

          <br><br>

          ServiceNow tools will be added
          in the next development phase.

        `;


        openCopilotButton.click();


      }
    );


    // =====================================
    // WEBEX QA BUTTON
    // =====================================

    openWebexQAButton.addEventListener(
      "click",
      () => {


        responseElement.innerHTML = `

          <strong>
            📊 Webex QA Copilot
          </strong>

          <br><br>

          Webex QA analysis tools will be
          added in the next development phase.

        `;


        openCopilotButton.click();


      }
    );


    // =====================================
    // SETTINGS BUTTON
    // =====================================

    openSettingsButton.addEventListener(
      "click",
      () => {


        responseElement.innerHTML = `

          <strong>
            ⚙️ Settings
          </strong>

          <br><br>

          AI provider settings will be
          added in the next development phase.

        `;


        openCopilotButton.click();


      }
    );


    // =====================================
    // SUMMARIZE PAGE
    // =====================================

    summarizeButton.addEventListener(
      "click",
      () => {


        responseElement.innerHTML = `

          <strong>
            📄 Page Summary
          </strong>

          <br><br>

          Page summarization will be connected
          to the AI engine next.

        `;


      }
    );


    // =====================================
    // TROUBLESHOOT ISSUE
    // =====================================

    troubleshootButton.addEventListener(
      "click",
      () => {


        responseElement.innerHTML = `

          <strong>
            🔧 Troubleshooting Assistant
          </strong>

          <br><br>

          AI troubleshooting will analyze the
          current ServiceNow or Webex page.

        `;


      }
    );


    // =====================================
    // GENERATE WORK NOTE
    // =====================================

    generateWorkNoteButton.addEventListener(
      "click",
      () => {


        responseElement.innerHTML = `

          <strong>
            📝 Work Note Generator
          </strong>

          <br><br>

          AI will generate a professional
          ServiceNow work note.

        `;


      }
    );


    // =====================================
    // ANALYZE QA
    // =====================================

    analyzeQAButton.addEventListener(
      "click",
      () => {


        responseElement.innerHTML = `

          <strong>
            📊 Webex QA Analysis
          </strong>

          <br><br>

          AI will analyze the Webex conversation
          and calculate the configurable QA score.

        `;


      }
    );


    // =====================================
    // ASK AI
    // =====================================

    askAIButton.addEventListener(
      "click",
      () => {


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


        responseElement.innerHTML = `

          <strong>
            ✨ Your Question
          </strong>

          <br><br>

          ${question}

          <br><br>

          AI integration will be connected
          in the next phase.

        `;


      }


    );


  }

);
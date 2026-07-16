document.addEventListener("DOMContentLoaded", async () => {

  // -----------------------------------------
  // Get UI Elements
  // -----------------------------------------

  const backButton =
    document.getElementById("backButton");

  const currentPageElement =
    document.getElementById("currentPage");

  const responseElement =
    document.getElementById("response");

  const summarizeButton =
    document.getElementById("summarize");

  const troubleshootButton =
    document.getElementById("troubleshoot");

  const generateWorkNoteButton =
    document.getElementById("generateWorkNote");

  const analyzeQAButton =
    document.getElementById("analyzeQA");

  const askAIButton =
    document.getElementById("askAI");

  const userQuestion =
    document.getElementById("userQuestion");


  // -----------------------------------------
  // Back Button
  // -----------------------------------------

  backButton.addEventListener(
    "click",
    () => {

      window.history.back();

    }
  );


  // -----------------------------------------
  // Detect Current Active Tab
  // -----------------------------------------

  try {

    const tabs =
      await chrome.tabs.query({

        active: true,

        currentWindow: true

      });


    const currentTab =
      tabs[0];


    if (
      currentTab &&
      currentTab.url
    ) {

      currentPageElement.textContent =
        currentTab.url;

    }

    else {

      currentPageElement.textContent =
        "Unable to detect current page.";

    }

  }

  catch (error) {

    console.error(
      "Unable to detect current tab:",
      error
    );


    currentPageElement.textContent =
      "Unable to detect current page.";

  }


  // -----------------------------------------
  // Summarize Page
  // -----------------------------------------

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


  // -----------------------------------------
  // Troubleshoot Issue
  // -----------------------------------------

  troubleshootButton.addEventListener(
    "click",
    () => {

      responseElement.innerHTML = `

        <strong>
          🔧 Troubleshooting Assistant
        </strong>

        <br><br>

        AI troubleshooting will analyze the
        current ServiceNow or Webex page
        and suggest possible solutions.

      `;

    }
  );


  // -----------------------------------------
  // Generate Work Note
  // -----------------------------------------

  generateWorkNoteButton.addEventListener(
    "click",
    () => {

      responseElement.innerHTML = `

        <strong>
          📝 Work Note Generator
        </strong>

        <br><br>

        AI will generate a professional
        ServiceNow work note from the current
        incident information.

      `;

    }
  );


  // -----------------------------------------
  // Analyze QA
  // -----------------------------------------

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


  // -----------------------------------------
  // Ask AI
  // -----------------------------------------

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


});
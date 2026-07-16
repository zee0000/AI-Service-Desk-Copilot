document.addEventListener(
  "DOMContentLoaded",
  async () => {


    const currentPageElement =
      document.getElementById(
        "currentPage"
      );


    const responseElement =
      document.getElementById(
        "response"
      );


    const tabs =
      await chrome.tabs.query({

        active:
          true,

        currentWindow:
          true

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


    document
      .getElementById("summarize")
      .addEventListener(
        "click",
        () => {

          responseElement.textContent =
            "Page summarization will be connected to AI next.";

        }
      );


    document
      .getElementById("troubleshoot")
      .addEventListener(
        "click",
        () => {

          responseElement.textContent =
            "AI troubleshooting will be connected next.";

        }
      );


    document
      .getElementById("generateWorkNote")
      .addEventListener(
        "click",
        () => {

          responseElement.textContent =
            "Work note generation will be connected next.";

        }
      );


    document
      .getElementById("analyzeQA")
      .addEventListener(
        "click",
        () => {

          responseElement.textContent =
            "Webex QA analysis will be connected next.";

        }
      );


    document
      .getElementById("askAI")
      .addEventListener(
        "click",
        () => {


          const question =
            document
              .getElementById(
                "userQuestion"
              )
              .value;


          if (
            !question.trim()
          ) {

            responseElement.textContent =
              "Please enter a question first.";

            return;

          }


          responseElement.textContent =
            "AI integration will be connected in the next phase.";

        }
      );


  }
);
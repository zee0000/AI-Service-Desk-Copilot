document.addEventListener("DOMContentLoaded", async () => {
  const currentPageElement =
    document.getElementById("currentPage");

  const responseElement =
    document.getElementById("response");

  try {
    const tabs = await chrome.tabs.query({
      active: true,
      currentWindow: true
    });

    const currentTab = tabs[0];

    if (currentTab && currentTab.url) {
      currentPageElement.textContent = currentTab.url;
    } else {
      currentPageElement.textContent =
        "Unable to detect current page.";
    }

  } catch (error) {
    console.error("Unable to detect current tab:", error);

    currentPageElement.textContent =
      "Unable to detect current page.";
  }


  document
    .getElementById("summarize")
    .addEventListener("click", () => {

      responseElement.textContent =
        "Page summarization will be connected to the AI engine next.";
    });


  document
    .getElementById("troubleshoot")
    .addEventListener("click", () => {

      responseElement.textContent =
        "AI troubleshooting will be connected next.";
    });


  document
    .getElementById("generateWorkNote")
    .addEventListener("click", () => {

      responseElement.textContent =
        "Work note generation will be connected next.";
    });


  document
    .getElementById("analyzeQA")
    .addEventListener("click", () => {

      responseElement.textContent =
        "Webex QA analysis will be connected next.";
    });


  document
    .getElementById("askAI")
    .addEventListener("click", () => {

      const question =
        document
          .getElementById("userQuestion")
          .value
          .trim();


      if (!question) {

        responseElement.textContent =
          "Please enter a question first.";

        return;
      }


      responseElement.textContent =
        `Your question was received:

${question}

AI integration will be connected next.`;
    });

});
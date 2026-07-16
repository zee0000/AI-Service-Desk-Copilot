document.addEventListener("DOMContentLoaded", async () => {
  const pageTypeElement = document.getElementById("pageType");
  const openSidePanelButton = document.getElementById("openSidePanel");
  const analyzePageButton = document.getElementById("analyzePage");

  try {
    const tabs = await chrome.tabs.query({
      active: true,
      currentWindow: true
    });

    const currentTab = tabs[0];

    if (!currentTab || !currentTab.url) {
      pageTypeElement.textContent = "Unable to detect current page.";
      return;
    }

    const currentUrl = currentTab.url;

    if (currentUrl.includes("service-now.com")) {
      pageTypeElement.textContent = "ServiceNow page detected.";
    } else if (currentUrl.includes("webex.com")) {
      pageTypeElement.textContent = "Webex page detected.";
    } else {
      pageTypeElement.textContent = "General webpage detected.";
    }

    openSidePanelButton.addEventListener("click", async () => {
      try {
        await chrome.sidePanel.open({
          windowId: currentTab.windowId
        });

        window.close();
      } catch (error) {
        console.error("Side panel error:", error);
        pageTypeElement.textContent =
          "Unable to open side panel. Check extension permissions.";
      }
    });

    analyzePageButton.addEventListener("click", async () => {
      try {
        await chrome.tabs.sendMessage(currentTab.id, {
          type: "ANALYZE_PAGE"
        });

        window.close();
      } catch (error) {
        console.error("Analyze page error:", error);

        pageTypeElement.textContent =
          "This page cannot be analyzed by the extension.";
      }
    });

  } catch (error) {
    console.error("Popup initialization error:", error);

    pageTypeElement.textContent =
      "Extension initialization failed.";
  }
});
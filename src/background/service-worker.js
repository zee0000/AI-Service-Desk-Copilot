chrome.runtime.onInstalled.addListener(() => {
  console.log("AI Service Desk & Contact Center Copilot installed successfully.");
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_CURRENT_TAB") {
    chrome.tabs.query(
      {
        active: true,
        currentWindow: true
      },
      (tabs) => {
        sendResponse({
          success: true,
          tab: tabs[0]
        });
      }
    );

    return true;
  }
});
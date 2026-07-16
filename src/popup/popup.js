// =========================================
// AI SERVICE DESK COPILOT
// POPUP SCRIPT
// =========================================


// -----------------------------------------
// Wait Until Popup Is Loaded
// -----------------------------------------

document.addEventListener(
  "DOMContentLoaded",
  async () => {


    // -------------------------------------
    // Get UI Elements
    // -------------------------------------

    const pageTypeElement =
      document.getElementById(
        "pageType"
      );


    const openSidePanelButton =
      document.getElementById(
        "openSidePanel"
      );


    const analyzePageButton =
      document.getElementById(
        "analyzePage"
      );


    // -------------------------------------
    // Get Current Active Tab
    // -------------------------------------

    let currentTab;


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


      pageTypeElement.textContent =
        "Unable to detect current page.";


      return;


    }


    // -------------------------------------
    // Detect Current Page
    // -------------------------------------

    if (
      !currentTab ||
      !currentTab.url
    ) {


      pageTypeElement.textContent =
        "Unable to detect current page.";


      return;


    }


    const currentUrl =
      currentTab.url;


    if (
      currentUrl.includes(
        "service-now.com"
      )
    ) {


      pageTypeElement.textContent =
        "ServiceNow page detected.";


    }


    else if (
      currentUrl.includes(
        "webex.com"
      )
    ) {


      pageTypeElement.textContent =
        "Webex page detected.";


    }


    else {


      pageTypeElement.textContent =
        "General webpage detected.";


    }


    // -------------------------------------
    // OPEN AI COPILOT SIDE PANEL
    // -------------------------------------

    openSidePanelButton.addEventListener(
      "click",
      async () => {


        try {


          await chrome.sidePanel.open({

            windowId:
              currentTab.windowId

          });


          window.close();


        }


        catch (
          error
        ) {


          console.error(
            "Side panel error:",
            error
          );


          pageTypeElement.textContent =
            "Unable to open side panel.";


        }


      }

    );


    // -------------------------------------
    // ANALYZE CURRENT PAGE
    // -------------------------------------

    analyzePageButton.addEventListener(
      "click",
      async () => {


        try {


          // ---------------------------------
          // Open Side Panel
          // ---------------------------------

          await chrome.sidePanel.open({

            windowId:
              currentTab.windowId

          });


          // ---------------------------------
          // Send Message to Side Panel
          // ---------------------------------

          await chrome.runtime.sendMessage({

            type:
              "ANALYZE_CURRENT_PAGE",

            tabId:
              currentTab.id

          });


          // ---------------------------------
          // Close Popup
          // ---------------------------------

          window.close();


        }


        catch (
          error
        ) {


          console.error(
            "Analyze page error:",
            error
          );


          pageTypeElement.textContent =
            "Unable to analyze current page.";


        }


      }

    );


  }

);
// =========================================
// AI SERVICE DESK COPILOT
// SERVICE WORKER
// =========================================


// -----------------------------------------
// Extension Installed
// -----------------------------------------

chrome.runtime.onInstalled.addListener(

  () => {


    console.log(
      "AI Service Desk Copilot installed."
    );


  }

);


// -----------------------------------------
// Enable Side Panel When Extension Icon
// Is Clicked
// -----------------------------------------

chrome.sidePanel.setPanelBehavior({

  openPanelOnActionClick:
    false

});


// -----------------------------------------
// Ensure Content Script Is Available
// -----------------------------------------

async function ensureContentScript(
  tabId
) {


  try {


    await chrome.tabs.sendMessage(

      tabId,

      {

        type:
          "PING"

      }

    );


    return true;

  }


  catch (
    error
  ) {


    console.log(
      "Content script not available. Injecting..."
    );


    try {


      await chrome.scripting.executeScript({

        target: {

          tabId:
            tabId

        },

        files: [

          "src/content/content.js"

        ]

      });


      return true;

    }


    catch (
      injectionError
    ) {


      console.error(
        "Content script injection failed:",
        injectionError
      );


      return false;

    }

  }

}


// -----------------------------------------
// Message Handling
// -----------------------------------------

chrome.runtime.onMessage.addListener(

  (
    message,
    sender,
    sendResponse
  ) => {


    if (
      message.type ===
      "ENSURE_CONTENT_SCRIPT"
    ) {


      ensureContentScript(

        message.tabId

      )

      .then(

        (
          success
        ) => {


          sendResponse({

            success:
              success

          });


        }

      );


      return true;

    }

  }

);
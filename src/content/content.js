// =========================================
// AI SERVICE DESK COPILOT
// CONTENT SCRIPT
// =========================================


// -----------------------------------------
// Confirm Content Script Is Loaded
// -----------------------------------------

console.log(
  "AI Service Desk Copilot content script loaded."
);


// -----------------------------------------
// Get Current Page Data
// -----------------------------------------

function getCurrentPageData() {

  return {

    url:
      window.location.href,

    title:
      document.title,

    hostname:
      window.location.hostname,

    pathname:
      window.location.pathname

  };

}


// -----------------------------------------
// Extract Visible Page Text
// -----------------------------------------

function getPageText() {

  return document.body.innerText || "";

}


// -----------------------------------------
// Detect ServiceNow Incident
// -----------------------------------------

function detectServiceNowIncident() {

  const url =
    window.location.href;


  const isServiceNow =
    url.includes(".service-now.com");


  const isIncidentPage =
    url.includes("/incident.do");


  if (
    isServiceNow &&
    isIncidentPage
  ) {

    return {

      type:
        "ServiceNow Incident",

      page:
        getCurrentPageData(),

      text:
        getPageText()

    };

  }


  return null;

}


// -----------------------------------------
// Listen for Messages
// -----------------------------------------

chrome.runtime.onMessage.addListener(

  (
    message,
    sender,
    sendResponse
  ) => {


    console.log(
      "Message received:",
      message
    );


    // -------------------------------------
    // PING
    // -------------------------------------
    // Used by the background service worker
    // to check if this content script is active.
    // -------------------------------------

    if (
      message.type ===
      "PING"
    ) {

      sendResponse({

        success:
          true,

        message:
          "Content script is active."

      });


      return true;

    }


    // -------------------------------------
    // ANALYZE PAGE
    // -------------------------------------

    if (
      message.type ===
      "ANALYZE_PAGE"
    ) {


      const pageData =
        getCurrentPageData();


      const incidentData =
        detectServiceNowIncident();


      sendResponse({

        success:
          true,

        page:
          pageData,

        incident:
          incidentData,

        text:
          getPageText()

      });


      return true;

    }


    // -------------------------------------
    // GET PAGE TEXT
    // -------------------------------------

    if (
      message.type ===
      "GET_PAGE_TEXT"
    ) {


      sendResponse({

        success:
          true,

        text:
          getPageText()

      });


      return true;

    }


    // -------------------------------------
    // GET SERVICE NOW INCIDENT DATA
    // -------------------------------------

    if (
      message.type ===
      "GET_INCIDENT_DATA"
    ) {


      const incidentData =
        detectServiceNowIncident();


      sendResponse({

        success:
          true,

        incident:
          incidentData

      });


      return true;

    }


    // -------------------------------------
    // UNKNOWN MESSAGE
    // -------------------------------------

    sendResponse({

      success:
        false,

      error:
        "Unknown message type."

    });


    return true;

  }

);
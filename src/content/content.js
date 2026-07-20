// =========================================
// AI SERVICE DESK COPILOT
// SERVICE NOW CONTENT SCRIPT
// =========================================


// -----------------------------------------
// Confirm Content Script Is Loaded
// -----------------------------------------

console.log(
  "AI Service Desk Copilot content script loaded."
);detectServiceNowIncident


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
// Get Visible Page Text
// -----------------------------------------

function getPageText() {

  return document.body.innerText || "";

}


// -----------------------------------------
// Clean Field Name
// -----------------------------------------

function cleanFieldName(
  fieldName
) {

  if (
    !fieldName
  ) {

    return "";

  }


  return fieldName

    .replace(
      /\s+/g,
      " "
    )

    .replace(
      /[:*]+$/,
      ""
    )

    .trim();

}


// -----------------------------------------
// Get Field Value
// -----------------------------------------

function getFieldValue(
  element
) {


  if (
    !element
  ) {

    return "";

  }


  // Input / Textarea / Select

  if (
    element.tagName ===
    "INPUT" ||

    element.tagName ===
    "TEXTAREA"
  ) {

    return element.value || "";

  }


  if (
    element.tagName ===
    "SELECT"
  ) {

    const selectedOption =
      element.options[
        element.selectedIndex
      ];


    return selectedOption
      ? selectedOption.text
      : "";

  }


  return element.innerText || "";

}


// -----------------------------------------
// Find Label For Element
// -----------------------------------------

function findFieldLabel(
  element
) {


  // Method 1: for attribute

  if (
    element.id
  ) {


    const label =
      document.querySelector(

        `label[for="${CSS.escape(
          element.id
        )}"]`

      );


    if (
      label
    ) {

      return cleanFieldName(
        label.innerText
      );

    }

  }


  // Method 2: Parent label

  const parentLabel =
    element.closest(
      "label"
    );


  if (
    parentLabel
  ) {

    return cleanFieldName(
      parentLabel.innerText
    );

  }


  // Method 3: Previous sibling

  const parent =
    element.parentElement;


  if (
    parent
  ) {


    const possibleLabel =
      parent.querySelector(
        "label"
      );


    if (
      possibleLabel
    ) {

      return cleanFieldName(
        possibleLabel.innerText
      );

    }

  }


  // Method 4: aria-label

  if (
    element.getAttribute(
      "aria-label"
    )
  ) {

    return cleanFieldName(

      element.getAttribute(
        "aria-label"
      )

    );

  }


  // Method 5: Name attribute

  if (
    element.name
  ) {

    return cleanFieldName(
      element.name
    );

  }


  return "";

}


// -----------------------------------------
// Extract ServiceNow Fields
// -----------------------------------------

function extractServiceNowFields() {

    const fields = [];

    const seen = new Set();

    const selectors = [

        "input",

        "textarea",

        "select",

        ".form-control",

        ".sn-widget-text",

        ".sn-widget-display",

        ".outputmsg_text",

        "span",

        "td",

        ".readonly",

        ".form-field",

        ".sn-record-picker"

    ];

    document.querySelectorAll(selectors.join(",")).forEach(element => {

        let label = "";

        let value = "";

        if (element.id) {

            const lbl = document.querySelector(`label[for="${element.id}"]`);

            if (lbl) {

                label = lbl.innerText.trim();

            }

        }

        if (!label) {

            const tr = element.closest("tr");

            if (tr) {

                const tdLabel = tr.querySelector("td.label");

                if (tdLabel) {

                    label = tdLabel.innerText.trim();

                }

            }

        }

        if (!label) {

            const previous = element.previousElementSibling;

            if (previous && previous.tagName === "LABEL") {

                label = previous.innerText.trim();

            }

        }

        if (!label) {

            label = element.getAttribute("aria-label") || "";

        }

        if (!label) {

            label = element.name || "";

        }

        if (

            element.tagName === "INPUT" ||

            element.tagName === "TEXTAREA"

        ) {

            value = element.value;

        }

        else if (

            element.tagName === "SELECT"

        ) {

            value =

                element.options[element.selectedIndex]?.text ||

                "";

        }

        else {

            value = element.innerText;

        }

        label = label.replace(/\*/g, "").trim();

        value = value.trim();

        if (!label || !value) {

            return;

        }

        const key = label.toLowerCase();

        if (seen.has(key)) {

            return;

        }

        seen.add(key);

        fields.push({

            name: label,

            value: value

        });

    });

    console.log("FIELDS EXTRACTED", fields);

    return fields;

}
// -----------------------------------------
// Detect ServiceNow Incident
// -----------------------------------------

// -----------------------------------------
// Detect ServiceNow Incident
// -----------------------------------------

function detectServiceNowIncident() {

    const url = window.location.href;

    const isServiceNow = url.includes(".service-now.com");

    const isIncidentPage = url.includes("incident.do");

    console.log("SERVICE NOW URL:", url);
    console.log("IS SERVICENOW:", isServiceNow);
    console.log("IS INCIDENT PAGE:", isIncidentPage);

    if (!isServiceNow || !isIncidentPage) {

        return null;

    }

    const fields = extractServiceNowFields();

    console.log("EXTRACTED SERVICENOW FIELDS:", fields);

    return {

        type: "ServiceNow Incident",

        page: getCurrentPageData(),

        fields: fields,

        fieldCount: fields.length,

        text: getPageText()

    };

}
// -----------------------------------------
// Message Listener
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

        console.log(
  "CONTENT SCRIPT INCIDENT DATA:",
  incidentData
);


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
    // GET INCIDENT DATA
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
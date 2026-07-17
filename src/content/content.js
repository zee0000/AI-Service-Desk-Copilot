// =========================================
// AI SERVICE DESK COPILOT
// SERVICE NOW CONTENT SCRIPT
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


  const fields =
    [];


  const processedElements =
    new Set();


  // ---------------------------------------
  // Find Inputs
  // ---------------------------------------

  const inputElements =
    document.querySelectorAll(

      `
      input,
      textarea,
      select
      `

    );


  inputElements.forEach(

    (
      element
    ) => {


      // Ignore hidden fields

      if (
        element.type ===
        "hidden"
      ) {

        return;

      }


      // Ignore invisible fields

      const rect =
        element.getBoundingClientRect();


      if (
        rect.width ===
        0 ||

        rect.height ===
        0
      ) {

        return;

      }


      const fieldName =
        findFieldLabel(
          element
        );


      const fieldValue =
        getFieldValue(
          element
        );


      if (
        !fieldName
      ) {

        return;

      }


      if (
        processedElements.has(
          element
        )
      ) {

        return;

      }


      processedElements.add(
        element
      );


      fields.push({

        name:
          fieldName,

        value:
          fieldValue,

        elementId:
          element.id || "",

        elementName:
          element.name || "",

        type:
          element.type ||
          element.tagName.toLowerCase()

      });


    }

  );


  // ---------------------------------------
  // Remove Duplicates
  // ---------------------------------------

  const uniqueFields =
    [];


  const seenNames =
    new Set();


  fields.forEach(

    (
      field
    ) => {


      const normalizedName =
        field.name
          .toLowerCase()
          .trim();


      if (
        seenNames.has(
          normalizedName
        )
      ) {

        return;

      }


      seenNames.add(
        normalizedName
      );


      uniqueFields.push(
        field
      );


    }

  );


  return uniqueFields;

}


// -----------------------------------------
// Detect ServiceNow Incident
// -----------------------------------------

function detectServiceNowIncident() {

  const url =
    window.location.href;


  const isServiceNow =
    url.includes(
      ".service-now.com"
    );


  const isIncidentPage =
    url.includes(
      "/incident.do"
    );


  console.log(
    "SERVICE NOW URL:",
    url
  );


  console.log(
    "IS SERVICENOW:",
    isServiceNow
  );


  console.log(
    "IS INCIDENT PAGE:",
    isIncidentPage
  );


  if (
    isServiceNow &&
    isIncidentPage
  ) {


    const fields =
      extractServiceNowFields();


    console.log(
      "EXTRACTED SERVICENOW FIELDS:",
      fields
    );


    return {

      type:
        "ServiceNow Incident",

      page:
        getCurrentPageData(),

      fields:
        fields,

      text:
        getPageText()

    };

  }


  return null;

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
console.log(
  "AI Service Desk & Contact Center Copilot content script loaded."
);


chrome.runtime.onMessage.addListener(
  (message, sender, sendResponse) => {

    if (message.type === "ANALYZE_PAGE") {

      const pageText =
        document.body.innerText;


      const pageTitle =
        document.title;


      const currentUrl =
        window.location.href;


      const pageData = {

        title: pageTitle,

        url: currentUrl,

        text: pageText.substring(
          0,
          20000
        )

      };


      console.log(
        "Current page data:",
        pageData
      );


      alert(
        "Page content captured successfully."
      );


      sendResponse({

        success: true,

        data: pageData

      });

    }


    return true;

  }
);
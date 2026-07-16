chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "ANALYZE_PAGE") {
    const pageText = document.body.innerText;

    console.log("Current page text:");
    console.log(pageText.substring(0, 5000));

    alert("Page content captured. AI analysis will be added next.");
  }
});
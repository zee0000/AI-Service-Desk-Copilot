// =========================================
// ATTACHMENT DISCOVERY
// =========================================

export function discoverAttachments() {
  console.log("===== USING attachment-discovery.js =====");
  const attachments = [];
  const seen = new Set();

  const links = document.querySelectorAll("a[href*='sys_attachment']");

  console.log("FOUND LINKS:", links.length);

  links.forEach((link) => {
    console.log("LINK:", link.innerText, link.href);
    console.log({
      text: link.innerText,
      title: link.title,
      aria: link.getAttribute("aria-label"),
      href: link.href,
    });

    const name =
      (link.innerText || "").trim() ||
      link.getAttribute("title") ||
      link.getAttribute("download") ||
      link.getAttribute("aria-label") ||
      "Attachment";
    if (
      name.startsWith("Attached by") ||
      name.startsWith("Added by") ||
      name.startsWith("Uploaded by")
    ) {
      return;
    }

    if (seen.has(name)) return;

    seen.add(name);

    attachments.push({
      name,
      url: link.href,
      selected: false,
    });
  });

  console.log("ATTACHMENTS:", attachments);

  return attachments;
}

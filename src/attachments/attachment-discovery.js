// =========================================
// ATTACHMENT DISCOVERY
// =========================================

export function discoverAttachments() {
  const attachments = [];
  const seen = new Set();

  const links = document.querySelectorAll("a[href*='sys_attachment']");

  console.log("FOUND LINKS:", links.length);

  links.forEach((link) => {
    console.log("LINK:", link.innerText, link.href);

    const name = (link.innerText || "").trim();

    if (!name) return;

    if (seen.has(name)) return;

    seen.add(name);

    attachments.push({
      name,
      href: link.href,
      selected: false,
    });
  });

  console.log("ATTACHMENTS:", attachments);

  return attachments;
}

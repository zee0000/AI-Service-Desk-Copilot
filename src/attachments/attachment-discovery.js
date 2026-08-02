// =========================================
// ATTACHMENT DISCOVERY CONNECTOR
// =========================================

export function discoverAttachments() {
  const attachments = [];
  const seen = new Set();

  document.querySelectorAll("a[href*='sys_attachment']").forEach((link) => {
    const name = link.innerText.trim();

    if (!name) return;

    if (seen.has(name)) return;

    seen.add(name);

    attachments.push({
      name,
      href: link.href,
      selected: false,
    });
  });

  console.log("Attachment Discovery:", attachments);

  return attachments;
}

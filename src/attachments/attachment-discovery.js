// =========================================
// SERVICENOW ATTACHMENT DISCOVERY
// =========================================

export function discoverAttachments() {

    const attachments = [];

    // Classic ServiceNow attachment links
    document.querySelectorAll("a[href*='sys_attachment.do']").forEach(link => {

        attachments.push({

            sysId: "",

            name: link.textContent.trim(),

            url: link.href,

            size: "",

            mime: ""

        });

    });

    return attachments;

}
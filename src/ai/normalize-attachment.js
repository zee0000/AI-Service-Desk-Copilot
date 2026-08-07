// ==========================================
// NORMALIZE ATTACHMENTS
// ==========================================

export function normalizeAttachment(file){

    const text = file.content || "";

    return {

    fileName:
    file.metadata?.fileName ||
    file.name ||
    file.fileName ||
    "Unknown",

    type: file.type || "",

    content: text,

    summary: text.substring(0,400),

    // =========================
    // Tickets
    // =========================

    incidentNumber: extract(text,/INC\d+/i),

    kb: extract(text,/KB\d+/i),

    task: extract(text,/TASK\d+/i),

    ritm: extract(text,/RITM\d+/i),

    change: extract(text,/CHG\d+/i),

    // =========================
    // User
    // =========================

    user: extract(text,/User\s*:?\s*(.+)/i),

    caller: extract(text,/Caller\s*:?\s*(.+)/i),

    requestedFor: extract(text,/Requested For\s*:?\s*(.+)/i),

    email: extract(text,/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i),

    phone: extract(text,/Phone\s*:?\s*(.+)/i),

    company: extract(text,/Company\s*:?\s*(.+)/i),

    // =========================
    // Assignment
    // =========================

    assignmentGroup: extract(text,/Assignment Group\s*:?\s*(.+)/i),

    assignedTo: extract(text,/Assigned To\s*:?\s*(.+)/i),

    // =========================
    // Incident
    // =========================

    priority: extract(text,/Priority\s*:?\s*(.+)/i),

    impact: extract(text,/Impact\s*:?\s*(.+)/i),

    urgency: extract(text,/Urgency\s*:?\s*(.+)/i),

    state: extract(text,/State\s*:?\s*(.+)/i),

    category: extract(text,/Category\s*:?\s*(.+)/i),

    subcategory: extract(text,/Subcategory\s*:?\s*(.+)/i),

    // =========================
    // Infrastructure
    // =========================

    server: extract(text,/Server\s*:?\s*(.+)/i),

    hostname: extract(text,/Hostname\s*:?\s*(.+)/i),

    application: extract(text,/Application\s*:?\s*(.+)/i),

    device: extract(text,/Device\s*:?\s*(.+)/i),

    ci: extract(text,/Configuration Item\s*:?\s*(.+)/i),

    businessService: extract(text,/Business Service\s*:?\s*(.+)/i),

    // =========================
    // Errors
    // =========================

    errorCodes: text.match(/0x[a-fA-F0-9]+/g) || [],

    keywords:
        [...new Set(
            (text.match(/[A-Za-z]{5,}/g) || [])
            .map(x=>x.toLowerCase())
        )]
        .slice(0,40)

};

}

function extract(text, regex){

    const match = text.match(regex);

    if (!match) return "";

    return (match[1] || match[0]).trim();

}
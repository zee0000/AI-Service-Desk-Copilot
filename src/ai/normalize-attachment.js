// ==========================================
// NORMALIZE ATTACHMENTS
// ==========================================

export function normalizeAttachment(file){

    const text = file.content || "";

    return {

        fileName: file.metadata?.fileName || "",

        type: file.type || "",

        incidentNumber:
            extract(text,/INC\d+/i),

        kb:
            extract(text,/KB\d+/i),

        task:
            extract(text,/TASK\d+/i),

        ritm:
            extract(text,/RITM\d+/i),

        change:
            extract(text,/CHG\d+/i),

        priority:
            extract(text,/Priority\s*:?\s*(.+)/i),

        assignmentGroup:
            extract(text,/Assignment Group\s*:?\s*(.+)/i),

        user:
            extract(text,/User\s*:?\s*(.+)/i),

        email:
            extract(text,/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i),

        server:
            extract(text,/Server\s*:?\s*(.+)/i),

        ci:
            extract(text,/Configuration Item\s*:?\s*(.+)/i),

        errorCodes:
            text.match(/0x[a-fA-F0-9]+/g) || [],

        content:text

    };

}

function extract(text,regex){

    const match=text.match(regex);

    return match ? match[0] : "";

}
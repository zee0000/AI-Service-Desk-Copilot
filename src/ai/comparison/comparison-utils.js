// =========================================
// COMPARISON HELPERS
// =========================================

export function normalizeText(text = "") {

    return text
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();

}

export function similarity(a, b) {

    a = normalizeText(a);

    b = normalizeText(b);

    if (a === b) return 100;

    if (a.includes(b) || b.includes(a))
        return 85;

    return 0;

}
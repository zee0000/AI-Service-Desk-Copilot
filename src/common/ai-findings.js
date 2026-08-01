// =========================================
// AI FINDINGS
// =========================================

export function createFinding(

    category,
    title,
    description,
    confidence,
    evidence = []

) {

    return {

        id: crypto.randomUUID(),

        category,

        title,

        description,

        confidence,

        evidence,

        created: new Date().toISOString()

    };

}
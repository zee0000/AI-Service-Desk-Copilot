// =========================================
// AI EVIDENCE MODEL
// =========================================

export function createEvidenceModel(recordModel = {}) {

    return {

        meta: recordModel.meta || {},

        fields: recordModel.fields || [],

        timeline: recordModel.timeline || [],

        emails: recordModel.emails || [],

        workNotes: recordModel.workNotes || [],

        attachments: recordModel.attachments || [],

        relatedLists: recordModel.relatedLists || [],

        knowledge: recordModel.knowledge || [],

        findings: {

            similarities: [],

            differences: [],

            conflicts: [],

            missing: [],

            recommendations: []

        }

    };

}
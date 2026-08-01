// =========================================
// AI EVIDENCE ENGINE
// =========================================

export class EvidenceEngine {

    constructor(recordModel) {

        this.record = recordModel;

    }

    getAllEvidence() {

        return [

            ...this.wrap("field", this.record.fields),

            ...this.wrap("timeline", this.record.timeline),

            ...this.wrap("email", this.record.emails),

            ...this.wrap("worknote", this.record.workNotes),

            ...this.wrap("attachment", this.record.attachments),

            ...this.wrap("related", this.record.relatedLists),

            ...this.wrap("knowledge", this.record.knowledge)

        ];

    }

    wrap(type, list = []) {

        return list.map(item => ({

            id: crypto.randomUUID(),

            type,

            selected: true,

            data: item

        }));

    }

}
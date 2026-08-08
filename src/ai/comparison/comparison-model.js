// =========================================
// COMPARISON MODEL
// =========================================

export class ComparisonResult {

    constructor() {

        this.similarities = [];
        this.differences = [];
        this.conflicts = [];
        this.missing = [];
        this.evidence = [];
        this.recommendations = [];

        this.score = 0;
        this.confidence = 0;
        this.summary = "";

    }

}
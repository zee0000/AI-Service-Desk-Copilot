import { ComparisonResult } from "./comparison-model.js";
import { similarity } from "./comparison-utils.js";

export class ComparisonEngine {
  compare(evidence) {
    const result = new ComparisonResult();

    for (let i = 0; i < evidence.length; i++) {
      for (let j = i + 1; j < evidence.length; j++) {
        const left = evidence[i];

        const right = evidence[j];

        const score = similarity(
          JSON.stringify(left.data),

          JSON.stringify(right.data)
        );

        if (score > 80) {
          result.similarities.push({
            left,

            right,

            score,
          });
        }
      }
    }

    result.score = result.similarities.length;

    result.confidence = 95;

    return result;
  }
}
// =========================================
// AI COMPARISON ENGINE
// =========================================

export class ComparisonEngine {
  async compare(documents) {
    console.log("=================================");
    console.log("AI COMPARISON ENGINE");
    console.table(documents);
    console.log("=================================");

    return {
      similarities: [],
      differences: [],
      conflicts: [],
      missing: [],
      evidence: [],
    };
  }
}
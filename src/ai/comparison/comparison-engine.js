import { ComparisonResult } from "./comparison-model.js";
import { similarity } from "./comparison-utils.js";

export class ComparisonEngine {
  compare(evidence) {
  const result = new ComparisonResult();

  for (let i = 0; i < evidence.length; i++) {
    for (let j = i + 1; j < evidence.length; j++) {
      const left = evidence[i];
      const right = evidence[j];

      // Skip files that have no extracted content yet
      if (!left.content?.trim() || !right.content?.trim()) {
        console.log(
          "Skipping comparison - no extracted content:",
          left.name,
          right.name
        );
        continue;
      }

      const score = similarity(left.content, right.content);

      if (score > 80) {
        result.similarities.push({
          left,
          right,
          score,
        });
      } else {
        result.differences.push({
          left,
          right,
          score,
        });
      }
    }
  }

  result.score = result.similarities.length;
  result.confidence = result.similarities.length ? 95 : 0;

  return result;
}
}

import { ComparisonResult } from "./comparison-model.js";
import { similarity } from "./comparison-utils.js";

export class ComparisonEngine {

  compare(evidence = []) {

    const result = new ComparisonResult();

    if (!Array.isArray(evidence) || evidence.length < 2) {
      return result;
    }

    for (let i = 0; i < evidence.length; i++) {

      for (let j = i + 1; j < evidence.length; j++) {

        const left = evidence[i];
        const right = evidence[j];

        const leftContent =
          (left.content ||
           left.text ||
           left.data?.summary ||
           "").trim();

        const rightContent =
          (right.content ||
           right.text ||
           right.data?.summary ||
           "").trim();

        if (!leftContent || !rightContent) {

          console.log(
            "Skipping comparison - no extracted content:",
            left.fileName ||
            left.metadata?.fileName ||
            left.name ||
            "Unknown",

            right.fileName ||
            right.metadata?.fileName ||
            right.name ||
            "Unknown"
          );

          continue;
        }

        const score = similarity(leftContent, rightContent);

        if (score >= 80) {

          result.similarities.push({
            left,
            right,
            score
          });

        } else {

          result.differences.push({
            left,
            right,
            score
          });

        }

      }

    }

    result.score = result.similarities.length;
    result.confidence =
      evidence.length
        ? Math.round(
            (result.similarities.length /
              Math.max(1, evidence.length - 1)) * 100
          )
        : 0;

    return result;

  }

}
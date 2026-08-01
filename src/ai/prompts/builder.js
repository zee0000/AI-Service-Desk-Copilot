// =========================================
// PROMPT BUILDER
// =========================================

export class PromptBuilder {

    build(evidence) {

        return evidence
            .filter(e => e.selected)
            .map(e => {

                return `

TYPE:

${e.type}

CONTENT:

${JSON.stringify(e.data,null,2)}

`;

            })
            .join("\n\n");

    }

}
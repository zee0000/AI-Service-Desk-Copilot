// =========================================
// AI ENGINE
// =========================================

import { PromptBuilder } from "./prompt-builder.js";

export class AIEngine {

    constructor(openRouter){

        this.ai=openRouter;

    }

    async ask(question,evidence){

        const builder=new PromptBuilder();

        const context=builder.build(evidence);

        return this.ai.chat(

            context,

            question

        );

    }

}
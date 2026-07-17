// =========================================
// AI RESPONSE PARSER
// =========================================

"use strict";

export function parseAIResponse(response){

    if(!response){

        return [];

    }

    const sections=[];

    const regex=/# (.*?)\n([\s\S]*?)(?=\n# |\s*$)/g;

    let match;

    while((match=regex.exec(response))!==null){

        sections.push({

            title:match[1].trim(),

            content:match[2].trim()

        });

    }

    if(sections.length===0){

        sections.push({

            title:"AI Response",

            content:response

        });

    }

    return sections;

}
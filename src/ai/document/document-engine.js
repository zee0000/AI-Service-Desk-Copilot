import { detectDocumentType } from "./document-utils.js";

export class DocumentEngine {

    async analyze(file){

        const type = detectDocumentType(file.name);

        return {

            name:file.name,

            size:file.size,

            type,

            aiReady:false,

            text:"",

            summary:"",

            keywords:[],

            entities:[],

            tables:[],

            images:[]

        };

    }

}
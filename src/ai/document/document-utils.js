import { DocumentType } from "./document-types.js";

export function detectDocumentType(name=""){

    const ext = name.split(".").pop().toLowerCase();

    return DocumentType[ext.toUpperCase()] ||
           DocumentType.UNKNOWN;

}
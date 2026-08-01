export class DocumentParser{

    async parse(document){

        switch(document.type){

            case "pdf":

                return this.parsePDF(document);

            case "docx":

                return this.parseDOCX(document);

            case "xlsx":

                return this.parseXLSX(document);

            case "csv":

                return this.parseCSV(document);

            case "txt":

                return this.parseTXT(document);

            case "png":

            case "jpg":

            case "jpeg":

                return this.parseImage(document);

            default:

                return document;

        }

    }

}
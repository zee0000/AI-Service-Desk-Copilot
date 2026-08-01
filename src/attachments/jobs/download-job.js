import { JobStatus } from "./job-status.js";
import { JobType } from "./job-types.js";

export function createDownloadJob(attachment){

    return{

        id:crypto.randomUUID(),

        type:JobType.DOWNLOAD,

        status:JobStatus.WAITING,

        progress:0,

        attachment

    };

}
import { JobStatus } from "./job-status.js";

export class JobQueue{

    constructor(){

        this.jobs=[];

    }

    add(job){

        this.jobs.push(job);

    }

    next(){

        return this.jobs.find(

            j=>j.status===JobStatus.WAITING

        );

    }

    clear(){

        this.jobs=[];

    }

    getAll(){

        return this.jobs;

    }

}
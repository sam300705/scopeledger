import {processQueue} from "../features/notifications/jobs";
import {schedule} from "../features/notifications/reminders";
import {drain} from "../features/contracts/jobs";

const worker={
  async scheduled(){
    const report=await drain();
    console.log(JSON.stringify({event:"document_jobs",...report}));
    const created=await schedule();
    const delivery=await processQueue();
    console.log(JSON.stringify({event:"notification_jobs",created,...delivery}));
    if(report.failed)throw Error("Document jobs require retry.");
  },
};
export default worker;

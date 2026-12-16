import {drain} from "../features/contracts/jobs";

const worker={
  async scheduled(){
    const report=await drain();
    console.log(JSON.stringify({event:"document_jobs",...report}));
    if(report.failed)throw Error("Document jobs require retry.");
  },
};
export default worker;

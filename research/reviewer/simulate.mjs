// SIMULATED rehearsal only. Never read the answer key to construct a submission.
import {mkdirSync,mkdtempSync,writeFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {collect,generate} from "./tool.mjs";
import {schedule} from "./cases.ts";
import {score} from "./score.mjs";
import {report} from "./report.mjs";

export function simulated(packet,covered=null,elapsedMs=1000){
  const unknown=covered===null;
  return {id:packet.id,reviewer:packet.reviewer,version:packet.version,references:[packet.records[0].anchor],
    completeness:unknown?"uncertain":"complete",work:"rounds",confidence:"medium",
    decision:unknown?"unknown":"split",reason:unknown?"trigger":"register",
    covered,excess:unknown?null:packet.demand-covered,elapsedMs,reviewedAt:"2026-04-01T00:00:00.000Z"};
}

export function rehearse(base){
  mkdirSync(base,{recursive:true});
  const root=mkdtempSync(join(base,"SIMULATED-"));
  generate(root);
  for(const role of ["A","B"]){
    for(const {packet:p} of schedule(role).reverse()){
      const answer=p.project==="Brochure"?(role==="A"?1:2):p.project==="Checkout"?2:
        role==="B"&&p.project==="Menu"?0:null;
      const input=join(root,"SIMULATED.json");
      writeFileSync(input,JSON.stringify(simulated(p,answer,role==="A"?3000:4500)));
      collect(root,role,input);
    }
  }
  return report(join(root,"coordinator"),score(join(root,"responses")),true);
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)
  console.log(rehearse("outputs"));

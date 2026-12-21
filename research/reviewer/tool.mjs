import {score} from "./score.mjs";
import {report} from "./report.mjs";
import {readFileSync, mkdirSync, writeFileSync, statSync} from "node:fs";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {schedule} from "./cases.ts";
import {validate} from "./response.mjs";

const template=readFileSync(new URL("./form.html",import.meta.url),"utf8");
export function render(packet){
  return template.replace("/*VALIDATE*/",()=>validate.toString())
    .replace("/*PACKET*/",()=>JSON.stringify(packet).replaceAll("<","\\u003c"));
}
export function generate(root){
  const key=[];
  for(const reviewer of ["A","B"]){
    const dir=join(root,"packets",reviewer);
    mkdirSync(dir,{recursive:true});
    for(const [index,{packet,name,key:answer}] of schedule(reviewer).entries()){
      const file=packet.id+".html";
      writeFileSync(join(dir,file),render(packet));
      key.push({reviewer,sequence:index+1,file,version:packet.version,name,...answer});
    }
  }
  mkdirSync(join(root,"coordinator"),{recursive:true});
  writeFileSync(join(root,"coordinator","key.json"),JSON.stringify(key,null,2)+"\n",{mode:0o600});
}
export function collect(root,reviewer,file){
  if(!["A","B"].includes(reviewer))throw Error("Use reviewer A or B");
  if(statSync(file).size>8192)throw Error("Oversized response");
  const response=JSON.parse(readFileSync(file,"utf8"));
  const entry=schedule(reviewer).find(({packet})=>packet.id===response?.id);
  if(!entry)throw Error("Unassigned case");
  validate(entry.packet,response);
  const dir=join(root,"responses",reviewer);
  mkdirSync(dir,{recursive:true,mode:0o700});
  // Exclusive creation protects against re-opened forms and simultaneous imports.
  writeFileSync(join(dir,response.id+".json"),JSON.stringify(response,null,2)+"\n",{flag:"wx",mode:0o600});
}
if(process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const root="outputs/reviewer";
  const [command,reviewer,file]=process.argv.slice(2);
  if(command==="generate"){
    generate(root);
    console.log("Created 12 packets per reviewer. Send only one assigned HTML at a time. Keep coordinator/ private.");
  }else if(command==="score"){
    const result=score(reviewer??join(root,"responses"));
    console.log("Private report",report(join(root,"coordinator"),result));
    if(result.invalid.length)process.exitCode=2;
  }else if(command==="collect"&&file){
    try{
      collect(root,reviewer,file);
      console.log("Response accepted locally.");
    }catch(error){
      console.error(error.code==="EEXIST"?"Duplicate submission. Original retained.":"Rejected. Check response fields, reviewer, version and file.");
      process.exitCode=1;
    }
  }else{
    console.error("Use generate, score [response-directory] or collect A|B path/to/response.json");
    process.exitCode=1;
  }
}

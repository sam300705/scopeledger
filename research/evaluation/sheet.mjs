import {execFileSync} from "node:child_process";
import {lstatSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {dirname, resolve} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
import {labels, packet, validate} from "../annotation/schema.mjs";

const script=fileURLToPath(new URL("./sheet.py",import.meta.url));
function local(file,suffix,create=false){
  if(typeof file!=="string"||!file.endsWith(suffix)||file.split(/[\\/]/).includes(".."))
    throw Error("Use an explicit local "+suffix+" path");
  const path=resolve(file);
  const parents=[];
  for(let dir=dirname(path);dir!==dirname(dir);dir=dirname(dir))parents.unshift(dir);
  for(const parent of parents){
    if(create&&!lstatSync(parent,{throwIfNoEntry:false}))mkdirSync(parent,{mode:0o700});
    if(!lstatSync(parent).isDirectory())throw Error("Expected a local directory");
  }
  return path;
}

function call(op,p,data=Buffer.alloc(0)){
  const input=Buffer.concat([Buffer.from(JSON.stringify({...p,labels})+"\n"),data]);
  return execFileSync("python3",["-B",script,op],{input,stdio:"pipe",timeout:15000});
}

export function generate(id,file){
  const assigned=packet(id,"A");
  const path=local(file,".xlsx",true);
  writeFileSync(path,call("generate",assigned),{flag:"wx",mode:0o600});
  return path;
}

export function accept(id,file){
  const assigned=packet(id,"A");
  const path=local(file,".xlsx");
  const stat=lstatSync(path);
  if(!stat.isFile()||stat.size>1000000)throw Error("Use a regular workbook up to 1 MB");
  const response=JSON.parse(call("accept",assigned,readFileSync(path)).toString());
  return validate(assigned,response);
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [op,id,file,output]=process.argv.slice(2);
  try{
    if(op==="generate"&&!output)generate(id,file);
    else if(op==="accept"&&output){
      const r=accept(id,file);
      writeFileSync(local(output,".json",true),JSON.stringify(r,null,2)+"\n",{flag:"wx",mode:0o600});
    }else throw Error("Usage");
  }catch(error){
    console.error(error.code==="EEXIST"?"Original retained. Choose an unused output path.":
      "Check assignment, workbook, fields and paths. Use generate CASE FILE.xlsx or accept CASE FILE.xlsx OUTPUT.json");
    process.exitCode=1;
  }
}

import {execFileSync} from "node:child_process";
import {mkdirSync,mkdtempSync,readdirSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {generate,accept,saveComparison} from "./compare.mjs";
import {rehearse} from "../reviewer/simulate.mjs";

mkdirSync("outputs",{recursive:true});
const root=mkdtempSync("outputs/SIMULATED-baseline-");
const py=fileURLToPath(new URL("./rehearse.py",import.meta.url));
generate(join(root,"packets"));
execFileSync("python3",[py,"fill",root]);
const html=join(rehearse(root),"..","..","responses");
for(const slot of ["A","B"]){
  const dir=join(root,"returns",slot);
  for(const file of readdirSync(dir))accept(root,slot,join(dir,file));
}
const report=saveComparison(join(root,"responses"),html,root,true);
console.log(report);
if(process.argv.includes("--recalculate")){
  const folder=join(root,"recalculated");
  mkdirSync(folder);
  execFileSync("soffice",["--headless","--convert-to","xlsx","--outdir",folder,join(root,"SIMULATED-formula-tests.xlsx")],{timeout:180000});
  execFileSync("python3",[py,"check",join(folder,"SIMULATED-formula-tests.xlsx")],{stdio:"inherit"});
}

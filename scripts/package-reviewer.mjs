// Build a coordinator-only Node distribution from an explicit allowlist.
// Never copy existing outputs, collected files or generated keys.
import ts from "typescript";
import {mkdirSync,readFileSync,writeFileSync,mkdtempSync,copyFileSync} from "node:fs";
import {join,dirname} from "node:path";
import {execFileSync} from "node:child_process";

mkdirSync("outputs",{recursive:true});
const dir=mkdtempSync("outputs/Goal-2-");
const files=[
  "research/reviewer/cases.ts","tests/fixtures/trusted-history.ts",
  "features/entitlements/preview.ts","features/entitlements/example.ts",
  ...["tool.mjs","score.mjs","agreement.mjs","report.mjs","response.mjs","simulate.mjs","form.html"].map(f=>"research/reviewer/"+f),
  "tests/reviewer-score.test.mjs","tests/reviewer.test.mjs",
  "docs/research-v2/GOAL-1.md","docs/research-v2/GOAL-2.md","docs/research-v2/GOAL-3-PROMPT.txt"
];
for(const file of files){
  const out=join(dir,file.replace(/\.ts$/,".mjs"));
  mkdirSync(dirname(out),{recursive:true});
  let code=readFileSync(file,"utf8");
  if(file.endsWith(".ts")){
    code=ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  }
  if(out.endsWith(".mjs")){
    code=code.replace(/from "(\.\.?\/[^"]+)"/g,(_,path)=>'from "'+path.replace(/(?:\.ts|\.mjs)?$/,".mjs")+'"');
  }
  writeFileSync(out,code);
}
copyFileSync(join(dir,"docs/research-v2/GOAL-2.md"),join(dir,"README.md"));
const run=(...args)=>execFileSync(process.execPath,args,{cwd:dir,encoding:"utf8"});
run("--test","tests/reviewer.test.mjs","tests/reviewer-score.test.mjs");
const sample=run("research/reviewer/simulate.mjs").trim();
mkdirSync(join(dir,"SIMULATED"));
for(const f of ["summary.md","evaluation.json","adjudication.csv","reconciliation.json"])
  copyFileSync(join(dir,sample,f),join(dir,"SIMULATED",f));
execFileSync("zip",["-qr","../"+dir.split("/").at(-1)+".zip","README.md","SIMULATED","docs","research","tests","features"],{cwd:dir});
console.log(dir+".zip");

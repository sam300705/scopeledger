import {mkdirSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {z} from "zod";

const target=z.enum(["local","test","staging","production"]);
const service=z.string().regex(/^[a-z][a-z0-9-]{1,61}$/);
const https=z.string().url().refine(s=>{
  const url=new URL(s);
  return url.protocol==="https:"&&!url.username&&!url.password&&!url.search&&!url.hash;
});
const inputs=z.object({
  RELEASE_TARGET:target,APP_ORIGIN:https.refine(s=>new URL(s).origin===s&&!new URL(s).port),
  OIDC_ISSUER:https,OIDC_CLIENT_ID:z.string().trim().min(1).max(256),
  D1_ID:z.string().uuid(),DOCUMENT_SCANNER_SERVICE:service,
  DOCUMENT_OCR_SERVICE:service.optional(),SCOPE_CLASSIFIER_SERVICE:service.optional(),NOTICE_SERVICE_NAME:service.optional(),
});

export function releaseConfig(name,env,example=false){
  target.parse(name);
  const remote=name==="production"||name==="staging";
  const prefix="scopeledger-"+name;
  const sample=example||!remote;
  const c=inputs.parse(sample?{
    RELEASE_TARGET:name,APP_ORIGIN:"https://"+prefix+".invalid",OIDC_ISSUER:"https://identity-"+name+".invalid",
    OIDC_CLIENT_ID:"example-"+name,D1_ID:"00000000-0000-4000-8000-00000000000"+(target.options.indexOf(name)+1),
    DOCUMENT_SCANNER_SERVICE:prefix+"-scan",
  }:env);
  if(c.RELEASE_TARGET!==name)throw Error("Environment does not match release target");
  if(!sample&&([c.APP_ORIGIN,c.OIDC_ISSUER].some(s=>{
    const host=new URL(s).hostname;
    return !host.includes(".")||/(^|\.)(invalid|example|test|localhost|local)$/.test(host)||/^[0-9.]+$/.test(host)||host.endsWith(".");
  })||
      c.D1_ID.startsWith("00000000-")||c.OIDC_CLIENT_ID.startsWith("example-")))throw Error("Replace example settings");
  const queue=prefix+"-documents";
  const shared={
    compatibility_date:"2026-05-15",compatibility_flags:["nodejs_compat"],workers_dev:false,preview_urls:false,
    observability:{enabled:true,logs:{enabled:true,invocation_logs:false}},
    d1_databases:[{binding:"DB",database_name:prefix,database_id:c.D1_ID,migrations_dir:"../../drizzle"}],
    r2_buckets:[{binding:"PRIVATE_DOCUMENTS",bucket_name:prefix+"-private"}],
  };
  const storage={DOCUMENT_STORAGE:remote?"r2":"d1",DOCUMENT_BACKGROUND:String(remote),
    DOCUMENT_LIMIT_BYTES:"524288",DOCUMENT_SCAN_REQUIRED:String(remote)};
  const services=remote?[{binding:"DOCUMENT_SCANNER",service:c.DOCUMENT_SCANNER_SERVICE}]:[];
  if(c.DOCUMENT_OCR_SERVICE)services.push({binding:"DOCUMENT_OCR",service:c.DOCUMENT_OCR_SERVICE});
  const web={...shared,name:prefix,main:"../../dist/server/index.js",no_bundle:true,
    rules:[{type:"ESModule",globs:["**/*.js","**/*.mjs"]}],assets:{directory:"../../dist/client"},
    routes:remote?[{pattern:new URL(c.APP_ORIGIN).hostname,custom_domain:true}]:[],
    vars:{...storage,AUTH_MODE:"oidc",APP_ORIGIN:c.APP_ORIGIN,OIDC_ISSUER:c.OIDC_ISSUER,OIDC_CLIENT_ID:c.OIDC_CLIENT_ID,
      CLASSIFIER_OFFLINE:"true",CLASSIFIER_USER_LIMIT:"15",CLASSIFIER_HOURLY_LIMIT:"30",
      CLASSIFIER_BUDGET_MICROS:"0",CLASSIFIER_CALL_MICROS:"0"},
    services:[...services,...(c.SCOPE_CLASSIFIER_SERVICE?[{binding:"SCOPE_CLASSIFIER",service:c.SCOPE_CLASSIFIER_SERVICE}]:[])],
    queues:{producers:remote?[{binding:"DOCUMENT_QUEUE",queue}]:[]}};
  const jobs={...shared,name:prefix+"-jobs",main:"../../workers/documents.ts",
    vars:{...storage,NOTICE_MODE:"preview"},triggers:{crons:["*/2 * * * *"]},
    services:[...services,...(c.NOTICE_SERVICE_NAME?[{binding:"NOTICE_SERVICE",service:c.NOTICE_SERVICE_NAME}]:[])],
    queues:{consumers:remote?[{queue,max_batch_size:5,max_batch_timeout:5,max_retries:3,dead_letter_queue:queue+"-dead"}]:[]}};
  return {web,jobs};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [name,mode,...extra]=process.argv.slice(2);
  if(extra.length||!["--example","--configured"].includes(mode))throw Error("Choose --example or --configured");
  const configs=releaseConfig(name,process.env,mode==="--example");
  const dir="outputs/"+name+"-"+mode.slice(2);
  mkdirSync(dir,{recursive:true});
  for(const [key,value] of Object.entries(configs)){
    writeFileSync(dir+"/"+key+".json",JSON.stringify(value,null,2)+"\n",{mode:0o600});
  }
  console.log("Prepared "+dir+" locally. No resources created.");
}

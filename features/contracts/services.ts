import {env} from "cloudflare:workers";
import {z} from "zod";
import {ApiError} from "@/lib/database";
import {extract,suggest} from "./extract";
import {maxBytes,type Clause} from "./model";

type Service={fetch:(request:Request)=>Promise<Response>};
type Configuration={
  DOCUMENT_LIMIT_BYTES?:string;
  DOCUMENT_SCAN_REQUIRED?:string;
  DOCUMENT_SCANNER?:Service;
  DOCUMENT_OCR?:Service;
};
const config=env as Configuration;

export function scannerReady(){
  const required=config.DOCUMENT_SCAN_REQUIRED??"false";
  return required==="false"||(required==="true"&&typeof config.DOCUMENT_SCANNER?.fetch==="function");
}

export function uploadLimit(){
  const value=Number(config.DOCUMENT_LIMIT_BYTES??maxBytes);
  if(!Number.isSafeInteger(value)||value<1||value>maxBytes)
    throw new ApiError(503,"Invalid document limit configuration.");
  return value;
}

async function invoke(service:Service,path:string,bytes:ArrayBuffer,hash:string){
  try{
    const response=await service.fetch(new Request("https://documents.internal/"+path,{
      method:"POST",headers:{"Content-Type":"application/octet-stream","X-Content-SHA256":hash},
      body:bytes.slice(0),signal:AbortSignal.timeout(15000),
    }));
    if(!response.ok)throw Error();
    const data=await response.json() as {sha256?:string};
    if(data?.sha256!==hash)throw Error();
    return data;
  }catch{
    throw new ApiError(503,"Document service unavailable. Refresh the vault and retry processing.");
  }
}

const recognition=z.object({
  pages:z.array(z.object({text:z.string().trim().min(1).max(60000),confidence:z.number().min(0).max(1)})).min(1).max(50)
});

export async function processDocument(file:{id:string;original:ArrayBuffer;filename:string;sha256:string}){
  const {id,original,filename,sha256}=file;
  if(config.DOCUMENT_SCANNER){
    const result=await invoke(config.DOCUMENT_SCANNER,"scan",original,sha256);
    const verdict=z.object({clean:z.boolean()}).safeParse(result);
    if(!verdict.success)throw new ApiError(503,"Invalid scanner response. Retry processing.");
    if(!verdict.data.clean)return {clauses:null,issue:"Document held by the configured scanner."};
  }else if((config.DOCUMENT_SCAN_REQUIRED??"false")!=="false"){
    throw new ApiError(503,"Required scanner unavailable. Retry from the vault after configuration.");
  }
  const result=await extract(new Uint8Array(original),filename,id);
  if(!config.DOCUMENT_OCR||!result.pageCount)return result;
  const scan=recognition.safeParse(await invoke(config.DOCUMENT_OCR,"ocr",original,sha256));
  if(!scan.success||scan.data.pages.length!==result.pageCount)throw new ApiError(503,"Invalid OCR response. Retry processing.");
  const clauses:Clause[]=[];
  let length=0;
  for(const [index,page] of scan.data.pages.entries()){
    for(const [line,value] of page.text.split(/\r\n?|\n/).entries()){
      const text=value.trim();
      if(!text)continue;
      length+=text.length;
      if(length>60000||clauses.length>=150||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text))
        return {clauses:null,issue:"OCR output exceeds review limits or includes binary data."};
      clauses.push({id:id+"-"+(clauses.length+1),text,source:id,suggestion:suggest(text),
        anchor:"OCR page "+(index+1)+" · line "+(line+1)+" · confidence "+Math.round(page.confidence*100)+"%"});
    }
  }
  return {clauses,issue:"OCR transcription. Compare every page and number against the original before publication."};
}

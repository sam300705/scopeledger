import {db,json} from "@/lib/server";
import {settings} from "@/features/auth/session";
import {bindings} from "@/features/contracts/storage";
import {scannerReady,uploadLimit} from "@/features/contracts/services";

export async function GET(){
  try{
    settings();
    uploadLimit();
    const storage=bindings.DOCUMENT_STORAGE??"d1";
    const background=bindings.DOCUMENT_BACKGROUND??"false";
    if(!scannerReady()||!["true","false"].includes(background)||!["d1","r2"].includes(storage))throw Error();
    if(storage==="r2"&&typeof bindings.PRIVATE_DOCUMENTS?.get!=="function")throw Error();
    // A scheduled-only deployment can omit the wake-up queue.
    if(background==="true"&&bindings.DOCUMENT_QUEUE&&typeof bindings.DOCUMENT_QUEUE.send!=="function")throw Error();
    // Check required schema without reading tenant records.
    await db().prepare("SELECT days,revision FROM source_retention LIMIT 0").all();
    return json({status:"ready"});
  }catch{
    return json({status:"unavailable"},503);
  }
}

import {db,json} from "@/lib/server";
import {settings} from "@/features/auth/session";
import {bindings} from "@/features/contracts/storage";
import {uploadLimit} from "@/features/contracts/services";

export async function GET(){
  try{
    settings();
    uploadLimit();
    if(bindings.DOCUMENT_STORAGE==="r2"&&!bindings.PRIVATE_DOCUMENTS)throw Error();
    // Check required schema without reading tenant records.
    await db().prepare("SELECT days,revision FROM source_retention LIMIT 0").all();
    return json({status:"ready"});
  }catch{
    return json({status:"unavailable"},503);
  }
}

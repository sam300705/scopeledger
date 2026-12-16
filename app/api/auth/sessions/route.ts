import {headers} from "next/headers";
import {digest,readCookie,sessionName,settings} from "@/features/auth/session";
import {ApiError,checkOrigin,db,failure,identity,json} from "@/lib/server";

async function session(){
  const config=settings();
  const user=await identity();
  if(config.mode!=="oidc")throw new ApiError(403,"Sessions are managed by your host.");
  const token=readCookie((await headers()).get("cookie"),sessionName);
  if(!token)throw new ApiError(401,"Sign in again.");
  return [user.userId,config.audience,await digest(token)] as const;
}

export async function GET(){
  try {
    const [user,audience,current]=await session();
    const row=await db().prepare(`SELECT max(CASE WHEN digest=? THEN expires_at END) AS expires,
      count(*)-1 AS others FROM sessions WHERE user_id=? AND audience=? AND expires_at>?`)
      .bind(current,user,audience,Date.now()).first<{expires:number|null;others:number}>();
    if(!row?.expires)throw new ApiError(401,"Sign in again.");
    return json(row);
  }catch(error){return failure(error);}
}

export async function DELETE(request:Request){
  try {
    checkOrigin(request);
    const [user,audience,current]=await session();
    const [result]=await db().batch([db().prepare(`DELETE FROM sessions WHERE user_id=? AND audience=? AND digest<>?
      AND EXISTS (SELECT 1 FROM sessions WHERE digest=? AND expires_at>?)`)
      .bind(user,audience,current,current,Date.now())]);
    return json({removed:result.meta.changes});
  }catch(error){return failure(error);}
}

import Inbox from "@/features/proposals/inbox";
import Portal from "@/features/proposals/portal";

export default async function Page({searchParams}:{searchParams:Promise<{id?:string}>}){
  const {id}=await searchParams;
  if(id===undefined)return <Inbox/>;
  if(typeof id!=="string"||!/^[a-f0-9-]{36}$/i.test(id))return <p>Open the proposal link supplied by the agency.</p>;
  return <Portal key={id} id={id}/>;
}

export function template(topic:string,entity:string){
  const proposal=topic==="Proposal issued"||topic==="Proposal expiring";
  const text=proposal?"Sign in with your authorized account to review the proposal.":
    topic==="Invitation created"?"Sign in to review your pending workspace invitation.":
    "Sign in to your workspace to review this update.";
  return {subject:"ScopeLedger · "+topic,text,path:proposal?"/portal?id="+encodeURIComponent(entity):"/"};
}

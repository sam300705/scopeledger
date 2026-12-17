import {PDFDocument,StandardFonts,rgb,type PDFPage} from "pdf-lib";
import {labels,type Issue,type Feedback,type Proposal} from "./domain";

export async function proposalPdf(d:Proposal,issue?:Issue,responses:Feedback[]=[]){
  const pdf=await PDFDocument.create();
  const regular=await pdf.embedFont(StandardFonts.Helvetica);
  const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink=rgb(.08,.15,.24),muted=rgb(.29,.36,.45);
  const color=Number.parseInt(d.brand.slice(1),16);
  const accent=rgb((color>>16&255)/255,(color>>8&255)/255,(color&255)/255);
  const money=(v:number)=>d.currency+" "+(v/100).toFixed(2);
  const ref="SL-"+d.id.slice(0,8).toUpperCase()+" / V"+d.version;
  const status=issue?.status.toUpperCase()??"DRAFT";
  pdf.setTitle(status+" change proposal "+ref);
  let page:PDFPage,y=0;
  function start(){
    page=pdf.addPage([595,842]);
    page.drawRectangle({x:44,y:792,width:507,height:5,color:accent});
    page.drawText("CHANGE PROPOSAL     /     "+status,{x:44,y:764,font:bold,size:11,color:ink});
    page.drawText(ref,{x:416,y:764,font:bold,size:10,color:ink});
    page.drawText(issue?"Verify current status with the agency before acceptance":"Draft only   /   Not issued for acceptance",{x:44,y:32,font:regular,size:9,color:muted});
    y=732;
  }
  function room(height:number){if(y-height<54)start();}
  function write(text:string,size=11,strong=false,width=502){
    const font=strong?bold:regular;
    const fits=(line:string)=>font.widthOfTextAtSize(line,size)<=width;
    const print=(line:string)=>{
      room(size+6);
      page.drawText(line,{x:44,y,font,size,color:strong?ink:muted});
      y-=size+5;
    };
    for(const para of text.split(/\r?\n/)){
      let line="";
      for(const word of para.trim().split(/\s+/)){
        if(line&&!fits(line+" "+word)){print(line);line="";}
        if(line)line+=" ";
        for(const char of word){
          if(!fits(line+char)){print(line);line="";}
          line+=char;
        }
      }
      print(line);
    }
  }
  function heading(title:string){
    room(52);y-=7;write(title,13,true);
  }
  function amount(label:string,value:number,highlight=false){
    room(28);
    const font=highlight?bold:regular;
    const price=money(value);
    if(highlight)page.drawRectangle({x:38,y:y-7,width:519,height:24,color:rgb(.91,.94,.97)});
    page.drawText(label,{x:44,y,font,size:11,color:ink});
    page.drawText(price,{x:545-font.widthOfTextAtSize(price,11),y,font,size:11,color:ink});
    y-=21;
  }
  start();
  write([d.monogram,d.agency].filter(Boolean).join("   /   "),19,true);
  write(d.details.contact);
  heading(d.project);
  write("Prepared for "+d.client);
  if(issue){
    write("Issued "+issue.issued_at.slice(0,10)+" to "+issue.email);
    write("Expires "+d.details.expires+" ("+issue.zone+")");
  }else write("Drafted "+d.created.slice(0,10)+"    /    Proposed expiry "+d.details.expires);
  heading("Original request");
  write(d.request);
  write("Reviewed scope: "+d.classification.replaceAll("_"," "),11,true);
  heading(labels.references);write(d.details.references);
  heading("Deliverables and fees");
  for(const [i,line] of d.lines.entries()){
    room(56);write((i+1)+". "+line.description,11,true);
    amount(line.minutes+" min   /   "+(line.pricing==="fixed"?"Fixed fee":money(line.price)+" per hour"),line.gross);
  }
  room(172);
  amount("Subtotal   /   "+d.minutes+" min",d.gross);
  amount("Discount",-d.discount);
  amount("Absorbed work",-d.absorbed);
  amount("Before tax",d.net);
  amount("Tax",d.tax);
  amount("Total",d.total,true);
  for(const key of ["exclusions","assumptions","schedule","payment","instructions"] as const){
    heading(labels[key]);
    if(key==="schedule")write("Estimated impact: "+d.delay+" days");
    write(d.details[key]);
  }
  if(issue&&responses.length){
    heading("Client response history");
    write("Proposal "+d.id);
    for(const r of responses){
      room(52);
      write(r.action.toUpperCase()+"   /   "+r.created_at,11,true);
      if(r.message)write(r.message);
    }
  }
  pdf.getPages().forEach((p,i)=>p.drawText((i+1)+" / "+pdf.getPageCount(),{x:497,y:32,font:bold,size:9,color:ink}));
  return pdf.save();
}

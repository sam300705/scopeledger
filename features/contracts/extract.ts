import { Unzip, UnzipInflate } from "fflate";
import { SaxesParser } from "saxes";
import { getDocumentProxy } from "unpdf";
import type { Category, Clause } from "./model";

const utf8 = new TextDecoder("utf-8",{fatal:true});
class InvalidDocument extends Error {}
function reject(message:string):never {throw new InvalidDocument(message);}

export function suggest(text:string): Category {
  const patterns: [RegExp,Category][] = [
    [/\b(excludes?|excluded|exclusions?|out of scope|not included)\b/i,"Exclusion"],
    [/\b(revisions?|iterations?|rounds?)\b/i,"Revision limit"],
    [/\b(assumptions?|assumes?)\b/i,"Assumption"],
    [/\b(warrant(?:y|ies)|defect liability)\b/i,"Warranty"],
    [/\b(maintenance|support period|service level)\b/i,"Maintenance"],
    [/\b(payments?|invoic\w*|payable|deposit|instalments?)\b/i,"Payment term"],
    [/\b(client|customer) (shall|must|will|provides|is responsible)\b/i,"Client responsibility"],
    [/\b(integrat\w*|webhooks?|third.party api)\b/i,"Integration"],
    [/\b(supported platforms?|android|ios|windows|macos|browsers?)\b/i,"Supported platform"],
    [/\b(latency|response time|uptime|throughput|concurrent users|encryption)\b/i,"Technical constraint"],
    [/\b(system|application|user|software) (must|shall|can)\b/i,"Functional requirement"],
    [/\b(depends?|dependencies|provided by|requires?)\b/i,"Dependency"],
    [/\b(acceptance|accepted|sign.off)\b/i,"Acceptance criteria"],
    [/(price|hourly|payment|fees?|budget|USD|INR|[$₹€£])/i,"Commercial term"],
    [/\b(deadline|weeks?|days?|schedule|due)\b/i,"Schedule"],
    [/\b(up to|maximum|at most|limit)\b/i,"Quantity limit"],
    [/\b(deliver\w*|includes?|build|implement\w*)\b/i,"Deliverable"],
  ];
  return patterns.find(([pattern])=>pattern.test(text))?.[1]??"Other";
}

function docx(bytes:Uint8Array, emit:(text:string,anchor:string)=>void) {
  let entries=0, found=false, finished=false, size=0;
  const parts:Uint8Array[]=[];
  const archive=new Unzip(file=>{
    if (++entries>500 || /vbaProject|embeddings\//i.test(file.name)) reject("Unsupported embedded content or excessive archive entries.");
    if (file.name!=="word/document.xml") return;
    if (found || (file.originalSize??0)>2000000) reject("Invalid or oversized DOCX body.");
    found=true;
    file.ondata=(error,chunk,final)=>{
      if (error) throw error;
      size+=chunk.length;
      if (size>2000000) reject("DOCX body exceeds the extraction limit.");
      parts.push(chunk);
      finished=final;
    };
    file.start();
  });
  archive.register(UnzipInflate);
  for(let i=0;i<bytes.length;i+=1024) archive.push(bytes.subarray(i,i+1024),i+1024>=bytes.length);
  if (!finished) reject("Missing or incomplete Word document body.");
  const xml=new Uint8Array(size);
  let offset=0;
  for(const part of parts){xml.set(part,offset);offset+=part.length;}
  const parser=new SaxesParser({xmlns:true});
  let paragraph=0, text="", inText=false, depth=0;
  parser.on("doctype",()=>reject("Document type declarations are unsupported."));
  parser.on("opentag",tag=>{
    if (++depth>100) reject("Document nesting is too deep.");
    if (["ins","del","moveFrom","moveTo"].includes(tag.local)) reject("Resolve tracked changes before upload.");
    if (tag.local==="p") {paragraph++;text="";}
    if (tag.local==="t") inText=true;
    if (["tab","br","cr"].includes(tag.local)) text+=" ";
  });
  parser.on("text",value=>{if(inText)text+=value;});
  parser.on("closetag",tag=>{
    depth--;
    if (tag.local==="t") inText=false;
    if (tag.local==="p") emit(text,"Paragraph "+paragraph);
  });
  parser.write(utf8.decode(xml)).close();
}

export async function extract(bytes:Uint8Array, filename:string, source:string) {
  const clauses:Clause[]=[];
  let length=0;
  function emit(value:string,anchor:string) {
    const text=value.trim();
    if(!text) return;
    if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) reject("Binary content is unsupported.");
    length+=text.length;
    if(length>60000 || clauses.length>=150) reject("Split the document into fewer than 151 clauses and 60,000 characters.");
    clauses.push({id:source+"-"+(clauses.length+1),source,anchor,text,suggestion:suggest(text)});
  }
  try {
    if (/\.txt$/i.test(filename)) {
      if((bytes[0]===80&&bytes[1]===75&&bytes[2]===3)||String.fromCharCode(...bytes.subarray(0,5))==="%PDF-")
        reject("File contents do not match the selected document format.");
      utf8.decode(bytes).split(/\r\n?|\n/).forEach((line,i)=>emit(line,"Line "+(i+1)));
    } else if (/\.docx$/i.test(filename) && bytes[0]===80 && bytes[1]===75) {
      docx(bytes,emit);
    } else if (/\.pdf$/i.test(filename) && utf8.decode(bytes.subarray(0,5))==="%PDF-") {
      const pdf=await getDocumentProxy(bytes.slice(),{useWasm:false,stopAtErrors:true});
      try {
        if(pdf.numPages>50) reject("PDF exceeds the 50-page limit.");
        for(let page=1;page<=pdf.numPages;page++) {
          const before=clauses.length;
          const content=await (await pdf.getPage(page)).getTextContent();
          let line="", n=0;
          for(const item of content.items) if("str" in item) {
            line+=item.str;
            if(item.hasEOL){emit(line,`Page ${page} · line ${++n}`);line="";}
          }
          emit(line,`Page ${page} · line ${++n}`);
          if(clauses.length===before)return {clauses:null,issue:"A PDF page has no readable text. Provide a checked OCR copy.",pageCount:pdf.numPages};
        }
      } finally {await pdf.loadingTask.destroy();}
    } else reject("File contents do not match the selected document format.");
    if(!clauses.length) reject("No readable clauses found.");
    return {clauses,issue:null};
  } catch(error) {
    return {clauses:null,issue:error instanceof InvalidDocument ? error.message :
      "Extraction failed. Check the file format, encoding and encryption, then upload a corrected copy."};
  }
}

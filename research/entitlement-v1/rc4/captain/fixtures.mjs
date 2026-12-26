import {execFileSync} from 'node:child_process';
import {ingest} from '../../rc3/core/intake.mjs';
export const early='2026-03-01T00:00:00.000Z',late='2026-03-10T00:00:00.000Z';
export function record(id,lines,format='txt',effective=early,recorded=early){
 const base64=format==='txt'?Buffer.from(lines.join('\n')).toString('base64'):execFileSync('python3',['-B','-c',`
import sys,base64,json
from fixtures import pdf,docx,para
lines=json.load(sys.stdin)
raw=pdf(lines) if sys.argv[1]=='pdf' else docx(''.join(map(para,lines)))
print(base64.b64encode(raw).decode())`,format],{cwd:new URL('../../rc3/ingestion/',import.meta.url),input:JSON.stringify(lines),encoding:'utf8'}).trim();
 const wire={v:1,id,revision:'r1',format,base64};
 return {document:ingest(wire),effective,recorded};
}
export const originals=()=>[
 record('agreement',['Ana may return prints.','Ana must inspect prints.'],'pdf'),
 record('change',['Replaces agreement@r1.','Ana must not return prints.','Bo may repair files if signed.'],'docx',early,late)
];

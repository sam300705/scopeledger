import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const cases={
  engine:[
    ["p.order==='fifo'?fifo:fefo","fifo"],
    ['selected?selected[i++]','selected?selected.reverse()[i++]'],
    ['end<=at','end<at'],
    ['b.carry?.cap??0','0'],
    ['Math.min(b.A,b.carry?.cap??0)','b.A'],
    ["!b.H || p.cross!=='block'","true"],
    ["!b.closed || p.cross==='honor'","true"],
    ['parent.owner===e.owner','true'],
    ['move(b,-q,q)','move(b,-q,0,q)'],
    ['move(b,0,-q,q)','move(b,q,-q)'],
    ['part.n-=q','part.n-=0'],
    ['original.parts[i].n+=q','original.parts[i].n+=0'],
    ["check(part,'RESIDUAL')","if(!part) break"],
    ["e.kind==='reverse'?'consume'","e.kind==='reverse'?'convert'"],
    ['canonical(prev)===canonical(e)','true'],
    ['!s.keys.has(e.key)','true'],
    ['order(s.last,e)<0','order(s.last,e)<=0'],
    ['entry.signature===canonical(p)','true'],
    ['canonical(e)===canonical(rows[i])','true'],
    ['suffix[0].at>token.T','suffix[0].at>=token.T'],
    ['T>=token.T','true']
  ],
  domain:[
    ['safe(n) && n>0','n>0'],
    ['product%divisor===0n','true'],
    ['e.currency===p.currency','true'],
    ["requireThat(p.undo,'POLICY')","requireThat(true,'POLICY')"]
  ],
  history:[
    ['e.known>K','false'],['e.at>T','false'],['r.recorded<=K','true'],
    ['r.permitted===true','true'],["allowed.has(e.source+':'+e.revision)",'true']
  ],
  storage:[
    ["transaction('IMMEDIATE'","transaction('DEFERRED'"],
    ['v===expected','true'],['prior.data===data','true'],['prior.start===expected','true'],
    ['return prior.start+batch.length','return v'],
    ['row.data===canonical(e)','true']
  ]
};
const dir=mkdtempSync(join(import.meta.dirname,'.mut-'));
try{
  const tests=['accounting.test','history.test','storage.test'];
  const sources={};
  function write(name,data){writeFileSync(join(dir,name+'.mjs'),data);}
  for(const name of [...Object.keys(cases),'index','samples',...tests]){
    const data=readFileSync(join(import.meta.dirname,name+'.mjs'),'utf8')
      .replace('../../reference-balance','../../../reference-balance');
    write(name,data);
    sources[name]=data;
  }
  function run(){
    const result=spawnSync(process.execPath,['--test','--test-reporter=tap',...tests.map(x=>x+'.mjs')],
      {cwd:dir,encoding:'utf8',timeout:15000});
    assert.ok([0,1].includes(result.status));
    assert.match(result.stdout,/# skipped 0/);
    return result;
  }
  assert.equal(run().status,0);
  let total=0;
  const survived=[];
  for(const [name,changes] of Object.entries(cases)){
    for(const [from,to] of changes){
      assert.ok(sources[name].includes(from));
      write(name,sources[name].replace(from,to));
      const r=run();
      total++;
      if(!r.status||!r.stdout.includes('ERR_ASSERTION')) survived.push([name,from]);
      write(name,sources[name]);
    }
  }
  console.log({total,survived});
  assert.equal(survived.length,0);
}finally{rmSync(dir,{recursive:true,force:true});}

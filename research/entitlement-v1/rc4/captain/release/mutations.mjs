import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const changes=[
 ['concepts','a>=b','a>b','rank'],
 ['concepts','a<b','a<=b','rank'],
 ['concepts','p.unit','q.unit','rank'],
 ['concepts',"normalize('NFKC')","normalize('NFC')",'rank'],
 ['rank',"q.recipient===p.recipient?8:-8","q.recipient===p.recipient?-8:8",'ordering'],
 ['rank','seen<=q.dates.seen?6:-10','seen<=q.dates.seen?-10:6','ordering'],
 ['review','instant(recorded)>K','false','review'],
 ['review','if(!docs.has(to))','if(false)','review'],
 ['analysis','b.page===c.page','true','review'],
 ['workspace','a.roles.includes(role)','true','workspace'],
 ['workspace','guard(role)===auth','true','workspace'],
 ['workspace','expected===rows.length','true','workspace']
];
const dir=mkdtempSync('../.captain-test-');
try{
 for(const name of ['workspace.mjs','analysis.mjs','boundary.py','review.mjs','rank.mjs','concepts.mjs','explore.mjs','fixtures.mjs','tests','release'])
   cpSync(name,dir+'/'+name,{recursive:true});
 const test=name=>spawnSync(process.execPath,['--test','--test-reporter=tap','tests/'+name+'.test.mjs'],{cwd:dir,encoding:'utf8',timeout:30000});
 for(const name of new Set(changes.map(c=>c[3]))){
   const result=test(name);assert.equal(result.status,0,result.stdout.slice(-1000));
 }
 for(const [mod,from,to,suite] of changes){
   const path=dir+'/'+mod+'.mjs',source=readFileSync(path,'utf8');
   assert.equal(source.split(from).length,2,from);
   writeFileSync(path,source.replace(from,to));
   const result=test(suite);
   assert.ok(result.status===1&&result.stdout.includes('ERR_ASSERTION'),from+' survived or invalid run');
   writeFileSync(path,source);
 }
 console.log(changes.length,'captain mutations detected');
}finally{rmSync(dir,{recursive:true,force:true});}

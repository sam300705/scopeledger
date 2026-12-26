// Captain-authored synthetic probes. Deliberately small, correlated, and visible.
const rights=[
 ['cancel','call off'],['inspect','look over'],['return','send back'],
 ['repair','fix'],['deliver','drop off'],['renew','extend'],
 ['reserve','set aside'],['transfer','hand over']
];
const parties=['Lumen','Taro','Céleste','Mira','Coral','Atlas'];
const assets=['prints','proofs','manuals','images','files','samples'];
export function cases(){
 const rows=[];
 for(let a=0;a<parties.length;a++)for(let i=0;i<rights.length;i++){
   const party=parties[a],other=parties[(a+1)%6],asset=assets[(i+a)%6],wrong=assets[(i+a+1)%6];
   const [act,phrase]=rights[i],[second]=rights[(i+1)%8],[absent]=rights[(i+3)%8];
   const lines=[party+' may '+act+' '+asset+'.',other+' may '+act+' '+asset+'.',
     party+' may '+act+' '+wrong+'.',party+' may '+second+' '+asset+'.',
     other+' may '+absent+' '+asset+'.',party+' may '+absent+' '+wrong+'.'];
   const passages=lines.map((text,j)=>({id:'p'+((j*5+i+a)%7),revision:'v1',text,startByte:0,endByte:Buffer.byteLength(text)}));
   function add(family,query,indices){
     const gold=indices.map(j=>{const {text,...hit}=passages[j];return hit;});
     rows.push({family,query,passages:passages.slice(i%6).concat(passages.slice(0,i%6)),gold});
   }
   add('direct',`May ${party} ${act} ${asset}?`,[0]);
   add('phrase',`Can ${party} ${phrase} the ${asset}?`,[0]);
   add('joint',`May ${party} ${act} and ${second} the ${asset}?`,[0,3]);
   add('crossed',`May ${party} ${absent} ${asset}?`,[]);
 }
 return rows;
}

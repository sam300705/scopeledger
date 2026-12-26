// Additional controls motivated by inspection of the first experiment.
const lines=['Ana may deliver prints to Bo.','Bo may deliver prints to Ana.',
 'Ana cannot return prints.','Ana may return proofs.','Ana must not deliver prints to Bo.'];
export const passages=lines.map((text,i)=>({id:'a'+i,revision:'r',text,startByte:0,endByte:text.length}));
export const checks=[
 ['Can Nico return prints?',[]],['Can Ana return bikes?',[]],
 ['May Ana deliver prints to Bo?',['a0','a4']],['May Bo deliver prints to Ana?',['a1']],
 ['Can Ana return prints?',['a2']],['May Ana deliver prints to Zulu?',[]],
 ['Can Bo deliver bikes to Ana?',[]],['May Ana return proofs?',['a3']],
 ['Can Ana return prints and proofs?',['a2','a3']]
];

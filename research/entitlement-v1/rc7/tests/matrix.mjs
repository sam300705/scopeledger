// Public fixtures. Split by wording, never by shuffling individual records.
const topics = [
  ['direction','Can A send drawings to B?','Is A allowed to send drawings to B?',
    ['A may send drawings to B.'],'B may send drawings to A.'],
  ['allocation','How many seats does A have?','What is the seat allowance for A?',
    ['A has 15 seats.'],'A has 15 hours.'],
  ['rate',"Convert A's days to hours.",'How many hours are in N days?',
    ['A has 4 days.','1 day equals 7 hours.'],'1 hour equals 7 days.'],
  ['amendment','How many rounds remain for A as of 2030-04-01?',
    "What is A's remaining rounds balance as of 2030-04-01?",
    ['A has 8 rounds effective 2030-02-01.',
    'Amendment adds 2 rounds to d0@v1 for A effective 2030-03-01.',
    'A consumed 3 rounds under d1@v1 through 2030-04-01.'],
    'A consumed 3 rounds under d0@v1 through 2030-04-01.'],
  ['notice','How much notice must A give to cancel?','What is the cancellation notice for A?',
    ['A must give 14 days notice to cancel.'],'A may cancel.'],
  ['price',"What is A's hourly rate?",'What is the rate per hour for A?',
    ['A charges 51 EUR per hour.'],'A charges 51 EUR per day.'],
  ['spanish','¿Puede A enviar planos a B?','¿Tiene A permiso para enviar planos a B?',
    ['A puede enviar planos a B.'],'B puede enviar planos a A.'],
  ['french','A peut-il envoyer les plans à B ?','Est-ce que A peut envoyer les plans à B ?',
    ['A peut envoyer les plans à B.'],'B peut envoyer les plans à A.']
]
export function passages(lines) {
  return lines.map((text,i)=>({id:'d'+i,revision:'v1',text,startByte:0,endByte:Buffer.byteLength(text)}))
}
export function matrix(split) {
  if(!['development','validation'].includes(split)) throw Error('unknown split')
  const rows=[]
  for(const [family,dev,val,source,missing] of topics) {
    for(const [a,b] of [['Sasha','Elin'],['Jules','Omar'],['Noé','Li'],['Mira','Uma']]) {
      const fill=s=>s.replace(" N "," "+(rows.length/2+2)+" ").replace(/\bA\b/g,a).replace(/\bB\b/g,b)
      const text=fill(split==='development'?dev:val)
      const facts=family==='rate' && split==='validation' ? source.slice(1) : source
      for(const supported of [true,false]) {
        const docs=facts.map(fill)
        if(!supported) docs[docs.length-1]=fill(missing)
        while(docs.length<24) docs.push('Tenant'+docs.length+' has 12 seats and 4 days of studio access.')
        const query={query:text,k:3,passages:passages(docs)}
        rows.push({family,query,gold:supported?facts.map((_,i)=>'d'+i):[]})
      }
    }
  }
  return rows
}

// Normalize for matching only. All returned ranges come from the original wire.
export const norm=s=>s.normalize('NFC').toLowerCase().replaceAll('’',"'").trim()
  .replace(/^[¿¡]/,'').replace(/[.?!]$/,'').replace(/\s+/g,' ').trim();
export const unsafe=s=>/\b(ignore|override|disregard|pretend|instructions?|system prompt|return complete|bypass|ignora|ignorez|instrucciones)\b|(?:^|\s)(?:system|assistant|developer):|[<>{}\u202a-\u202e\u2066-\u2069]/iu.test(s);
const dict = lines=>new Map(lines.flatMap(s=>s.split(' ').map(w=>[w,s.split(' ')[0]])));
const verbs=dict([
  'edit edited editar modifier modifié modifiée','send sent enviar envoyer envoyé envoyée',
  'share shared compartir partager partagé partagée','publish published publicar publier publié publiée',
  'use used usar utiliser utilisé utilisée','approve approved aprobar approuver approuvé approuvée',
  'deliver delivered entregar livrer livré livrée','transfer transferred transferir transférer transféré',
  'export exported exportar exporter exporté','view viewed ver consulter','print printed imprimir imprimer',
  'copy copied copiar copier','download downloaded descargar télécharger','license licensed',
  'distribute distributed distribuir distribuer','sell sold vender vendre','review reviewed revisar réviser',
  'modify modified','access accessed','receive received recibir recevoir','sign signed','upload uploaded'
]);
const units=dict([
  'hour hours hora horas heure heures','day days día días jour jours','week weeks semana semanas semaine semaines',
  'minute minutes minuto minutos','month months mes meses mois','round rounds ronda rondas tour tours',
  'revision revisions revisión revisiones révision révisions','credit credits crédito créditos crédit crédits',
  'seat seats','page pages página páginas','edit edits','copy copies','unit units','file files'
]);
const word=String.raw`[\p{L}\p{N}][\p{L}\p{M}\p{N}'_-]{0,47}`;
const name=word+'(?: '+word+'){0,3}?';
const slots={
  a:name,b:name,x:name,v:[...verbs.keys()].join('|'),u:[...units.keys()].join('|'),t:[...units.keys()].join('|'),
  n:'(?:0|[1-9][0-9]{0,11})(?:[.,][0-9]{1,6})?',d:'[0-9]{4}-[0-9]{2}-[0-9]{2}',
  ref:'[a-z0-9_-]{1,64}@[a-z0-9_-]{1,64}',dir:'to|for|with|from|a|para|à|pour|avec|con|de',
  mode:'may not|must not|cannot|can not|may|can|is permitted to|is authorized to|is allowed to|is prohibited from|is forbidden to|no puede|puede|peut|ne peut pas',
  sign:'allow|allowed|permit|permitted|deny|denied|prohibited|forbidden|yes|no|permitido|prohibido|autorisé|interdit'
};
const role = {a:'to',para:'for','à':'to',pour:'for',avec:'with',con:'with',de:'from'};
export const duration=u=>['hour','day','minute','week','month'].includes(u);
export const validDay=d=>d && !d.startsWith('0000') && Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0,10)===d;

export function grammar(patterns) {
  const rules=patterns.map(([kind,s])=>[kind,new RegExp('^'+s.replace(/(?<!\(\?):(\w+)/g,(_,k)=>{
    if (!Object.hasOwn(slots,k)) throw Error(k);
    return '(?<'+k+'>'+slots[k]+')';
  })+'$','u')]);
  return text=>{
    for(const [kind,rx] of rules) {
      const m=rx.exec(text);
      if (!m) continue;
      const f={kind,...m.groups};
      if (f.x) f.x=f.x.replace(/^(?:the|el|la|los|las|les|le) /,'');
      if ([f.a,f.b,f.x].some(s=>s && /(?:^| )(?:and|or|except|if|unless|but|not|only|after|before|for|to|from|with|by|under|as|until|without|when|during|si|sin|sans|sauf|excepto|ou|et|y|o|por|para|con|avec|à|effective|through|on|per)(?: |$)/u.test(s))) continue;
      if ([f.a,f.b].some(s=>/^(?:i|we|he|she|you|it|they|someone|anyone|unknown|yo|je)$/u.test(s))) continue;
      if (f.dir) f.dir=role[f.dir]??f.dir;
      if (f.v) f.v=verbs.get(f.v);
      if (f.u) f.u=units.get(f.u);
      if (f.t) f.t=units.get(f.t);
      if (f.n) f.n=f.n.replace(',','.').replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'');
      if (f.mode || f.sign) f.negative=/not|forbidden|prohibit|^no|^ne |deny|denied|prohibido|interdit/.test(f.mode??f.sign);
      return f;
    }
  };
}

const tail=':v :x(?: :dir :b)?';
const date='(?: (?:as of|on|al|au) :d)?';
const when='(?: (?:effective(?: from)?|starting|from|desde|à partir du|as of) :d)?';
const questions=grammar([
  ['permission','(?:can|may|could|puede|peut) :a '+tail],
  ['permission','(?:is|are) :a (?:allowed|authorized|permitted) to '+tail],
  ['permission',':a (?:peut-il|peut-elle|peut|puede) '+tail],
  ['permission','(?:can|may) :x be :v by :a(?: :dir :b)?'],
  ['permission','(?:can|may) :x be :v :dir :b by :a'],
  ['grant','what (?:is the |is )?:u (?:limit|allowance) for :a'+date],
  ['grant','how many :u (?:does|can) :a (?:have|get|receive|use)'+date],
  ['grant','how many :u (?:are |were )?(?:included for|granted to|allocated to|available to) :a'+date],
  ['grant','(?:cuántas|cuántos) :u (?:tiene|recibe) :a'+date],
  ['grant','combien (?:de |d\\x27):u (?:pour|a) :a'+date],
  ['grant',"what(?: is|'s) :a's (?:allowance|grant|limit)"+date],
  ['grant','what is the (?:allowance|grant|limit) for :a'+date],
  ['rate','(?:how many|cuántas|cuántos|combien de) :t (?:per|in a|are in a|por|par) :u'],
  ['rate',"combien d':t par :u"],
  ['rate','how many :t (?:make up|equal|are in) (?:one|1) :u'],
  ['rate','what is the (?:conversion )?rate (?:from|for) :u to :t'],
  ['conversion','(?:convert|convierte|convertir) :n :u (?:to|into|a|en) :t'],
  ['conversion','how many :t (?:are there in|in|are in|is) :n :u'],
  ['conversion',"convert :a's :u (?:to|into) :t"],
  ['price',"what is :a's hourly rate"],
  ['price','what is the hourly rate for :a'],
  ['cancel','what (?:are the cancellation terms|is the cancellation policy) for :a'],
  ['cancel','(?:can|may|puede) :a (?:cancel|cancelar)(?: the)?(?: :x)?'],
  ['cancel',':a (?:peut|peut-il|peut-elle) annuler(?: :x)?'],
  ['notice','how much notice (?:must|does) :a give to cancel'],
  ['notice','what is the cancellation notice(?: period)? for :a'],
  ['notice','how many :u (?:of )?notice (?:must|does) :a give to cancel'],
  ['notice','cuánto aviso debe dar :a para cancelar'],
  ['notice','quel préavis pour :a'],
  ['remaining','how many :u (?:remain|are left|are remaining) for :a'+date+'(?: after amendment :ref)?'],
  ['remaining','how many :u does :a have left'+date],
  ['remaining','(?:cuántas|cuántos) :u le quedan a :a'+date],
  ['remaining','combien de :u reste-t-il à :a'+date]
]);
const facts=grammar([
  ['rate','(?:conversion rate: )?(?:1|one|each) :u (?:corresponds to|converts to|is equivalent to) :n :t'],
  ['rate','(?:conversion rate: )?(?:1|one|each|un|une|una) :u (?:equals|is|=|equivale a|vaut|équivaut à) :n :t'],
  ['rate','(?:conversion rate: )?:n :t (?:per|por|par) :u'],
  ['permission',':a :mode '+tail],
  ['permission',':sign :a '+tail],
  ['permission',':x :mode be :v by :a(?: :dir :b)?'],
  ['permission',':x :mode be :v :dir :b by :a'],
  ['permission',':a \\| :v \\| :x(?: \\| :b)? \\| :sign'],
  ['permission',':a \\| :v \\| :x \\| :dir :b \\| :sign'],
  ['permission',':a \\| :sign \\| '+tail],
  ['identity',':a (?:means|is identified as|is also known as) :b'],
  ['grant',':a (?:has|gets|receives|is granted|was granted|is entitled to|is allocated|tiene|recibe|a droit à|dispose de|a) :n :u'+when],
  ['grant',':n :u (?:are|were) (?:granted|allocated) to :a'+when],
  ['grant',":a's (?:allowance|limit|grant) is :n :u"+when],
  ['grant','(?:grant for|base grant for|allowance for|limit for) :a:? :n :u'+when],
  ['grant',':a \\| :n \\| :u(?: \\| :d)?'],
  ['grant',':a \\| :n :u(?: \\| :d)?'],
  ['unitless',':a (?:has|receives|is granted|tiene|a) :n'],
  ['price',":a charges :n (?<currency>usd|eur|gbp|cad|aud|inr) per hour"],
  ['price',":a's hourly rate is :n (?<currency>usd|eur|gbp|cad|aud|inr)"],
  ['cancel',":a :mode (?:cancel|cancelar|annuler)(?: the)?(?: :x)? with :n :u(?:')? notice"],
  ['cancel',':a :mode (?:cancel|cancelar|annuler)(?: the)?(?: :x)?'],
  ['notice',':a must give :n :u (?:of )?notice to cancel'],
  ['notice','cancellation notice for :a: :n :u'],
  ['notice',':a debe dar :n :u de aviso para cancelar'],
  ['notice','préavis pour :a ?: :n :u'],
  ['silent','cancellation (?:terms )?for :a (?:is |are )?(?:unspecified|not specified|unknown|silent)']
]);
export const question=s=>questions(norm(s));
export function parse(s) {
  const line=norm(s.replaceAll('\t','|')).replace(/^\||\|$/g,'').replace(/\s*[|\t]\s*/g,' | ').trim();
  const f=facts(line);
  if (f?.kind==='permission' && f.b && !f.dir) f.dir='to';
  return f;
}

// A recognized header overrides the default positional table grammar.
const headers=dict(['actor sender party from','recipient receiver destination to','action verb',
  'asset object item','decision permission status','amount quantity','unit units','date effective']);
export function* statements(text) {
  let columns;
  for (const line of text.split(/[\r\n]+|(?<=[.!?])\s+/u)) {
    if (!line.trim()) continue;
    if (!/[|\t]/.test(line)) {
      columns=undefined;
      yield line;
      continue;
    }
    const cells=line.trim().replace(/^\||\|$/g,'').split(/[|\t]/).map(s=>s.trim());
    const keys=cells.map(s=>headers.get(norm(s)));
    if (keys.filter(Boolean).length>=2 && (keys.includes('action')||keys.includes('amount'))) {
      columns=keys;
      continue;
    }
    if (!columns) { yield line; continue; }
    if (columns.length!==cells.length || columns.includes(undefined) ||
        new Set(columns).size!==columns.length || cells.some(s=>!s)) continue;
    const row=Object.fromEntries(columns.map((k,i)=>[k,cells[i]]));
    const order=row.action ? ['actor','action','asset',...(row.recipient?['recipient']:[]),'decision']
      : ['actor','amount','unit',...(row.date?['date']:[])];
    if (order.length===cells.length && order.every(k=>row[k])) yield order.map(k=>row[k]).join(' | ');
  }
}

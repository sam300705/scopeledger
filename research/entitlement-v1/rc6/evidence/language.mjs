// Full-clause matches only. Keep party and asset spelling separate from grammar.
const word = String.raw`[\p{L}\p{N}][\p{L}\p{M}\p{N}_-]{0,47}`;
const name = word+'(?: '+word+'){0,2}';
const unit = 'hours?|days?|minutes?|rounds?|revisions?|credits?|seats?|copies|copy|weeks?|months?|pages?|edits?|units?';
const number = '(?:0|[1-9][0-9]{0,11})(?:[.][0-9]{1,6})?';
const verb = 'use|edit|view|share|approve|publish|copy|export|send|deliver|transfer|license|download|print|modify|access|receive|review|sell|distribute|reproduce|display|sign|upload|request|change|delete';
const slots = {actor:name+"?", party:name, asset:name+"?", action:verb, unit, from:unit, to:unit,
  amount:number, price:number, currency:'USD|GBP|EUR|CAD|AUD|JPY|INR',
  mode:'may not|must not|cannot|can|may|is allowed to|is forbidden to',
  sign:'allow|deny', direction:'to|from|for|with|by',
  date:'[0-9]{4}-[0-9]{2}-[0-9]{2}', ref:'[A-Za-z0-9_-]{1,64}@[A-Za-z0-9_-]{1,64}'};

export function grammar(definitions) {
  const patterns = definitions.map(([kind,source]) => {
    const pattern = source.replace(/\{(\w+)\}/g, (_,key) => {
      if (!Object.hasOwn(slots,key)) throw new Error('unknown slot');
      return '(?<'+key+'>'+slots[key]+')';
    });
    return [kind,new RegExp('^(?:'+pattern+')$','iu')];
  });
  return text => {
    for (const [kind,rx] of patterns) {
      const match = rx.exec(text);
      if (!match) continue;
      const fact = {kind};
      for (const [key,value] of Object.entries(match.groups ?? {})) {
        if (value === undefined) continue;
        const lower = value.toLowerCase();
        if (['actor','party','asset'].includes(key) &&
            /\b(?:and|or|if|unless|except|only|not|never|without|before|after|but|for|by|to|with|from|until|during|then|also|while|when|as|on|in|under|per|provided|excluding)\b/iu.test(value))
          return null;
        if (['actor','party'].includes(key) &&
            /^(?:i|we|you|he|she|they|it|us|me|them|someone|anyone|everyone|nobody|unknown)$/iu.test(value))
          return null;
        if (['unit','from','to'].includes(key)) fact[key] = lower==='copies'?'copy':lower.replace(/s$/,'');
        else if (['action','direction','mode','sign'].includes(key)) fact[key] = lower;
        else fact[key] = value;
      }
      if (fact.currency && fact.currency !== fact.currency.toUpperCase()) return null;
      if (fact.from && fact.from === fact.to) return null;
      return fact;
    }
    return null;
  };
}

const target = '{actor} {action} {asset}(?: {direction} {party})?';
const questions = grammar([
  ['permission','(?:can|may) '+target],
  ['permission','is {actor} allowed to {action} {asset}(?: {direction} {party})?'],
  ['grant','how many {unit} does {actor} have'],
  ['grant','how many {unit} (?:are granted to|are included for) {actor}'],
  ['grant',"what is {actor}['’]s (?:allowance|grant|limit)"],
  ['grant','what is the (?:allowance|grant|limit) for {actor}'],
  ['rate','what is the (?:conversion )?rate from {from} to {to}'],
  ['rate','how many {to} per {from}'],
  ['convert','convert {amount} {from} (?:into|to) {to}'],
  ['convert','how many {to} (?:in|are in|are there in) {amount} {from}'],
  ['convert',"convert {actor}['’]s {from} (?:into|to) {to}"],
  ['price',"what is {actor}['’]s hourly rate"],
  ['price','what is the hourly rate for {actor}'],
  ['price','what is the rate per {unit} for {actor}'],
  ['cancel','(?:can|may) {actor} cancel(?: the)?(?: {asset})?'],
  ['notice','how much notice (?:must|does) {actor} give to cancel'],
  ["notice","how many (?<unit>days) of notice (?:must|does) {actor} give to cancel"],
  ['notice','what is the cancellation notice (?:period )?for {actor}'],
  ['cancel','what are the cancellation terms for {actor}']
]);

const statements = grammar([
  ['permission','{actor} {mode} {action} {asset}(?: {direction} {party})?'],
  ['permission','{sign} '+target],
  ['grant','{actor} (?:has|gets|is granted|is allocated|receives) {amount} {unit}'],
  ['grant','(?:grant|allowance|limit)(?: for)? {actor}:? {amount} {unit}'],
  ['rate','(?:conversion rate: )?1 {from} (?:=|equals|is) {amount} {to}'],
  ['rate','(?:conversion rate: )?{amount} {to} per {from}'],
  ['price','{actor} charges {price} {currency} per {unit}'],
  ['price',"{actor}['’]s hourly rate is {price} {currency}"],
  ['cancel',"{actor} {mode} cancel(?: the)?(?: {asset})? with {amount} {unit}['’]? notice"],
  ['cancel','{actor} {mode} cancel(?: the)?(?: {asset})?'],
  ['notice','{actor} must give {amount} {unit} (?:of )?notice to cancel'],
  ['notice','cancellation notice for {actor}: {amount} {unit}'],
  ['silent','cancellation (?:terms )?for {actor} (?:is |are )?(?:unspecified|not specified|unknown|silent)'],
  ['identity','{actor} (?:means|is also known as|is identified as) {party}']
]);

export const clean = s => s.trim().replace(/[ \t]+/g,' ');
export const question = s => questions(clean(s).replace(/\?$/,''));
export const statement = s => statements(clean(s).replace(/\.$/,''));

// Normalize explicit fields for comparison only. Never synthesize a citation.
const simple=s=>s.normalize('NFC').toLowerCase().trim().replace(/^[“"«]|[”"»]$/gu,'')
const subject=s=>simple(s).replace(/^(?:the |el |la |le )/,'')
const number=s=>s.match(/\b\d{4}\b/g)??[]
export function yearTerms(text) {
  const dates=number(text)
  if(dates.length!==1 || /\b(?:unless|except|if|pending|draft|provisional|subject to|no longer)\b/u.test(text)) return null
  const year=dates[0]
  let s=text.replace(/^(?:in |for |en |during )?\d{4}\s*[,•|:–-]\s*/u,'')
    .replace(/ (?:for|in|during|en) \d{4}$/u,'')
  let m=s.match(/^(.+?)\s*[:|]\s*(.+?) (?:grants|gives|allocates) (.+?) (?:exactly |up to )?(\d+) (\S+)$/u)
  if(m) return {year,service:subject(m[1]),issuer:m[2],recipient:m[3],amount:m[4],unit:m[5]}
  m=s.match(/^(.+?) (?:receives|gets|is granted|is allocated) (\d+) (\S+) (?:of|for) (.+?) from (.+)$/u)
  if(m) return {year,recipient:m[1],amount:m[2],unit:m[3],service:subject(m[4]),issuer:m[5]}
  m=s.match(/^(.+?) (?:grants|allocates|gives|provides) (\d+) (\S+) (?:of|for) (.+?) to (.+)$/u)
  if(m) return {year,issuer:m[1],amount:m[2],unit:m[3],service:subject(m[4]),recipient:m[5]}
  m=s.match(/^(.+?) (?:concede a|otorga a|accorde à|attribue à) (.+?) (?:una cuota de |un quota de )?(\d+) (\S+) (?:para|pour|de) (.+)$/u)
  if(m) return {year,issuer:m[1],recipient:m[2],amount:m[3],unit:m[4],service:subject(m[5])}
  return null
}
export function annualQuery(text) {
  const dates=number(text)
  if(dates.length!==1) return null
  const year=dates[0]
  const s=text.replace(/^(?:in |for |en |during )?\d{4}\s*[,•|:–-]\s*/u,'')
    .replace(/ (?:for|in|during|en) \d{4}$/u,'')
  let m=s.match(/^how many (\S+) (?:of|for) (.+?) (?:were|are) (?:granted|given|allocated) to (.+?) by (.+)$/u)
  if(m) return {year,unit:m[1],service:subject(m[2]),recipient:m[3],issuer:m[4]}
  m=s.match(/^how many (\S+) (?:of|for) (.+?) (?:does|did) (.+?) (?:grant|give|allocate|provide) to (.+)$/u)
  if(m) return {year,unit:m[1],service:subject(m[2]),issuer:m[3],recipient:m[4]}
  m=s.match(/^cuánt[ao]s (\S+) (?:de|para) (.+?) (?:concede|otorga) (.+?) a (.+)$/u)
  if(m) return {year,unit:m[1],service:subject(m[2]),issuer:m[3],recipient:m[4]}
  m=s.match(/^combien de (\S+) (?:de|pour) (.+?) (.+?) accorde-t-il à (.+)$/u)
  if(m) return {year,unit:m[1],service:subject(m[2]),issuer:m[3],recipient:m[4]}
  return null
}

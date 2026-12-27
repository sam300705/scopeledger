import {hold,unclear} from './wire.mjs';
export function requirements(text,pool) {
  const q = /^Can (\w+) edit (\w+)\?$/.exec(text);
  if (!q) return hold('UNSUPPORTED_QUERY');
  const match = mode=>pool.filter(p=>p.text===q[1]+' '+mode+' edit '+q[2]+'.');
  const yes = match('may'), no = match('may not');
  if (yes.length && no.length) return unclear('OPPOSED_TERMS');
  return yes.length || no.length ? [new Set([...yes,...no])] : hold('MISSING_SUPPORT');
}

// Synthetic development only. The double supplies identities, never labels.
import {p,q} from './fixtures.mjs';
const actors=['Inés','Blue Finch','Søren','李','Jose\u0301','Noémie','Mali','Omar'];
const objects=['icons','drafts','maps','plans','logos','mockups','stills','files'];

export function* pairs() {
  for(let i=0;i<actors.length;i++) {
    const a=actors[i], b=actors[(i+3)%actors.length], x=objects[i], n=i+2;
    const pair=(family,lang,text,yes,no)=>{
      function input(rows) {
        const docs=rows.map((s,j)=>p(s,'R'+j,'v1',7+j));
        const noise=[p('Lunch is at noon.','Cafe'),p(b+' has 18 seats.','Extra'),
          p('Record archived in 2022.','Meta'),p('Program notes','Notes')];
        return {query:q(text,[...noise,...docs]),docs,noise};
      }
      return {family,lang,i,positive:input(yes),negative:input(no)};
    };
    const ask='Could '+a+' send '+x+' to '+b+'?';
    const send=a+' may send '+x+' to '+b+'.';
    yield pair('active','en',ask,[send],[b+' may send '+x+' to '+a+'.']);
    yield pair('passive','en','Can '+x+' be sent by '+a+' to '+b+'?',
      [x+' may be sent to '+b+' by '+a+'.'],[x+' may be sent to '+a+' by '+b+'.']);
    yield pair('table','en',ask,[a+' | send | '+x+' | '+b+' | permitted'],
      [a+' | send | '+x+' | Other | permitted']);
    yield pair('adverse','en',ask,[send],[send,a+' cannot send '+x+' to '+b+'.']);
    yield pair('identity','en',ask,[send],[send,a+' means Team One.',a+' means Team Two.']);
    yield pair('actorES','es','¿Puede '+a+' enviar '+x+' a '+b+'?',
      [a+' puede enviar '+x+' a '+b+'.'],[b+' puede enviar '+x+' a '+a+'.']);
    yield pair('actorFR','fr',a+' peut-il partager '+x+' avec '+b+' ?',
      [a+' peut partager '+x+' avec '+b+'.'],[a+' peut partager '+x+' avec Sol.']);
    yield pair('quantityES','es','¿Cuántas horas tiene '+a+'?',
      [a+' tiene '+n+' horas.'],[a+' tiene '+n+'.']);
    yield pair('quantityFR','fr','Combien d’heures pour '+a+' ?',
      [a+' dispose de '+n+' heures.'],[a+' dispose de '+n+' jours.']);
    yield pair('rate','en','How many hours are in a day?',
      [n+' hours per day.'],[n+' days per hour.']);
    yield pair('rateES','es','Convierte '+n+' días a horas.',
      ['Un día equivale a '+n+' horas.'],['Una hora equivale a '+n+' días.']);
    yield pair('conversion','en',"Convert "+a+"'s days into hours?",
      [a+' has '+n+' days.','One day equals 6 hours.'],[a+' has '+n+' days.','One week equals 6 hours.']);
    yield pair('cancel','en','May '+a+' cancel?',[a+' cannot cancel.'],
      ['Cancellation terms for '+a+' are unspecified.']);
    yield pair('noticeES','es','¿Cuánto aviso debe dar '+a+' para cancelar?',
      [a+' debe dar '+n+' días de aviso para cancelar.'],[a+' puede cancelar.']);
    yield pair('noticeFR','fr','Quel préavis pour '+a+' ?',
      ['Préavis pour '+a+': '+n+' jours.'],[a+' peut annuler.']);
    const base=a+' receives '+n+' rounds effective 2026-06-01.';
    const add='Amendment adds 1 round to R0@v1 for '+a+' effective 2026-06-03.';
    const usage=a+' used 1 round under R1@v1 through 2026-06-09.';
    const balance='How many rounds remain for '+a+' as of 2026-06-09 after amendment R1@v1?';
    yield pair('effective','en','How many rounds are granted to '+a+' as of 2026-06-01?',
      [base],[base.replace('06-01','06-02')]);
    yield pair('lineage','en',balance,[base,add,usage],[base,add.replace('v1','v2'),usage]);
    yield pair('usage','en',balance,[base,add,usage],[base,add]);
    yield pair('replacement','en',balance,[base,add.replace('adds 1 round to R0@v1','replaces R0@v1 with 4 rounds'),usage],
      [base,add,usage.replace('R1','R0')]);
    yield pair('balanceFR','fr','Combien de tours reste-t-il à '+a+' ?',
      [a+' a '+n+' tours.',a+' a utilisé 1 tour.'],[a+' a '+n+' tours.',b+' a utilisé 1 tour.']);
  }
}

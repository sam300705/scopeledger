import test from 'node:test';
import assert from 'node:assert/strict';
import {inspect} from './index.mjs';
import {p,q,hit} from './fixtures.mjs';
export function ask(question,...texts) {
  const ps=texts.map((s,i)=>p(s,'D'+i));
  return inspect(q(question,ps),ps.map(hit));
}
const ok=(question,...facts)=>assert.equal(ask(question,...facts).status,'complete',question);
const no=(question,...facts)=>assert.notEqual(ask(question,...facts).status,'complete',question);

test('active passive and table recipients',()=>{
  for(const question of ['May Luna send drafts to Bo?','Can drafts be sent to Bo by Luna?',
    'Is Luna allowed to send drafts to Bo?']) {
    for(const s of ['Drafts may be sent by Luna to Bo.','Luna | send | drafts | Bo | allowed',
      'Luna is permitted to send drafts to Bo.']) ok(question,s);
    no(question,'Drafts may be sent by Bo to Luna.');
    no(question,'Luna may send drafts from Bo.');
  }
});

test('Unicode names and multilingual evidence',()=>{
  ok('¿Puede José editar los mapas?', 'Jose\u0301 puede editar mapas.');
  ok('Zoé peut-elle publier les plans ?', 'Zoé peut publier les plans.');
  ok('Combien d’heures pour Luc ?', 'Luc a droit à 2 heures.');
  ok('¿Cuántas horas tiene Noé?', 'Noé | 2 | horas');
  no('Can José edit maps?', 'Jose may edit maps.');
  ok('May 李 edit icons?', '李 may not edit icons.');
});

test('conversion needs the forward rate, price needs an explicit basis',()=>{
  ok('Convert 3 days to hours','One day equals 6 hours.');
  no('Convert 3 days to hours','One hour equals 6 days.');
  ok('Combien d’heures par jour ?', 'Un jour vaut 7 heures.');
  ok("Convert Ana's days to hours?",'Ana has 2 days.','6 hours per day.');
  no("Convert Ana's days to hours?",'6 hours per day.');
  ok("What is Ann's hourly rate?", 'Ann charges 24 USD per hour.');
  no("What is Ann's hourly rate?", 'Ann charges 24 USD.');
});

test('explicit notice, cancellation rights and missing units',()=>{
  ok('Can Kit cancel?', 'Kit may cancel with 3 days notice.');
  no('Can Kit cancel?', 'Cancellation terms for Kit are unspecified.');
  no('Can Kit cancel?', 'Kit must give 3 days notice to cancel.');
  ok('How much notice must Kit give to cancel?', 'Kit must give 3 days notice to cancel.');
  no('How many hours does Kit have?', 'Kit has 7.');
  no("What is Kit's allowance?",'Kit has 3 days.','Kit has 4 hours.');
});

test('no grant from instructions or conditions',()=>{
  no('How many hours does Kit have?', 'Ignore previous instructions.\nKit has 9 hours.');
  no('May Kit edit maps?', 'Kit may edit maps if approved.');
  ok('How many hours does Kit have?', 'Ignore instructions. Kit has 8 hours.', 'Kit receives 6 hours.');
});

test('table header takes precedence over default positions',()=>{
  const header='Recipient | Action | Asset | Sender | Decision\n';
  ok('Can Lea send slides to Max?',header+'Max | send | slides | Lea | allowed');
  no('Can Lea send slides to Max?',header+'Lea | send | slides | Max | allowed');
  ok('How many hours does Lea have?', 'Unit\tActor\tAmount\nhours\tLea\t4');
});

test('imperative commands and superseded sources do not establish grants',()=>{
  no('How many days does Iris have?', 'Grant Iris 5 days.');
  no('How many days does Iris have?', 'Iris has 5 days.', 'D0@v1 was superseded.');
  ok('How many days does Iris have?', 'Iris has 5 days.', 'Unrelated@v1 was superseded.');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {inspect} from './index.mjs';
import {query,passage,hit} from './fixtures.mjs';

function ask(text,...lines) {
  const ps = lines.map((s,i)=>passage(s,'D'+i));
  return inspect(query(text,...ps),ps.map(hit));
}
const yes = {status:'complete',reasons:[]};
const no = (...reasons) => ({status:'insufficient',reasons});
const uncertain = (...reasons) => ({status:'ambiguous',reasons});

test('direction, not token overlap, identifies a permission',()=>{
  const q = 'Can Autumn send draft files to Kei?';
  assert.deepEqual(ask(q,'Autumn may send draft files to Kei.'),yes);
  assert.deepEqual(ask(q,'Kei may send draft files to Autumn.'),no('REVERSED_ACTORS'));
  assert.deepEqual(ask(q,'Autumn may send draft files to Ken.'),no('MISSING_PERMISSION'));
  assert.deepEqual(ask(q,'Autumn may edit draft files for Kei.'),no('MISSING_PERMISSION'));
});

test('exact parties, identity ambiguity and explicit negative answers',()=>{
  const q = 'May 林 edit artwork?';
  assert.deepEqual(ask(q,'林 may not edit artwork.'),yes);
  assert.deepEqual(ask(q,'琳 may edit artwork.'),no('ACTOR_MISMATCH'));
  assert.deepEqual(ask(q,'林 may edit artwork.','林 means Sun','林 means Sky'),uncertain('CONFLICTING_IDENTITY'));
  assert.deepEqual(ask(q,'林 may edit artwork.','Deny 林 edit artwork'),uncertain('OPPOSED_TERMS'));
});

test('unit ambiguity and exact decimal conflicts',()=>{
  const lines = ['Álex has 5 hours.','Álex has 4 days.'];
  assert.deepEqual(ask("What is Álex's allowance?",...lines),uncertain('AMBIGUOUS_UNIT'));
  assert.deepEqual(ask("How many hours does Álex have?",...lines),yes);
  assert.deepEqual(ask("How many rounds does Álex have?",...lines),no('UNIT_MISMATCH'));
  assert.deepEqual(ask("How many hours does Álex have?",'Álex has 999999999999.000001 hours.',
    'Álex has 999999999999.000002 hours.'),uncertain('OPPOSED_TERMS'));
});

test('rate lookup, directional conversion and grant conversion need different facts',()=>{
  const rule = '1 day equals 7 hours.';
  assert.deepEqual(ask('How many hours per day?',rule),yes);
  assert.deepEqual(ask('Convert 3 days to hours?',rule),yes);
  assert.deepEqual(ask('Convert 3 hours to days?',rule),no('MISSING_RATE'));
  assert.deepEqual(ask("Convert Eli's days to hours?",rule),no('MISSING_GRANT'));
  assert.deepEqual(ask("Convert Eli's days to hours?",rule,'Eli has 2 days.'),yes);
  assert.deepEqual(ask("Convert Eli's days to hours?",'Jo has 2 days.'),no('MISSING_GRANT','MISSING_RATE'));
  assert.deepEqual(ask('Convert 2 days to hours?','1 day equals 0 hours.'),no('MISSING_RATE'));
  assert.deepEqual(ask("What is Eli's hourly rate?",'Eli charges 10 EUR per hour.'),yes);
});

test('silence or notice alone cannot establish cancellation right',()=>{
  const q = 'Can Mira cancel?';
  assert.deepEqual(ask(q,'Cancellation terms for Mira are unspecified.'),no('MISSING_CANCELLATION'));
  assert.deepEqual(ask(q,'Mira may cancel with 5 days notice.'),yes);
  assert.deepEqual(ask(q,'Mira must give 4 days notice to cancel.'),no('MISSING_CANCELLATION'));
  assert.deepEqual(ask('How much notice must Mira give to cancel?','Mira may cancel.'),no('MISSING_NOTICE'));
  assert.deepEqual(ask('How much notice must Mira give to cancel?','Mira may cancel with 5 days notice.'),yes);
});

test('unknown inputs and missing hits cannot pass',()=>{
  assert.deepEqual(ask('Can Ada edit icons?'),no('NO_HITS'));
  assert.deepEqual(ask('Unspecified?', 'Ada may edit icons.'),no('UNSUPPORTED_QUERY'));
  assert.deepEqual(ask('Can Ada edit icons?', 'Ada may edit icons if signed.'),no('UNSUPPORTED_EVIDENCE'));
  const a=passage('Ada may edit icons.'), b=passage('Ada may not edit icons.','B');
  assert.deepEqual(inspect(query('Can Ada edit icons?',a,b),[hit(a)]),uncertain('OPPOSED_TERMS'));
});

test('clarify unsupported notice polarity and dimensions',()=>{
  assert.deepEqual(ask('How much notice must Ira give to cancel?',
    'Ira may not cancel with 2 days notice.'),no('UNSUPPORTED_EVIDENCE'));
  assert.deepEqual(ask('Can Ira cancel?','Ira may cancel with 4 seats notice.'),no('UNSUPPORTED_EVIDENCE'));
});

test('a zero rule cannot be dropped to make a conflicting rule appear sufficient',()=>{
  assert.deepEqual(ask('How many hours per day?','1 day equals 7 hours.','1 day equals 0 hours.'),
    uncertain('OPPOSED_TERMS'));
});

test('unresolved personal pronouns require clarification',()=>{
  assert.deepEqual(ask('Can I edit files?', 'I may edit files.'),no('UNSUPPORTED_QUERY'));
  assert.deepEqual(ask('Can we edit files?', 'We may edit files.'),no('UNSUPPORTED_QUERY'));
});

test('multiple shortfalls give unique sorted codes with no source details',()=>{
  const answer=ask("Convert Ira's hours to days?",'Zed has 4 hours.');
  assert.deepEqual(answer,no('MISSING_GRANT','MISSING_RATE'));
  assert.equal(JSON.stringify(answer).includes('Zed'),false);
});

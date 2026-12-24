// Disposable public experiment. No application store is opened.
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {initialize,evaluate} from '../../../../experiments/entitlements.mjs';

test('busy writer, rollback, lost receipt and stale revision across reopen',()=>{
  const dir=mkdtempSync('./rehearsal-');
  const file=join(dir,'book.sqlite');
  let a,b;
  try {
    a=new DatabaseSync(file);
    initialize(a);
    a.exec(`INSERT INTO access VALUES('t','p','a','owner');
      INSERT INTO book VALUES('t','p','b',0,1);
      INSERT INTO entry VALUES('t','p','b','grant',8,1,1,'source')`);
    b=new DatabaseSync(file);
    const run=(patch={})=>evaluate(b,'a',{tenant:'t',project:'p',term:'b',
      q:2,revision:0,token:'original',...patch},6,true);
    const snapshot=()=>['book','entry','audit'].map(table=>
      b.prepare('SELECT * FROM '+table+' ORDER BY rowid').all());
    const before=snapshot();
    a.exec('BEGIN IMMEDIATE');
    assert.throws(()=>run(),/locked/);
    a.exec('ROLLBACK');
    assert.deepEqual(snapshot(),before);
    b.exec("CREATE TEMP TRIGGER stop BEFORE INSERT ON audit BEGIN SELECT RAISE(ABORT,'failure'); END");
    assert.throws(()=>run(),/failure/);
    b.close();
    b=new DatabaseSync(file);
    assert.deepEqual(snapshot(),before);
    const receipt=run();
    assert.equal(receipt.included,2);
    b.close();
    b=new DatabaseSync(file);
    const committed=snapshot();
    assert.deepEqual(run(),receipt);
    assert.throws(()=>run({q:4}),/key conflict/);
    assert.throws(()=>run({token:'late'}),/review revision/);
    assert.deepEqual(snapshot(),committed);
    const [books,entries,audit]=committed;
    assert.deepEqual([books[0].revision,entries.length,entries[1].kind,entries[1].units,audit.length],
      [1,2,'reserve',2,1]);
    assert.equal(b.prepare('SELECT count(*) n FROM conflict').get().n,2);
    assert.equal(b.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  } finally {
    if(a?.isOpen) a.close();
    if(b?.isOpen) b.close();
    rmSync(dir,{recursive:true});
  }
});

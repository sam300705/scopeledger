// Public March fixtures only. Exercise the actual read-only comparator.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preview} from '../../../../features/entitlements/preview.ts';
import {scope,example} from '../../../../features/entitlements/example.ts';

const at = (day, offset=0) => new Date(Date.UTC(2026,2,day)+offset).toISOString();
const query = (effective,known) => ({effective,known,demand:4});
for (const [t,k,want] of [[5,5,0],[5,10,2],[5,11,2],[11,11,3]]) {
  test('March end of day '+t+'/'+k,()=>{
    const q=query(at(t+1,-1),at(k+1,-1)), h=example(q);
    const r=preview(scope,q,h);
    const granted=5+(k>=10?2:0), held=t<11?1:0;
    assert.equal(granted-held-4,want);
    assert.deepEqual([r.allowance,r.reserved,r.consumed,r.balance,r.covered,r.excess],
      [granted,held,4,want,want,4-want]);
    const visible=h.events.filter(e=>e.recorded<=q.known && e.effective<=q.effective);
    assert.deepEqual(preview(scope,q,{...h,events:visible}),r);
    assert.deepEqual(r.challengesExcess.map(e=>e.kind).sort(),
      ['grant',...(k>=10?['amend']:[]),...(t>=11?['release']:[])].sort());
    assert.deepEqual(r.supportsExcess.map(e=>e.kind).sort(),['consume','grant','reserve']);
  });
}
test('term boundaries and future grant',()=>{
  for(const [instant,expected] of [[at(1,-1),null],[at(1),7],[at(32,-1),3],[at(32),null]]){
    const q=query(instant,at(32));
    assert.equal(preview(scope,q,example(q)).balance,expected);
  }
  const q=query(at(5),at(5)), h=example(q);
  const future={...h.events[0],effective:at(6),id:'later'};
  assert.deepEqual(preview(scope,q,{...h,events:[...h.events,future]}),preview(scope,q,h));
});
test('amendment K and cancellation T inclusive at millisecond',()=>{
  for(const offset of [-1,0,1]){
    const a=query(at(5),at(10,offset)), b=query(at(11,offset),at(12));
    assert.equal(preview(scope,a,example(a)).balance,offset<0?0:2);
    assert.equal(preview(scope,b,example(b)).balance,offset<0?2:3);
  }
});
test('late cancellation proof is absent until recorded',()=>{
  for(const offset of [-1,0]){
    const q=query(at(11),at(12,offset)), h=example(q);
    h.events[4].recorded=at(12);
    const r=preview(scope,q,h);
    assert.equal(r.balance,offset<0?2:3);
    if(offset<0) assert.deepEqual(r,preview(scope,q,{...h,events:h.events.slice(0,4)}));
  }
});
test('untrusted clocks and stale completeness suppress output',()=>{
  const q=query(at(5),at(5)), h=example(q);
  for(const r of [preview(scope,{...q,known:'2026-03-05'},h),
    preview(scope,{...q,known:at(10)},h),preview(scope,q)]){
    assert.deepEqual([r.balance,r.covered,r.excess,r.supportsExcess,r.challengesExcess],
      [null,null,null,[],[]]);
  }
});
test('source strings in review conflicts require upstream visibility filtering',()=>{
  const q=query(at(5),at(5)), h=example(q);
  // Characterize the trusted-adapter assumption using public text only.
  h.review.conflicts=[h.events[1].evidence.text];
  const result=preview(scope,q,h);
  assert.equal(result.balance,null);
  assert.deepEqual(result.conflicts,h.review.conflicts);
});
test('held batch corrected at term end remains excluded',()=>{
  const q=query(at(32,-1),at(32)), h=example(q);
  h.events[4].effective=at(32);
  assert.equal(preview(scope,q,h).balance,2);
});

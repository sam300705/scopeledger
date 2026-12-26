import test from 'node:test';
import assert from 'node:assert/strict';
import {retrieve} from '../rank.mjs';
import {corpus,key} from '../../../rc3/assurance/audit.mjs';
import scores from '../release/visible.json' with {type:'json'};
test('replay each development rank including knowledge boundary',()=>{
 for(const [i,{query,passages,gold}] of corpus().entries()){
  assert.deepEqual(retrieve({query,passages,k:3}).flatMap((h,j)=>gold.some(g=>key(h)===key(g))?[j+1]:[]),scores.rc3.details[i].ranks);
 }
});

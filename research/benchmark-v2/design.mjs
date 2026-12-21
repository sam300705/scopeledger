import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';

export const allocation = { development: 10, validation: 6, locked: 8 };
const fingerprint = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const fields = ['family','client','template','partition','sources','items'];
function exact(value, keys) {
  assert.deepEqual(Object.keys(value).sort(), [...keys].sort(), 'unexpected or missing fields');
}
function unique(set, id) {
  assert(typeof id === 'string' && /^[a-z0-9_-]{1,80}$/.test(id), 'invalid identifier');
  assert(!set.has(id), 'reused identifier or lineage');
  set.add(id);
}

// Coordinator metadata only. A shared lineage requires regrouping even within a split.
export function audit(rows, excluded) {
  assert(Array.isArray(rows) && rows.length === 24);
  exact(excluded,['clients','templates','sources']);
  for (const [key,list] of Object.entries(excluded)) {
    assert(Array.isArray(list) && list.length);
    const seen = new Set();
    for (const value of list) {
      unique(seen,value);
      if (key === 'sources') assert(/^[a-f0-9]{64}$/.test(value));
    }
  }
  const clients = new Set(excluded.clients), templates = new Set(excluded.templates);
  const sources = new Set(excluded.sources), families = new Set(), ids = new Set(), pairs = new Set();
  const counts = { development: 0, validation: 0, locked: 0 };
  for (const row of rows) {
    exact(row,fields);
    unique(families,row.family);
    unique(clients,row.client);
    unique(templates,row.template);
    assert(Object.hasOwn(counts,row.partition) && typeof row.partition === 'string');
    counts[row.partition]++;
    assert(Array.isArray(row.sources) && row.sources.length);
    for (const hash of row.sources) {
      assert(/^[a-f0-9]{64}$/.test(hash));
      unique(sources,hash);
    }
    assert(Array.isArray(row.items) && row.items.length === 6);
    const local = new Map();
    for (const item of row.items) {
      exact(item,['id','pair','variant']);
      unique(ids,item.id);
      if (!local.has(item.pair)) {
        unique(pairs,item.pair);
        local.set(item.pair,new Set());
      }
      assert(['a','b'].includes(item.variant));
      unique(local.get(item.pair),item.variant);
    }
    assert(local.size === 3 && [...local.values()].every(x => x.size === 2));
  }
  assert.deepEqual(counts,allocation);
  return { counts, decisions: ids.size, pairs: pairs.size, digest: fingerprint([rows,excluded]), status:'structure only' };
}

// Export one decision without the full event ledger, key or family metadata.
export function project(family, item) {
  const instant = s => {
    assert(typeof s === 'string' && new Date(s).toISOString() === s);
    return Date.parse(s);
  };
  const t = instant(item.T), k = instant(item.K);
  const ids = new Set();
  const evidence = family.events.filter(e => {
    unique(ids,e.id);
    return instant(e.effective) <= t && instant(e.recorded) <= k;
  }).map(({id,text,effective,recorded}) => ({id,text,effective,recorded}));
  const packet = {request:item.request,T:item.T,K:item.K,evidence};
  assert(typeof packet.request === 'string' && evidence.every(e => typeof e.text === 'string'));
  return packet;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const load = file => JSON.parse(readFileSync(file,'utf8'));
  if (process.argv[2] === 'practice') {
    const family = load(new URL('./practice.json',import.meta.url));
    const item = family.items.find(i => i.id === process.argv[3]);
    assert(item,'choose p1 through p6');
    console.log(JSON.stringify(project(family,item),null,2));
  } else {
    assert(process.argv.length === 4,'provide manifest and exclusion files');
    console.log(audit(load(process.argv[2]),load(process.argv[3])));
  }
}

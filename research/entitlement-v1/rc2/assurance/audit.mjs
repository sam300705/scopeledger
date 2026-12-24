import assert from "node:assert/strict";
import { catalog } from "./catalog.mjs";
import { trace } from "../../reference-evaluation/index.mjs";
const seen = new Map();
for (const c of catalog) {
  const { env, a, throws, p } = c.build();
  const key = JSON.stringify({ env, a, throws });
  assert.ok(!seen.has(key), c.id);
  seen.set(key, c.id);
  if (c.amounts)
    assert.equal(trace(p).at(-1).available, c.amounts.available, c.id);
}
console.log(
  catalog.length,
  seen.size,
  Object.fromEntries(
    Object.entries(Object.groupBy(catalog, (c) => c.family)).map(([k, v]) => [
      k,
      v.length,
    ]),
  ),
);

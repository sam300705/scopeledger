# Independent reference balance · synthetic protocol 1

For B2 integration review only. Base c62d3d5b7a8430963e517517c70edaf5ac5bc244. Node 24 ESM, no installation. The only shared port is the named project export from index.mjs. Its contract is ../contracts/index.d.ts. Keep fixtures, operator tools and all adapters outside production and the unchanged human pilot.

## Reproduce

From repository root, obtain the pinned historical comparison object without merging. If the branch no longer contains that ancestor, obtain the exact SHA from the captain.

```sh
git fetch origin refs/heads/research/sl-engine-lead
git cat-file -e e6d04969fc035a48d634f7ab4ae517445673fe5a^{commit}
cd research/entitlement-v1/reference-balance
node --test
node mutations.mjs
node differential.mjs
node --expose-gc benchmark.mjs
```

The first three Node commands also run via sh check.sh here. Only differential.mjs reads the lead object. No network inside any test. Mutation copies are temporary under this directory. Use a clean checkout and verify git status after interruption. Benchmark separately to avoid contention. See [QA](QA.md), [mathematics](MATHEMATICS.md), [comparison](DIFFERENTIAL.md), [measurements](PERFORMANCE.md) and [status](STATUS.md).

## Integration boundary

B2 must check access before retrieval, validate trusted local JSON, freeze visibility and completeness at T/K, authenticate evidence and permission for every material act, then collapse identical retries. Pass only those visible permitted unique Acts for one exact scope to project(events). It returns {ok:true,steps} or {ok:false,reason}. On failure suppress all quantities and ask the appropriate reconciliation question upstream. Never use this port to infer permission. Reasons are local diagnostic strings. Ordering uses effectiveAt then sequence. Duplicate IDs or keys reaching the port indicate an upstream error. The final step's available units feed the read-only demand split. Caller data is never sorted in place. Every published step and successful journal is frozen.

The additional modules are **research adapters**, outside the frozen ports.

- admission.mjs exports admit(scope,events). Validate a single visible scope and collapse equivalent ID/key payloads before trusted ordering. Returns new ordered array with borrowed immutable-by-convention Act references or a generic failure. Object keys canonicalize recursively for retries. Arrays retain order. No cross-call cache.
- history.mjs exports reconstruct(events,query). Supply scope, T, K, demand and a separate review containing scope, T, K, recordedAt, complete:true and permitted:true. These are external synthetic premises for the exact snapshot, never evidence of permission by themselves. Caller must separately control input access, prove the inventory and verify the review. The adapter does not accept a Packet or verify its sources. Filter both clocks before admission. Unknown essential timestamps block. Return only UNRESOLVED on failure. A changed K requires its own review. Retain earlier results independently.
- stream.mjs exports stream(scope). read() returns version and frozen replay (null initially). append(expected,event,abort=false) admits a single preauthorized Act. An identical retry returns its original receipt. A new identity needs current version and successful replay. The optional abort flag interrupts before publication. No clock, I/O, lock service or durable state. Recreate for each rehearsal.
- visualization.mjs exports timeline(events,query) and compare(events,left,right). A reconciled timeline carries T, K, unit, currency, amounts and ordered points. Each point extends Step with action, units, effectiveAt, recordedAt, target and remaining. Remaining is the principal at opening or linked residual after correction, otherwise null. Filter grant and amend points for allowance history. Join target to event for dependency edges. Independent action totals must reconcile every point. Compare requires identical demand and scope, returns before, after and signed availableChange. If either snapshot fails, the whole response is {status:'blocked'}. Only compare when the viewer can see both horizons. Never attach the later result to an earlier standalone decision.

## Public example

Run from this directory with node --input-type=module. Fixtures are fictional algebra inputs without authenticated sources.

```js
import {project} from './index.mjs';
import {events, scope, day} from './fixtures.mjs';
import {publicActs} from './vectors.mjs';
import {timeline, compare} from './visualization.mjs';
const acts = events(publicActs);
const query = K => ({scope, T:day(5), K, demand:6,
  review:{scope, T:day(5), K, recordedAt:K, complete:true, permitted:true}});
console.log(project(acts).steps.at(-1)); // e7, G8 H0 C4 A4
console.log(timeline(acts,query(day(5))).amounts); // 4 available, 4 covered, 2 excess
const late = acts.map(e => e.id==='e7' ? {...e,recordedAt:day(10)} : e);
console.log(compare(late,query(day(5)),query(day(10))).availableChange); // +1
```

Do not interpret the synthetic results as adjudication, commercial guidance, human validation, a persistence guarantee or release approval.

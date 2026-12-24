# Operator verification · public rehearsal only

Keep this report away from reviewers. Supply only the blank worksheet and checklist alongside the authority aid in A. Neither aid goes to B. Keep completed forms private. No observations or human timing results are included.

## Worksheet conventions

Use one private sheet per review, one row per visible event occurrence. Repeat the frozen scope (tenant, client, project, baseline, obligation, service), period [start,end), cutoffs and dimensions. Use NONMONETARY explicitly where applicable. Pin the actor, allocation, source revision and references on both sides (ID, revision, UTF-8 byte range [start,end), exact quote). Explain an empty evidence side. Record the residual of the referenced hold or direct consumption before and after the row. For a new hold or direct consumption open its own residual at the posted quantity. Leave inapplicable fields blank. Mark exact retries as unchanged. Enter the demand split only once, at final review.

Use 0 for measured zero, NA for an unknown measurement and NULL for intentionally suppressed amounts. Excluded evidence has no row, identifier, count or placeholder. If blocked, suppress **all** derived cells including earlier balances and residuals before reporting. Retain only visible reasons and citations. A missing measurement cannot establish permission. Follow [B1's draft](../../B1/CONTRACT-DRAFT.md) and [B2's policy](../../B2/POLICY.md) before arithmetic.

## Independent recomputation

For the [public replay](../../P1/REPLAY.csv), assume complete, permitted, distinct allocations in one dimension. Each row starts at the preceding closing state, initially all zero. Track free units A directly by movement, then check against granted G less held H and consumed C.

| ID | Movement | Target left | G | H | C | A calculation | H+C+A |
|---|---|---:|---:|---:|---:|---|---|
| E1 | grant 8 | — | 8 | 0 | 0 | 0+8=8 | 0+0+8=8 |
| E2 | reserve 5 | 5 | 8 | 5 | 0 | 8−5=3 | 5+0+3=8 |
| E3 | release 2 from E2 | 3 | 8 | 3 | 0 | 3+2=5 | 3+0+5=8 |
| E4 | release 1 from E2 | 2 | 8 | 2 | 0 | 5+1=6 | 2+0+6=8 |
| E5 | convert 2 from E2 | 0 | 8 | 0 | 2 | 6+0=6 | 0+2+6=8 |
| E6 | consume 3 | 3 | 8 | 0 | 5 | 6−3=3 | 0+5+3=8 |
| E7 | reverse 1 from E6 | 2 | 8 | 0 | 4 | 3+1=4 | 0+4+4=8 |

Grant and signed amendments change G and A equally. Every other permitted move subtracts and adds the same quantity across H, C and A in one step. Thus equality at zero implies conservation by induction. Separately require sufficient source units, distinct allocations, valid target dependencies and safe nonnegative totals at **every** prefix. A later credit cannot cure an earlier overdraft.

Independent totals give H=5−2−1−2=0, C=2+(3−1)=4, A=8−0−4=4. At demand 6, covered=min(4,6)=4 and excess for review=6−4=2. The query leaves A unchanged.

## March visibility audit

Use the [preview guide](../../../research-v2/READ-ONLY-PREVIEW.md) and [fictional register](../../../../features/entitlements/example.ts). All events occur at midnight UTC in March 2026. Effective/recorded days are G agreement +5 (1/1), M amendment +2 (1/10), C consumption 4 (3/3), H hold 1 (4/4), R cancellation releasing H (11/11). Assume the reviewed batch rule and a separate complete inventory for each pair. Demand is four rounds.

| T day | K day | Visible | Withheld in this audit | Available | Covered | Excess |
|---:|---:|---|---|---|---:|---:|
| 5 | 5 | G C H | M recorded later, R later on both clocks | 5−4−1=0 | 0 | 4 |
| 5 | 10 | G M C H | R later on both clocks | 7−4−1=2 | 2 | 2 |
| 5 | 11 | G M C H | R effective later | 7−4−1=2 | 2 | 2 |
| 11 | 11 | G M C H R | none | 7−4−(1−1)=3 | 3 | 1 |

Keep the earlier snapshot intact. Knowing M later permits a separate reconstruction at unchanged T. Knowing R cannot advance its effective date. Never expose this audit's withheld column in a decision.

## Manual challenge checks

These are paper checks on public operations. A conflict means clarify with one actionable question and NULL derived amounts unless an independent controlling denial requires refusal. Do not accept a partial numeric trace.

| Challenge | Guard and expected result |
|---|---|
| Retry E4 after E7 | Compare the whole original payload before testing capacity. Same scoped key and payload leave (8,0,4,4) unchanged. |
| Change E4 quantity under its key | Conflict even when the new quantity would fit. A different key reusing its ID also conflicts. A distinct key and ID require proof of distinct work. |
| Repeated or excessive release | E3 and E4 have distinct identities. Both fit. After E4 only two remain, so releasing three fails even with six free. |
| Double consumption or duplicate conversion | E6 cannot reuse the units spent through E5. Exact E5 retry has no effect. A fresh conversion against exhausted E2 fails. |
| Missing original or cycle | E7 needs visible direct consumption E6. No substitute from aggregate C. Reject circular links or a target effective after its child. |
| Two holds on one free unit | Trusted sequence admits the first prospective request only. Both posted implies conflicting history. With no trusted order neither wins. Never use IDs or arrival order. |
| Ambiguous sequencing | A tie is harmless only if all allowed orders preserve valid prefixes and the same allocations. Otherwise request chronology. |
| Partial reversal | E7 leaves two reversible direct units. Reversing three more fails despite C=4. Conversion inverses need an explicit rule. |
| Currency or unit mismatch | Different currencies, monetary versus nonmonetary, or hours versus rounds each block replay. No exchange or rounding. |
| Late amendment | Refilter both clocks and recheck all affected prefixes under fresh completeness. Never overwrite the first result. |
| Missing authority | In B1's public ambiguous packet both releases lack visible proof at K. Clarify AUTH_UNKNOWN with NULL amounts. Ask who could release the hold on March 3 and 4 under r1. A decisive prohibition instead yields refuse and NULL. |
| Incomplete history | Ask for the missing scoped register at T/K. Never treat absence as zero use. |
| Overflow | Maximum safe integer is 9,007,199,254,740,991. Adding one to that grant fails even if both operands are safe. Check before accepting every total. |

## Matched clocks and timing

The [panel](../../../../features/entitlements/panel.tsx) in calculate() appends T23:59:59.999Z independently to each selected YYYY-MM-DD. In A and B use those exact UTC instants, recordedAt ≤ K and effectiveAt ≤ T. Equality qualifies, next midnight does not. Use only evidence known by K. Verify the actual submitted dates, never default to today. Local midnight, daylight saving shifts and offset conversion can move a record across a day. The baseline uses the organization's current calendar zone for baseline dates and cannot reconstruct historical zone changes. Preflight pinned clauses, source bytes and timestamps in both views. Escalate mismatches before assignment. B uses unchanged This request only. Keep native Unknown separate from human judgment.

Follow the [runbook](../B1/RUNBOOK.md) and [codebook](../../P2/CODEBOOK.md). Use the same monotonic timer in both views. Start elapsed time at request opening, include loading and submission, lock at submission or 600 seconds, whichever comes first. Never pause elapsed time. Privately log one active toggle per exposure with offsets from opening. Start when matching evidence to events, reconciling order, quantities or targets, or checking the split. Stop for unrelated reading, waiting, interruptions or submission. Close a known active interval at lock. Record preparation and transcription separately.

Validate ordered start/stop pairs within the session. Sum lengths of the union of half-open intervals [start,stop), merging overlaps once and flagging duplicate telemetry. Never add active time to elapsed time. Require active ≤ elapsed ≤ 600 seconds. Preserve raw logs. Missing, inconsistent or ambiguous timing is NA, never estimated. Keep a confirmed absence of activity distinct from an invalid zero elapsed clock. Preserve observed elapsed separately from scoring penalties. Compare first exposures by family, report repeats separately.

## Decisions for B1

- Freeze signed nonzero amendments per the draft. Earlier P1 used direction plus magnitude. Never apply the sign twice. Confirm identity evidence, trusted sequence and unsupported conversion inverses before use.
- Keep successive bounded releases in A. The [existing preview](../../../../features/entitlements/preview.ts) rejects second adjustments and floors deficits. Preserve B unchanged. Do not inject histories.
- B1's public packet uses March noon cutoffs and P1's worksheet uses April prefix dates. Compare movements only. Neither supplies the paired pilot timestamps. Require fresh completeness for any changed cutoff.
- Ratify the active-time boundary and missing telemetry treatment before exposure. Check combined aid length and capture fidelity privately.

## Reproduce from repository root

Run these public checks with Python 3 and Node 24. They exercise worksheet arithmetic and the existing pure preview. The authority gate, conflict rules and concurrency outcomes above are manual specifications. Future acceptance tests should compare missing-proof versus absent-source outputs including digest, test denial suppression and validate concurrent writes only if implementation is approved. No UI capture, resolver, human trial or timing measurement was run here.

```bash
set -e
python3 - <<'PY'
import csv, re
from pathlib import Path
p = Path('docs/entitlement-v1/pilot/P1')
words = len((p/'BALANCE.md').read_text().split())
header, = list(csv.reader((p/'WORKSHEET.csv').open()))
assert words <= 220 and all(header) and len(header)==len(set(header))==41
for link in re.findall(r'\]\(([^)]+)\)', (p/'QA.md').read_text()):
    assert (p/link).is_file(), link
rows = list(csv.DictReader((p/'../../P1/REPLAY.csv').open()))
moves = [(8,0,0,8),(0,5,0,-5),(0,-2,0,2),(0,-1,0,1),
         (0,-2,2,0),(0,0,3,-3),(0,0,-1,1)]
assert len(rows)==len(moves)
state = (0,0,0,0)
for i,(r,move) in enumerate(zip(rows,moves)):
    def read(side):
        return tuple(int(r[x+'_'+side]) for x in ('granted','held','consumed','available'))
    assert read('before')==state and int(r['quantity'])==max(move)
    assert r['target']==['','','E2','E2','E2','','E6'][i]
    state = tuple(x+y for x,y in zip(state,move))
    g,h,c,a = state
    assert read('after')==state and g==h+c+a and 0<=min(state)<=max(state)<2**53
    assert h==[0,5,3,2,0,0,0][i] and c==[0,0,0,0,2,5,4][i]
assert (g,h,c,a,min(a,6),6-min(a,6))==(8,0,4,4,4,2)
keys = {r['event_id']:r for r in rows}
assert len(keys)==7
for r in rows:
    assert keys[r['event_id']]==r.copy()
    assert list({**keys,r['event_id']:r.copy()}.values())==rows
assert keys['E4']!=dict(rows[3],quantity='2')
print(words,len(header),state,'seven identical retries preserve the input')
PY
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import {preview} from './features/entitlements/preview.ts'
import {scope,example} from './features/entitlements/example.ts'
const end=n=>'2026-03-'+String(n).padStart(2,'0')+'T23:59:59.999Z'
for(const [t,k,b,h] of [[5,5,0,1],[5,10,2,1],[5,11,2,1],[11,11,3,0]]){
  const q={effective:end(t),known:end(k),demand:4}, hist=example(q)
  const r=preview(scope,q,hist)
  assert.deepEqual([r.allowance,r.reserved,r.consumed,r.balance,r.covered,r.excess],
                   [k<10?5:7,h,4,b,b,4-b])
  for(const s of [preview(scope,q),preview(scope,q,{...hist,review:{...hist.review,complete:false}})]){
    assert.deepEqual([s.status,s.balance,s.covered,s.excess],['unknown',null,null,null])
  }
  console.log(t,k,b,b,4-b)
}
assert.equal(Number.isSafeInteger(Number.MAX_SAFE_INTEGER+1),false)
JS
```

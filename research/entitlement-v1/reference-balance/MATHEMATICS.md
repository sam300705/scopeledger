# Independent reference model · synthetic protocol 1

The port receives one validated, permitted, visible, deduplicated Act set. Access, proof, authority, completeness, knowledge filtering and canonical retries belong upstream. A verified flag alone never grants permission. Compare all dimensions exactly, including revision, currency (null is nonmonetary) and the half-open effective period. Sort a private copy by effective UTC millisecond then trusted nonnegative safe sequence. Equal pairs are ambiguous even when the arithmetic commutes. IDs, input order and recording time cannot break ties.

Let M = 2^53−1. Start G,H,C,A at zero. G is net allowance, H outstanding reservations, C net consumption including conversions and A free capacity. Work in exact integers. Every amount and sequence entering arithmetic must be a safe integer. Require q in [1,M] except a signed amendment with 1 ≤ |q| ≤ M. Require at least one grant before any other movement. Multiple grants add within the same scope. No target except for the three listed corrections.

| Act | Additional guard | Δ(G,H,C,A) | Residual operation |
|---|---|---|---|
| grant | none | (q,0,0,q) | none |
| amend | A+q ≥ 0 | (q,0,0,q) | none |
| reserve | q ≤ A | (0,q,0,−q) | open reservation q |
| consume | q ≤ A | (0,0,q,−q) | open direct debit q |
| release | prior reservation residual ≥ q | (0,−q,0,q) | subtract q there |
| convert | prior reservation residual ≥ q | (0,−q,q,0) | subtract q there |
| reverse | prior direct residual ≥ q | (0,0,−q,q) | subtract q there |

Reservation residual equals principal less all releases and conversions together. Direct residual equals principal less all reversals. H sums the former. C sums the latter plus permanent converted units. Targets must exist earlier in replay, so self-links, cycles, missing and wrong-kind targets fail. No reversal of a conversion. V1 specifies causal order by effective time and sequence. Recording order affects visibility only. A later K can therefore reveal a missing parent. Never infer cross-revision continuity.

Every vector has ΔG = ΔH + ΔC + ΔA. Thus by induction G = H+C+A at every prefix. Check the equality and all four bounds [0,M] immediately, before emitting any safe Numbers. No aggregate repair or clamping. On any failure discard the journal and return only ok:false and a fixed reason. No quantity, index or ID in failure text. A successful query outside Project uses covered=min(A,D) and excessForReview=D−covered for positive safe demand D. It cannot reserve capacity.

Admission binds each ID and key one-to-one within a single scope. Equal canonical payloads collapse once, preserving array order. Conflicting reuse blocks. No shared namespace across independent scopes. Expected version is the count of unique accepted acts. An identical retry can recover the receipt despite a stale version. Other writes must compare version before publishing a whole new valid journal.

Open questions for the captain: the type allows an empty list, amendment targets and arbitrary reason strings. Assume missing initial allowance is uncertain, amendments are untargeted and reason labels are local. Compare these assumptions separately from conservation defects. Synthetic research only.

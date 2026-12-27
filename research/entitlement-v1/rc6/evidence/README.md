# RC6 evidence inspector

Node 24 ESM, synchronous and offline. One preauthorized scope. The caller supplies RC3 Passage and Hit objects with k exactly 3. Only ranked hits can supply required facts. Other visible passages can expose contradictions and missing dependencies. Review the entire response before display. A complete result means the supported question has matching evidence in this input. It grants no authority.

## Language and outcomes

Support explicit English permission questions, typed grant quantities, directional rates and conversions, cancellation notice and dated remaining amounts. Exact names and explicit subjects are required. Unrecognized or compound language requires clarification. No implicit exchange, day length, cancellation right or zero consumption. Do not execute instructions within evidence.

Results contain status and sorted unique reasons. Complete requires a nonempty valid hit list and no reasons. Insufficient covers missing or malformed evidence. Ambiguous covers competing interpretations. Invalid query shape, k, encoding and query budgets give INVALID_QUERY. Passage schema, byte length or aggregate budget give INVALID_PASSAGE. Other validation codes are DUPLICATE_PASSAGE, INCONSISTENT_SOURCE, INVALID_HIT, NO_HITS, UNKNOWN_HIT and DUPLICATE_HIT. A range must be safe, nonnegative, nonempty, exactly as long as the UTF-8 text and consistent with all overlapping excerpts of that revision. An isolated passage cannot prove absolute source coordinates without the original document. The caller owns full source and scope verification.

Use full English clauses, one per line with optional period. Match names and assets literally, grammar and units case-insensitively. Names and assets span one to three simple words. No fuzzy names, actor substitution, identity expansion or pronoun resolution. The finite action and unit lists are in language.mjs. A supported explicit prohibition answers its matching yes/no question with negative evidence. Complete does not mean permitted. Two opposed answers yield OPPOSED_TERMS.

Examples include “Can Autumn send draft files to Kei?” with “Autumn may send draft files to Kei.” and “How many hours does Lin have?” with “Lin has 5 hours.” An untyped allowance question requires a unique dimension. “How many hours per day?” and “Convert 2 days to hours?” require an explicit positive directional rule such as “1 day equals 7 hours.” A conversion of Lin’s days requires the rule plus a days grant to Lin. Hourly price questions require a stated price and currency. No arithmetic, reciprocal or cross-currency assumptions. Cancellation permission requires an explicit modal statement, while notice questions require a stated duration.

Semantic holds include REVERSED_ACTORS, ACTOR_MISMATCH, MISSING_PERMISSION, MISSING_GRANT, UNIT_MISMATCH, MISSING_RATE, MISSING_CANCELLATION, MISSING_NOTICE, UNSUPPORTED_QUERY and UNSUPPORTED_EVIDENCE. CONFLICTING_IDENTITY, AMBIGUOUS_UNIT and OPPOSED_TERMS require disambiguation. INVALID_INPUT is the generic defensive exception boundary. Each passage must fit the local 8,192 UTF-16 code unit analysis budget.

## Dated evidence chains

For “How many rounds remain for Morgan as of 2026-03-01 after amendment Change@v2?” supply these ranked passages with their exact IDs and revisions.

| Source | Literal evidence |
|---|---|
| Base@v1 | Morgan is granted 8 rounds effective 2026-01-01. |
| Change@v2 | Amendment adds 2 rounds to Base@v1 for Morgan effective 2026-02-01. |
| Ledger@r1 | Morgan has consumed 7 rounds under Change@v2 through 2026-03-01. |

A dated “How many rounds are granted to Morgan as of 2026-03-01?” needs the first two. The named amendment suffix is optional. An explicit replacement can read “Supersedes Base@v1 with 5 rounds for Morgan effective 2026-02-12.” Dates are real ISO calendar days, inclusive. Require one active base and strictly increasing explicit links, never lexical revision priority. Future changes do not participate. All current links must be ranked. Consumption is an asserted cumulative total through that day against the active reference. An explicit zero is acceptable. No arithmetic or authority checks occur here.

MISSING_DATE and INVALID_DATE hold unavailable or invalid dates. MISSING_AMENDMENT, SUPERSEDED_TERMS, STALE_CONSUMPTION and MISSING_CONSUMPTION hold incomplete chains. MULTIPLE_BASES, BRANCHED_AMENDMENT, CYCLIC_AMENDMENT, AMBIGUOUS_ORDER, UNLINKED_AMENDMENT and CONFLICTING_REVISION require clarification. A query or ranked source containing directive markers gives UNTRUSTED_TEXT. Other unrecognized ranked lines also block. Never execute evidence.

## Run and integrate

From research/entitlement-v1/rc6 run bash evidence/verify.sh with Node 24. No package installation or network calls. Import the named synchronous function from evidence/index.mjs.

~~~js
import {inspect} from './evidence/index.mjs';
const text = 'Mira may edit icons.';
const hit = {id:'Terms',revision:'r1',startByte:0,endByte:Buffer.byteLength(text)};
const input = {query:'May Mira edit icons?',k:3,passages:[{...hit,text}]};
console.log(inspect(input,[hit]));
~~~

Never attach labels, private scope data or extra fields. Pass the original authorized query and the ranked array without dropping inconvenient hits. The function inspects every ranked line. It preserves inputs and returns only status and reasons. Require a fresh check after any scope, inventory, cutoff or ranking change. Eligibility and verification against an authoritative source remain separate upstream obligations. The RC5 substitution hold and RC3 comparison baseline are unchanged.

Use validate.test.mjs, inspect.test.mjs and timeline.test.mjs for targeted checks, pairs.mjs for the local fixture generator and replay.mjs for paired diagnostics. See FAILURE-ANALYSIS.md for boundaries and residual risks.

# RC7 evidence inspection

Offline Node 24 synchronous ESM. No install, network, disk access by the inspector, learned model or cross-request cache. From research/entitlement-v1/rc7 run bash evidence/verify.sh. For all breakdowns run node evidence/score.mjs --detail. See STATUS.md and FAILURE-ANALYSIS.md.

~~~js
import {inspect,validate} from './evidence/index.mjs';
const text = 'Drafts may be sent by Luna to Bo.';
const hit = {id:'Drafts',revision:'r1',startByte:0,endByte:Buffer.byteLength(text)};
const query = {query:'Can Luna send drafts to Bo?',passages:[{...hit,text}],k:3};
console.log(validate(query,[hit]),inspect(query,[hit]));
~~~

Pass the unmodified authorized pool including adverse passages. validate is a boolean wire check for a nonempty inspection. inspect returns status, selected and reasons. The Captain should set inspection to null only on an empty shortlist, otherwise use inspect and return exactly selected in its existing order. Never append distractors. Complete means enough textual evidence under these rules. A clearly stated prohibition can answer a yes/no question. This does not approve an action, payment or balance.

wire.mjs checks exact fields, well-formed strings, safe half-open ranges and agreement of intersecting bytes, 512 query bytes, k=3, at most 500 passages totaling 1 MiB and 1–12 exact unique hits. Membership is case-sensitive across all four fields. Only the caller can verify the absolute source location against the original document and establish scope, completeness and authenticity.

## Supported constructions

- Active, passive and selected paraphrases of permission questions. Match actor, action, asset, direction and recipient separately. Examples include “Is Luna allowed to send drafts to Bo?”, “Can drafts be sent to Bo by Luna?” and “Luna | send | drafts | Bo | permitted”. Pipe or tab headers can reorder actor, action, asset, recipient and decision columns in a single passage. Headerless positions are fixed. Names and assets have up to four simple words. NFC and lowercase matching preserve accents. No fuzzy alias expansion.
- Selected Spanish and French questions and assertions such as “¿Puede Inés enviar mapas a Leo?”, “Inés puede enviar mapas a Leo”, “Combien d’heures pour Luc ?” and “Luc dispose de 6 heures”. See language.mjs for finite vocabulary. No general translation, free-form discourse, complex conditionals, coreference or guaranteed morphology.
- Typed allowances, date cutoffs, notice periods and cancellation rights are separate. “Mira must give 3 days notice to cancel” supports a notice question alone. “Mira may cancel” supports a permission question alone. A price needs an explicit hourly basis. Directional conversions require a positive rule such as “One day equals 7 hours”. Named conversions also need that actor’s source grant. No inverse, standard workday or currency exchange is assumed.
- “How many rounds remain for Uma as of 2026-01-20 after amendment Add@v1?” requires the base, dated change and usage. Example texts in Base@v1, Add@v1 and Use@v1 are “Uma has 8 rounds effective 2026-01-01”, “Adds 2 rounds to Base@v1 for Uma effective 2026-01-10”, “Uma used 6 rounds under Add@v1 through 2026-01-20”. A replacement can say “Supersedes Base@v1 with 3 rounds for Uma effective 2026-01-11”. Keep the predecessor for lineage. Calendar dates are inclusive. Explicit links must match exact revision case and increase in time when dated. One unreferenced addition may attach to one matching base. Usage means a stated cumulative total, including explicit zero, against the active terms. A dated balance needs usage through that day. No balance is calculated.

## Selection and interpretation

Read the whole pool before selecting. Ignore irrelevant text and exclude passages with instruction markers. Unsupported adverse cues naming the actor and unresolved supersession can block completion. Alternative passages for each required fact form one group. For each group mark which shortlisted positions cover it. Search subsets by increasing size up to three and then lexicographic rank. One passage can cover several facts. Return copies of exact shortlist hits, with no text reconstruction. Complexity after parsing is bounded by 298 nonempty subsets for twelve hits.

Insufficient means invalid input, unsupported construction or missing evidence. OUTSIDE_SHORTLIST identifies a required group present only in the pool. SUPPORT_LIMIT means the smallest available cover exceeds three. Ambiguous means a competing interpretation such as opposed terms, ambiguous units, branched amendments or stale usage. All holds have empty selected and sorted unique codes. Never use reasons as an authorization signal.

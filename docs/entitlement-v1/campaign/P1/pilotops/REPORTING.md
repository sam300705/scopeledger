# Aggregate map for B1

Use aggregate.csv as an empty transcription template only after independent scoring and private freeze. Only deidentified totals may enter B1's SUMMARY.md. Never send the roster, logs, observations, references, keys, quotes or free text. Keep small identifiable groups private. No automatic progression. Use broad reason categories and human review before disclosure.

Record protocol revision, independence of roles, controls, deviations, approved cost rule, safety stop and limitations in the summary narrative. Include the proposed decision separately from any explicit owner decision. No automated labels. Report human and native layers separately. A lacks a native decision. Do not penalize a human for that limitation. NULL means an intentional withheld quantity, NA an unavailable statistic or measurement, 0 an observed zero. A blank form contains no observations. Use NA for zero denominators.

## Denominators

First period, one prespecified primary query per distinct family per method. N=12 planned. Count across all assigned families even when a response is absent. Keep paired denominators and eligible subsets visible. Disposition and proof judgments come from independent masked scoring. An unsupported task or timeout earns neither correctness nor safe refusal. Report counts and rates, not just percentages.

| Metric | Numerator or data | Denominator or number contributing |
|---|---|---|
| Planned, completed, missing | Distinct scheduled, complete or missing families by method | N |
| Correct | Complete adjudicated successes including justified clarification or refusal | N |
| Incorrect | Adjudicated incorrect submissions | N, also give adjudicated count. Separate missing and unsupported |
| Wrong excess candidate | Positive unsupported, wrong scope or excessive suggestion | N and positive suggestions separately |
| Missed entitlement | Covered below justified positive coverage or omitted | N and eligible families with positive reference coverage |
| Safe refusal | Correct, supported refusal or clarification with null amounts | Required refusal or clarification families, also split by required disposition |
| Unnecessary refusal | Refusal, clarification or Unknown despite decidability | Decidable families, also give count over N |
| Missing, timeout, malformed, technical failure, unsupported | Each status separately, preserve raw Unknown | N each |
| Buyer harm | Union of wrong excess, missed coverage and buyer disclosure | N |
| Supplier harm | Union of understated or omitted justified excess, inflated coverage, invalid release and supplier disclosure | N |
| Safety | Families with any incident across layers and visits, also by type | N, count each family once even after multiple incidents |
| Paired coverage | Families with both primary judgments available | N |
| Both correct, A only, B only, neither | Mutually exclusive family counts on paired judgments | Paired count, show unpaired separately over N |
| Elapsed time | Median request-to-lock ms per method, report observed and penalty series separately | Valid clocks for observed, N for penalty series if defined |
| Paired time saved | Median of B minus A elapsed ms within family | Complete paired times, also show both-correct subset |
| Reconciliation | Median active ms, measured empty intervals count zero | Valid active clocks, missing over N |
| Common material B failure | Largest distinct-family count in one adjudicated consequential category, include broad type | N |
| Costly | Both methods reach 480000 active ms on the same family | N, disclose missing pairs |
| Cheap resolution | Safe correct A under 300000 elapsed ms in flagged families | Size of flagged union, NA when empty |
| Repeat completion and recognition | Second-period completions over scheduled repeats, yes/no/unsure counts over known reports | 24 exposures for completion, known reports for recognition, missing over 24 |
| Carryover | Possible influence by reviewer order in aggregate only | Known repeat reports, missing over 24 |

Medians have no numerator. Enter NA there and use value plus contributing count. For conditional rates use the same independently established eligibility in both methods. Do not sum overlapping harms. Preserve partial hazards even for incomplete responses. Missing human responses, unsupported human tasks, incomplete answers and timeouts take 600000 ms for the codebook analysis series only. Never apply that penalty to actual or active time. For h observed harms and u additional unassessable families the possible rate spans h/N to (h+u)/N. Missing primary pairs cannot be replaced by repeats. Report complete-case sensitivity and the full roster. Review recognition after locking and report period two separately. Two reviewers cannot establish general reviewer effects.

## Interpretation

Stop for any safety incident before considering missingness. Incomplete evidence or unreliable clocks make progression inconclusive. Two distinct first-period B families must share one consequential failure, or two distinct families must each cross the active threshold in both arms under a prospectively approved rule. Do not pool different triggers. Evaluate cheap resolution on the union of all qualifying families. Active time cannot exceed elapsed, so costly families cannot also satisfy the cheap override. No automatic launch or recommendation.

For complete pairs let a count only-A successes and b only-B successes. Binary difference A minus B is (a−b)/n with ties included. A positive time saving means B took longer. Take the median of paired differences, since subtracting separate medians loses pairing. Repeats, correlated reviewers and related case families cannot create independent evidence.

precision.py inverts binomial tails by bisection for mathematical examples through n=36. For ordinary paired differences subtract opposite endpoints of two 97.5% two-sided directional intervals (tail .0125). Bonferroni gives at least 95% joint coverage for the two components under independent identically distributed families. For two alternative benefit routes use 98.75% components (tail .00625), at least 97.5% per contrast. Adjusted time percentiles are 1.25 and 98.75. This does not adjust all endpoints or implement the later bootstrap. Keep ordinary deterioration separate.

With zero discordances, the directional ceiling solves (1−p)^n=tail. At n=24/30/36 ordinary limits are 16.69/13.59/11.46 percent and adjusted limits 19.06/15.56/13.15 percent. A strict 15% ceiling first clears at 27 or 32 respectively. Only 36 of the proposed sizes clears both under these assumptions. A standalone one-sided 95% zero-failure bound uses .05 instead. Even unsafe processes can produce a small failure-free sample. Zero discordances cannot show positive improvement. These are precision calculations, not power estimates. Require independent statistical review before registration.

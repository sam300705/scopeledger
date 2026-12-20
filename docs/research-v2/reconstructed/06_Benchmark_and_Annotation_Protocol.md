# ScopeChangeBench V2 | Proposed protocol

**Reconstruction from PDF pp. 2–4 and prompt §11.** Freeze a dated protocol before opening final labels. The following design choices are proposals. No newly annotated data or results are asserted.

## Unit of analysis

One decision is one atomic action against one obligation at a specified effective time T and knowledge time K. Preserve the whole message, sibling actions and project family. Make pairs that change one fact, such as the recording date of an amendment. Keep every member of a pair together. A spreadsheet reviewer receives the same scoped records as the automated arms.

Begin with 24 independent families and six items each, or 144 decisions. Allocate 10 families to development of methods, 6 to validation and 8 to locked evaluation. Expand to 10 locked families if additional independent histories become available. Group shared clients, templates, translations, paraphrases and revisions before splitting. Hash source bytes, event manifests, family IDs, preprocessing, prompts, model weights, seeds and scorer. Remove near duplicates by manual review after text similarity screening. Exclude the published pilot from all new scores.

With 48 final items and unknown clustering, even zero observed errors cannot establish production safety. Under an unrealistic independent 48-trial assumption a zero-event one-sided 95% upper bound is about 6%. The true denominator of covered items may be much smaller. Estimate family variance and paired discordance from development data, simulate the sample needed for a predeclared meaningful difference and increase independent families before expanding to 500–1,150 cases. Report an inconclusive study if adequate power is infeasible.

## Annotation

1. Use fictional or specifically authorized and minimized histories. Store permissions separately. Replace identifiers before review. Do not send raw client histories to public models.
2. Two independent reviewers annotate without model suggestions or each other's answers. Pilot the manual on two training families. Revise definitions only before validation. For multilingual cases require two competent readers and keep original offsets.
3. Capture family, item ID, request, original spans and language, baseline version, obligation, unit, counting rule, period, T, K, demand, evidence IDs both ways, visible event IDs, completeness, governing exception, label, covered, excess, work type, rationale and recommended action. Unknown quantities remain null. Gold labels, adjudication and privileged events must never be inference inputs.
4. In scope requires affirmative coverage. Out of scope requires affirmative exclusion or exhausted applicable rights. Partial means a covered and uncovered combination. Ambiguous means unresolved interpretations conflict. Insufficient evidence means required facts are absent. Separate work type from commercial treatment. A defect requires a warranty check.
5. Report raw agreement and Cohen's kappa for labels, exact quantity agreement where both answer, abstention disagreement and span overlap. A third reviewer adjudicates with cited evidence and retains both first-pass decisions. Estimate 144 × 2 × 6 minutes = 28.8 reviewer-hours plus training and adjudication. This is a planning assumption.
6. Lock test material under an independent custodian. Score once after validation thresholds are frozen. Record any exposure and replace contaminated families before making confirmatory claims.

## Eight fictional development examples

Each row is a separate development fixture. Unless indicated, assume reviewed definitions, a complete event set and dates inside the period. G = grant, U = consumption, H = outstanding hold. Excess is reviewable only.

| ID and request | Source evidence and history | Expected decision | Reason |
|---|---|---|---|
| D1 Add two rounds | C1 “Five rounds included.” G5 U3 | In, 2/0 | Exactly two available |
| D2 Add one round | C2 “One round included.” G1 U1 | Out, 0/1 | Allowance exhausted |
| D3 Four more rounds | C3 “Five rounds.” M3 “Two more.” U4 H1 | Partial, 2/2 | Seven less five |
| D4 Add SMS | C4 “SMS included.” A4 “SMS excluded.” No precedence | Ambiguous, null | Contradictory terms |
| D5 Two more reports | C5 “Up to six reports.” Usage missing | Insufficient, null | Cap alone cannot set balance |
| D6 Repair checkout | C6 “Checkout defects covered for 30 days.” Verified defect day 8 | In, no round count | Warranty applies separately |
| D7 Add four rounds on March 5 | C7 G5 U4 H1. M7 adds two effective March 1, recorded March 10. K March 5 | Out, 0/4 | M7 invisible to inference |
| D8 Same request and T as D7 | Same family, K March 10 | Partial, 2/2 | M7 visible, hold remains |

D7 and D8 are one linked pair. The reviewer overseeing D7 must remove M7 entirely from the input. For every unknown result require a question that could resolve it. Exclude “do not add three reports” from positive demand and score negation recognition separately.

## Scoring contract

For quantifiable item i let c be gold covered, e gold excess, p predicted extra units. Wrongful extra units = max(0,min(demand,p)−e). Reject malformed values and count invalid outputs. Sum wrongful units divided by total covered units within the same unit type. Separately report covered items marked extra / fully covered items. On an abstention record no recommendation, never an invented zero split. Report unconditional harm, conditional harm among answered items and coverage together. Report missed extras, deferred gold excess, exact split on all eligible items, wrong-time answers, duplicate effects and pre-existing deficits separately. Score unknowns for correct abstention and overconfidence. A single fabricated evidence ID or leaked tenant record blocks deployment.

Report macro-F1, class confusion, evidence recall and precision, exact quote validity, unsupported conclusions, latency, cost, reviewer time and overrides. Log null denominators as unavailable. Resample whole families with paired arms, fixed seed and 10,000 bootstrap replicates. Publish raw family differences and leave-one-family-out sensitivity. Few clusters limit interval reliability. Compare error at matched coverage. Proposed targets of 85% accuracy, 0.80 macro-F1 and 85% inclusion recall are exploratory targets, never observed V2 performance.

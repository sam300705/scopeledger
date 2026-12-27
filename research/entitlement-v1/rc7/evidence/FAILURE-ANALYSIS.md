# Development diagnostics

Public synthetic fixtures only. No partner benchmark, retriever or scorer was consulted. Each of 20 families has eight matched pairs. The actor set includes multiword, non-Latin, accented and decomposed names. The positive requires one exact set of one, two or three hits. Each paired negative changes or removes a required fact or adds adverse evidence. The family labels and expected membership never enter inspect.

| Shortlist double | Supported rejected | Unsupported accepted | Supported complete sets |
|---|---:|---:|---:|
| Direct evidence or negative counterpart | 0/160 | 0/160 | 160/160 |
| Four distractors plus counterpart | 0/160 | 0/160 | 160/160 |
| One required hit removed, full pool retained | 160/160 | 0/160 | 0/160 |

The last row counts rejections against original answerability. None of those shortlists contains the necessary set. Holding all 160 is required. The negative counterpart in that row drops its last passage, which can remove an adverse statement from the shortlist but never from the authorized pool. No credited recovery from an unranked fact. These are simulated retrieval errors. Actual final recall, reciprocal rank, unsupported hits and paired RC3 comparisons require the separate frozen evaluation.

With distractors, supported results were 96/96 English, 32/32 Spanish and 32/32 French. Evidence counts were 120/120 single, 16/16 double and 24/24 triple. All corresponding negative groups held. Each family denominator is eight per class, below the serious-regression comparison threshold. Four orderings including seeded shuffles per mode and two processes are replay checks, not independent cases. Assertions check exact selected membership and order, empty holds, sorted unique reasons, deep-frozen inputs and deterministic status. A control that always abstains fails the gate.

## Bugs found during development

The optional rate prefix initially swallowed the numeric slot, rejecting “6 hours per day”. Corrected template expansion. The first paired run rejected eight Spanish conversion and eight French notice positives both directly and with noise. A French grant pattern matched “Un día equivale a” before the Spanish conversion rule. Rate parsing now precedes grants. French labels now allow the colon directly after a name. Added counterexamples for reversed table columns, imperative grants and superseded sources. All reruns passed.

## Residual risks

This is a controlled parser. Indirect prohibitions, implicit dependencies, unlabeled roles, quotations, cross-sentence references and adversarial paraphrases may be missed. Marked instruction passages are excluded wholesale, potentially losing useful text or a competing clause. Imperatives and unverified assertions do not establish provenance. Generic unknown statements can be ignored as distractors. Unrecognized adverse language can therefore cause false acceptance. A risky word near a matching actor can cause false rejection. Long relevant lines over 1,024 UTF-16 code units hold. Headerless tables depend on documented positions. Decimal commas are decimal separators. Equivalent entities with distinct spelling can diverge. No general OCR or legal interpretation. Do not treat these correlated engineering results as evidence of blind performance.

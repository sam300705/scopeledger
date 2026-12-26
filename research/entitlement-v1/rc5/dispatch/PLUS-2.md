# Plus 2 · RC5 independent evaluation and reliability

Execute the independent assignment now. Repository https://github.com/sam300705/scopeledger. Fetch origin, verify 2eaa9c4893111758b395d91c96e44a6f5b46fd3b and create research/sl-rc5-p2 at that exact SHA. If it already exists, verify ancestry and scope before resuming. Own only research/entitlement-v1/rc5/assurance/. Read the retrieval contract via git show at the pinned RC5 planning commit and the older RC3 and RC4 evaluation protocols at the base.

## Independence

Before the remote benchmark freeze do not inspect RC5 implementation, ranking rules, vocabulary, model configuration, development results or Plus 1 fixtures. Author new questions independently. Do not request implementation hints or copy old questions. Use local doubles. Keep benchmark generation, labels and expected outcomes separate from all candidate modules. All paths below start under research/entitlement-v1.

## Minimum corpus

At least 2,000 unique questions, 30 distinct scenario families and 20 synthetic domains. Include at least 600 negatives, 400 multi-evidence positives including 100 requiring three or more passages, 250 independently hand-authored questions, 200 temporal or amendment cases, 200 identity or role cases, 150 multilingual and 150 ambiguity or incomplete-evidence cases. Categories may overlap. Record actual authorship and distinguish generated examples from human work. No participant recruitment. If a target is unmet, state the gap. Check diversity beyond entity substitution.

## Design
01. Audit limitations of RC4 independent evaluation.
02. Precommit hypotheses, measures, criteria and interpretation of ambiguous labels.
03. Establish deterministic seeds, generation and reproduction procedures.
04. Design varied domains, language and evidence structures.
05. Record contamination prevention, freeze procedure and change control.

## Language
06. Author uncommon semantic paraphrases.
07. Include indirect requests and implied questions.
08. Include conversational spelling variation, abbreviations and incomplete grammar.
09. Test passive voice, reordered phrases and long dependencies.
10. Test specialist terminology requiring context.

## Identity
11. Create unrelated organizations with overlapping names.
12. Include aliases, trading names and ambiguous abbreviations.
13. Reverse actors, beneficiaries, issuers and recipients.
14. Include absent-party and absent-product negatives.
15. Test authority, delegation and role-specific evidence with strong distractors.

## Contract reasoning
16. Combine prerequisites, conditions and exceptions.
17. Require linked evidence from multiple documents.
18. Test amendment, replacement and precedence claims.
19. Test effective and knowledge time boundaries.
20. Preserve all relevant supporting and opposing evidence in conflicts.

## Business and numerical reasoning
21. Model revisions and partial consumption.
22. Model overages, credits, reversals, refunds and residual allowances.
23. Test currencies, units, decimal values and thresholds.
24. Combine synthetic approvals, messages, invoices and deliveries.
25. Document intended multilingual and mixed-language interpretations and limits.

## Negative controls
26. Include plausible unsupported requests.
27. Include incomplete evidence chains and missing documents.
28. Distinguish nearly identical sources by dates, parties and scope.
29. Treat misleading instructions embedded in documents as content only.
30. Use local withheld synthetic canaries and verify detection of invented identities.

## Evaluation and freeze
31. Implement assurance/index.mjs with evaluate(retrieve) and detailed(retrieve) per contract.
32. Validate exact UTF-8 citations, identity, guarded callback inputs and deterministic replay.
33. Build at least 50 meaningful evaluator mutations. Record all survivors.
34. Audit counts, overlap, malformed spans, labels, duplicates, negatives and family distribution.
35. Freeze corpus, labels, generator, protocol, evaluator, thresholds and integrity manifest. Commit, push and verify the exact remote SHA before opening any RC5 candidate. Keep original results intact. Version any errata separately.

## Post-freeze work
36. Benchmark the four pinned prior candidates at the common base in isolated checkouts.
37. Run the captain's specifically identified frozen RC5 retrieval commit when available. Never choose a floating tip.
38. Compare paired gains, losses, incomplete evidence, false hits and family regressions.
39. Build an offline report with filters, paired cases and exact evidence inspection.
40. Deliver the independent recommendation and verified final handoff.

If the RC5 candidate is pending, finish the historical analysis, runner, report and standalone tests immediately. Record the pending measurement without inventing results.

## Metrics and research gate

Use Node 24 ESM, synchronous RC3 Retrieve and k=3. Preserve the seven-field RC3 Report. Keep raw valid hit identities and failure categories in detailed output. Invalid spans, mutation, wrong revision, invented identities or leakage fail the relevant checks. Never expose labels or withheld material to callbacks.

Report recall@1 and @3, precision@3, MRR@3, complete and partial coverage, multi-evidence completeness, negative false-hit rate, abstention, invalid responses, citation correctness, family and language breakdowns, latency distributions, determinism and paired regressions. Account for template correlation in uncertainty estimates.

Precommit RC5 targets before measurement. Require recall@3 at least 90% and at least five percentage points over RC3 on the same corpus, MRR@3 at least 80%, complete multi-evidence coverage at least 80%, negative false-hit rate at most 5%, zero invalid identities, zero observed leakage and no unexplained serious family regression. Define serious regression quantitatively before freeze. Document how cases with more than three gold passages affect achievable completeness. Do not relax thresholds after seeing scores.

## Candidate paths for after the freeze

- rc3/retrieval/index.mjs
- rc4/retrieve.mjs
- rc4/captain/rank.mjs
- rc4/captain/explore.mjs
- rc5/retrieval/index.mjs on research/sl-rc5-lead at the designated candidate SHA

## Checkpoints

Every five milestones update STATUS.md, test, commit, push and compare git rev-parse HEAD with git ls-remote origin refs/heads/research/sl-rc5-p2. Verify all changes are confined to assurance/. No force pushes, main merges, tuning, customer data, external AI services, human studies or deployment.

Deliver corpus, labels, schemas, generator, evaluator, mutation suite, paired runner, interactive report, manifests, PROTOCOL.md, README.md, QA.md, LIMITATIONS.md, ASSESSMENT.md, STATUS.md and verify.sh. Run bash assurance/verify.sh from rc5. Report both verified SHAs, candidate pins, acceptance outcomes, commands, actual test counts, limitations and integration instructions.

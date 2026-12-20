# ScopeLedger AI · Oral defense rehearsal

## Purpose

**1. Who is the intended reviewer?** An agency teammate authorized to interpret the governing agreement.

**2. What decision starts the workflow?** Whether a requested change is covered by agreed obligations.

**3. Why preserve the request verbatim?** A paraphrase can lose a quantity or exception.

**4. What makes SMS a useful example?** Tracking can be included while one delivery channel is excluded.

**5. Why separate classification from quotation?** A contractual finding cannot set an agreed price.

**6. What does a client approve?** A particular issued version with its commercial terms.

**7. Is approval a legal signature?** The application records a decision. Legal effect requires separate assessment.

**8. What is the cost of a false exclusion?** The agency may quote extra for work already owed.

**9. What is the cost of a false inclusion?** The agency may commit unpriced effort.

**10. What was the scientific question?** Whether higher evidence coverage translated to better decisions here.


## Data

**11. What corpus was evaluated?** ScopeChangeBench 0.1.0.

**12. How many requests exist?** Ten agreements times five gives fifty.

**13. How many clauses per agreement?** Six.

**14. What is the split unit?** A contract family.

**15. Which families fit the reranker?** Store, dispatch and learning.

**16. Which families support development?** Appointments, reporting and support.

**17. Which families were tested?** Identity, property, inventory and publishing.

**18. Why avoid random request splitting?** Repeated terms could leak across splits.

**19. What protects data identity?** A SHA-256 digest checked against the frozen manifest.

**20. Does a digest validate annotations?** It detects byte changes. Independent review addresses label quality.


## Labels

**21. What establishes inclusion?** Evidence that a promise covers the requested work.

**22. What establishes exclusion?** An explicit exclusion or a documented exceeded limit.

**23. What is partial coverage?** A request combines covered and uncovered components.

**24. What is ambiguity?** Evidence leaves competing interpretations unresolved.

**25. What is insufficient evidence?** The record lacks support for a determination.

**26. Why does silence matter?** An omitted feature might be covered by another provision.

**27. Were items automatically segmented in this comparison?** The benchmark supplied the boundaries.

**28. How were categories obtained?** The fixture approximated them with textual rules.

**29. Were labels independently adjudicated?** No independent adjudication is documented for this pilot.

**30. Why preserve disagreement?** It reveals uncertainty a consensus label can hide.


## Ranking

**31. What is the retrieval unit?** A clause in the selected agreement.

**32. What does E0 count?** Unique overlapping tokens.

**33. What does BM25 reward?** Informative shared terms with frequency saturation and length normalization.

**34. Why try dense search?** Paraphrases may share few surface words.

**35. Which encoder was used?** Xenova/all-MiniLM-L6-v2, version afdb6f1a.

**36. What similarity ranks dense hits?** Cosine similarity.

**37. How does fusion combine hits?** It sums reciprocal shifted ranks for each candidate.

**38. Why use ranks?** Lexical and dense scores use different scales.

**39. What can reranking miss?** Any term excluded from its input candidates.

**40. Why restrict search to one agreement?** Another client's clause cannot support this decision.


## Comparison

**41. What does M0 see?** All six terms with no semantic signal.

**42. How does M1 select terms?** BM25 supplies up to three candidates per item.

**43. What changes in M2?** Dense candidates and semantic scores enter the rules.

**44. What does M3 add?** Lexical and semantic lists are fused.

**45. What is M4?** A logistic reranker over fusion candidates.

**46. How many training examples fitted M4?** Thirty-seven candidate examples.

**47. Was the encoder fine-tuned?** The runner uses fixed quantized weights.

**48. How are item findings combined?** The domain overall function maps item labels to one request label.

**49. Why avoid a causal claim for M1 versus M3?** Both candidate selection and semantic signals change.

**50. Did the study test a generative model?** These five arms contain no generative inference.


## Metrics

**51. How is recall at three computed?** Average each positive request's fraction of gold IDs in the first three.

**52. How many cases enter retrieval recall?** Sixteen with gold evidence.

**53. Where do the other four go?** A separate check measures empty results.

**54. What is reciprocal rank?** One divided by first relevant position, zero for a miss.

**55. What does nDCG add?** Discounted credit for multiple relevant ranks relative to ideal ordering.

**56. What is accuracy?** Correct request labels divided by all test requests.

**57. What is class precision?** True positives divided by predictions of that class.

**58. What is class recall?** True positives divided by actual instances of that class.

**59. What is F1?** The harmonic mean of precision and recall with zero for no hits.

**60. Why macro-average?** Each class contributes equally to the mean.


## Findings

**61. What was M1 retrieval recall?** 0.6250.

**62. What was M2 retrieval recall?** 0.9375.

**63. What was the M3 gain over M2?** 6.25 percentage points of Recall@3.

**64. What was M3 accuracy?** Eleven of twenty or 55 percent.

**65. What was M3 macro-F1?** Approximately 0.5346.

**66. How many inclusions were recognized?** One of four.

**67. Which inclusions were missed?** Property-1, inventory-1 and publishing-1.

**68. How many mixed requests were correct?** One of four.

**69. How often was fusion silent without evidence?** Three of four cases.

**70. Did reranking improve macro-F1?** M4 tied M3 on this split.


## Interpretation

**71. How many references did M3 cite correctly?** Fourteen of sixteen cited references.

**72. How many gold references did it miss?** Ten of twenty-four.

**73. Why is citation precision different from retrieval recall?** Citations are selected findings from item queries.

**74. Why does another report show 0.8235 precision?** The separate classification runner allows six candidates per item versus three.

**75. Can perfect citation precision coexist with omissions?** M1 achieved it with only 0.2083 citation recall.

**76. What label absorbed the three missed inclusions?** Insufficient evidence.

**77. What happened to identity-3?** A mixed request became ambiguous.

**78. How sensitive is class recall?** One case shifts it by 25 percentage points.

**79. Does a tie prove equivalence?** No. Small samples can mask differences.

**80. What should be inspected before blaming classification?** The actual clause IDs returned per item.


## Controls

**81. Why review a baseline?** Extraction can omit or misread a term.

**82. Why retain its version?** An amendment must not silently rewrite an earlier decision.

**83. Which evidence attributes aid verification?** Source file, anchor, quotation and governing version.

**84. What happens when the provider is unavailable?** A reviewer can submit a manual finding.

**85. Who approves a recommendation internally?** A user with review authority.

**86. How is identity separation tested?** Independent sessions include a different account with the same email.

**87. How is a duplicate decision tested?** Two competing submissions must produce one success and one conflict.

**88. What does local route testing substitute?** Hosting transport and D1 access are simulated against SQLite.

**89. Does the test establish hosted availability?** Hosted authentication and storage need separate verification.

**90. Why use fictional inputs?** No customer permissions are needed for this synthetic exercise.


## Next study

**91. Why call this exploratory?** The test split had already been inspected.

**92. What should be frozen next?** New families, annotation guidance, model settings and metrics.

**93. Who should annotate?** Two independent reviewers before adjudication.

**94. How could agreement be reported?** Raw agreement, Cohen's kappa and the disagreement table.

**95. What is a useful next ablation?** Hold candidates fixed and vary entailment inference.

**96. How should segmentation be evaluated?** Compare supplied items with automatic boundaries on identical requests.

**97. Which unit should be resampled?** Whole families to preserve within-contract dependencies.

**98. What would demonstrate business value?** Consented baseline and follow-up decision times with denominators.

**99. What evidence is missing for adoption?** Participant outcomes and reasons for refusal or withdrawal.

**100. What is the central takeaway?** Evidence coverage alone cannot justify automatic commercial decisions.

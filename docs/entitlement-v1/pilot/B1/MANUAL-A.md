# Authority check · A only

For each material act, use EVIDENCE.csv to record the following checks.

- [ ] Confirm access before retrieval. Record UTC effective cutoff T and knowledge cutoff K. Use only records known by K and acts effective by T.
- [ ] Match tenant, client, project, baseline, obligation, service, period, target, revision, unit and currency. Verify source ID, revision, issuer and digest. Quote operative text and exceptions using zero-based UTF-8 byte ranges [start,end).
- [ ] Bind the act to the actor and represented party. Independently verify power for this action under the controlling terms.
- [ ] Trace each delegation to its root. Check authority at issuance, depth, scope, validity at use, withdrawal, notice and survival.
- [ ] Check required form, co-signatures, conditions, amount, limit basis and inclusive or exclusive boundaries. Keep paths separate.
- [ ] Confirm inventory completeness. Record adverse evidence, amendments, revision continuity, precedence and missing facts.
- [ ] Record decision and reason. Permit only a complete valid path without unresolved material opposition. Deny only for a controlling bar or proven exclusion of every route. Otherwise mark unknown and ask one actionable question for the first decisive missing fact.

Withhold all derived amounts unless every material act is permitted and history is complete.

# Manual balance check

1. Start accounting only after verified permission for every material act and complete history for this scope, T and K. Never infer authority. Use UTC day-end (23:59:59.999Z). Include events effective by T and recorded by K, evidence known by K.
2. Match tenant, client, project, obligation, service, period, revision continuity, counting rule, unit and currency. Cite both evidence sides. Require positive safe integers for demand and units except signed nonzero amendments.
3. Match event IDs and scoped idempotency keys. Count identical retries once. Stop on changed payloads, inconsistent IDs or overlapping work. Order by effective time, dependencies and trusted sequence. Never guess competing order.
4. Start at zero. Apply one grant and authorized amendments to granted G. Reserve from available into held H. Consume available into consumed C. Release held units to available. Convert held to consumed atomically. Reverse direct consumption to available. Check original targets and track residuals. Stop on missing targets or cycles. Bound successive partial corrections by remaining units.
5. After each row check available A=G−H−C and G=A+H+C. Require nonnegative safe integers throughout. Never clamp.
6. On conflict stop, suppress all derived amounts (NULL), clarify with one question. Refuse controlling denial. Otherwise report covered=min(A,demand) and excessForReview=demand−covered. Verify both sum to demand. Zero is measured. NA means unknown.

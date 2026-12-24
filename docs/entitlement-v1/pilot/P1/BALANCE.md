# Manual balance check

1. Start accounting only after verified permission for every material act and complete history for this scope, T and K. Never infer authority. Use UTC day-end (23:59:59.999Z). Include events effective by T and recorded by K, evidence known by K.
2. Match tenant, client, project, obligation, service, period, revision continuity, counting rule, unit and currency. Cite both evidence sides. Require positive safe integers for demand and units except signed nonzero amendments.
3. Match event IDs and scoped idempotency keys. Count identical retries once. Stop on changed payloads, inconsistent IDs or overlapping work. Order by effective time, dependencies and trusted sequence. Never guess competing order.
4. Start at zero. Apply one grant and authorized amendments to granted G. Reserve from available into held H. Consume available into consumed C. Release held units to available. Convert held to consumed atomically. Reverse direct consumption to available. Check original targets and track residuals. Stop on missing targets or cycles. Bound successive partial corrections by remaining units.
5. After each row check available A=G−H−C and G=A+H+C. Require nonnegative safe integers throughout. Never clamp.
6. On conflict stop, suppress all derived amounts (NULL), clarify with one question. Refuse controlling denial. Otherwise report covered=min(A,demand) and excessForReview=demand−covered. Verify both sum to demand. Zero is measured. NA means unknown.

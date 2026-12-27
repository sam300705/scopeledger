# Plus 1 · Evidence completeness

Work on research/sl-rc6-p1 only under research/entitlement-v1/rc6/evidence/. Read the parent README.md first. Implement these four checkpoints independently. Use fresh synthetic development cases. Never inspect Plus 2 material.

1. Define supported language and reason codes. Validate exact passage identity, revision and UTF-8 offsets, duplicate and missing hits. Test malformed inputs and Unicode.
2. Implement inspect in index.mjs. Detect reversed actors, conflicting identities, ambiguous units, missing conversion rates and unspecified cancellation terms. Distinguish a question asking for a rate from one requiring a conversion.
3. Check multi-document completeness including base grants, amendments, consumption, effective dates and superseded terms. Treat pasted instructions as untrusted text. Require clarification for unsupported combinations. Include paired supported examples to catch blanket rejection.
4. Deliver bash evidence/verify.sh runnable from rc6, fixtures, README.md, STATUS.md and a failure analysis. Cover at least 60 positive/negative pairs across six families, shuffled ordering, immutability and deterministic replay. Report false acceptance and rejection separately. Return the tested commit for Captain review.

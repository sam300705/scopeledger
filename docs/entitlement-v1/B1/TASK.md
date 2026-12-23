# B1 • Architecture and integration

Read docs/GOAL-15A-STABILITY-REPORT.md, docs/research-v2/READ-ONLY-PREVIEW.md, features/entitlements/preview.ts, experiments/entitlements.mjs, research/linked/links.mjs and db/schema.ts. Verify current refs and distinguish prior test reports from checks run today. Check availability of c14dee6 without guessing its contents.

Deliver exactly these documents in B1/ during stage one.

- BASELINE.md — branch ancestry, observed mechanisms with file and line references, four largest risks, protected boundaries and reproducible commands. Verify linked hashes from the root with sha256sum -c for FROZEN, G13 and G14 under research/linked. Distinguish blocked checks.
- CONTRACT-DRAFT.md — proposed types as fenced examples, schema version, invariants, dependency direction, visibility, authority, completeness, conflict precedence, stable ordering, evidence ranges, result semantics and reason codes. Map responsibilities to each seat. Show a permitted packet and an otherwise identical ambiguous variant with expected traces. Use only public development examples.
- DECISIONS.md — pending decisions, owner, alternatives, evidence required, proposed go/stop criteria, rollback and integration checklist. State who freezes policy and who retains independent labels.

Do not implement the schema yet. Verify that a late record cannot leak into earlier explanations, denied or unknown authority cannot produce excess quantities and app code has no new dependency. Flag conflicting requirements rather than inventing a default. After all four handoffs use the separate assembly prompt.

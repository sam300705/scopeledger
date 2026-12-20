# Reconstructed V2 | Architecture and provisional delivery plan

Phase 1 at b3ac396 already supplies read-only revision previews. Preserve React, Workers, D1, Drizzle and the existing commercial records. Keep authoritative records on the server. Never pass confidential terms to a model without authorization.

```mermaid
flowchart LR
 UI[Reviewer] --> API[Scoped Worker]
 API --> DB[(Pinned evidence and history)]
 DB --> V[Pure verifier]
 V --> UI
 UI --> H[Human review]
 H --> P[Versioned proposal]
 P --> C[Client decision]
```

```mermaid
flowchart LR
 A[March 1 amendment effective] --> B[March 5 original decision]
 B --> C[March 10 amendment recorded]
 C --> D[Recompute March 5 with new knowledge]
 D --> E[Show delta and retain original]
```

```mermaid
sequenceDiagram
 Reviewer->>Worker: Demand and two cutoffs
 Worker->>Worker: Check role and pinned evidence
 Worker-->>Reviewer: Unknown or reviewed allocation
 Reviewer->>Client: Explicitly issue reviewed proposal
 Client-->>Reviewer: Decision on that version
 Reviewer->>Ledger: Separately record delivery and invoice
 Reviewer->>Ledger: Reconcile confirmed receipts
```

Assume one student, four engineering days per week. External participants cannot be scheduled by assumption.

| Weeks | Days | Deliverable and gate |
|---|---:|---|
| 1–2 | 8 | Reproduce March fixture and design scope coverage review. Prepare fictional annotation sheets. Inventory gaps before migration. |
| 3–4 | 8 | Compare spreadsheet and deterministic preview on matched examples. Validate definition of a round and both cutoffs. |
| 5–6 | 8 | Freeze evaluation protocol, mock trusted history adapter and counterevidence panel. Six-week fallback ends with a reproducible offline demo. |
| 7–8 | 8 | Only after approval and feasibility evidence, test additive reviewed history storage and scoped reads in disposable D1. Otherwise extend offline tests. |
| 9–10 | 8 | Verify replay, conflict handling and historical comparison. Keep writes disabled unless atomicity and separate authorization are demonstrated. |
| 11–12 | 8 | Evaluate held-out families if available, report limitations, rehearse and export redacted fictional evidence. |

No paid API is needed for the local path. For optional hosted evaluation cap calls and price them before authorization. Compare local MiniLM plus rules with a reranker and NLI only on development data. Measure model size, peak memory, cold start, licensing, latency and abstention on the actual laptop. Keep heavy inference outside Workers until compatibility is demonstrated. Defer graphs, forecasting, automatic negotiation and new payment integrations.

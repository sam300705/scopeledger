# ScopeLedger AI · target design

Know what was agreed. Identify what changed. Protect the value of your work.

The diagram describes proposed boundaries. Today only the agency pilot and local database workflow have been exercised.

```mermaid
flowchart LR
 Agency --> Session --> Worker
 Client --> Portal --> ClientSession --> Worker
 Worker --> Policy --> Domain
 Domain --> D1
 Domain --> Quarantine
 D1 --> Outbox --> Queue --> Extractor
 Quarantine --> Extractor --> Review --> D1
 D1 --> Published --> Indexes
 Indexes --> Retrieval --> EvidenceCheck
 D1 --> EvidenceCheck --> Recommendation --> Human
 Human --> Domain
 Outbox --> Mail
```

Keep features under features/ by business operation. Thin API handlers parse and authorize, services enforce transitions, repositories bind tenant keys. Only the service can commit a decision. A batch writes the record, event and outbox intent. A reconciler retries pending intents with unique operation keys, checks current authorization and version, and dead-letters exhausted work. Persist private source bytes by content version. Quarantine until type, size, decompression, scan and extraction checks pass. Isolate parsers requiring native code. Preserve original text and page coordinates or section/paragraph offsets. Require reviewer verification before publication.

## Screens and journeys

Agency sign-in → organization switcher → client and project → Contracts upload and processing → verify highlighted clauses → compare amendments and publish. Today links outstanding reviews, ambiguous items, open quotes, exposure and recent evidence. Requests keeps the original alongside editable items. Scope Intelligence places items, cited source and recommendation with uncertainty and correction side by side. On mobile use sequential tabs with retained selection. Provide a manual decision when providers fail. Proposals previews the exact client copy before issue. Approvals opens a separate mobile view with terms, expiry, version and accept/decline/revise actions. Commercial separates quotes, delivery, invoices and receipts by currency. Evidence links events to immutable versions. Settings manages members, retention and exports. Add Integrations only with a working connector.

Use 8px spacing, text with status color, visible focus, keyboard return, reduced motion, live progress, retained input on failure and explicit partial extraction warnings. No synthetic data outside labelled sample organizations.

## Phase 5 · Scope analysis

The change detail panel combines browser MiniLM with server BM25 and rank fusion. Server-side evidence verification precedes local rules or optional private inference. See [scope analysis](SCOPE_ANALYSIS.md).

# Scope analysis

Open **Analyze scope** from a change request. Check the suggested split and edit the list to contain one action per line (up to ten). Keep quantities, deadlines, integrations and conditions with the work they qualify. The English parser recognizes a limited set of patterns.

Owners, editors and reviewers can request analysis. Owners and reviewers can also start manual review, including when no baseline was linked. Viewers can inspect history. Manual runs use insufficient evidence as a placeholder until the reviewer selects each label.

The server ranks reviewed terms from the published version linked at request creation. It fuses keyword results with optional browser MiniLM scores, then checks the top six candidates per item against persisted evidence. Scores are client supplied and advisory. The interface reports keyword fallback. Review the original text and location before deciding.

Local rules use term overlap, category, exclusions and comparable numeric limits. Conflicts or uncertain conditions can produce ambiguity. Silence yields insufficient evidence. Across items ambiguity takes precedence, then insufficient evidence. Mixed inclusion and exclusion yield partial coverage. No calibrated probability is available.

Confirm or correct each result and record a reason. Choose ambiguous or insufficient evidence to defer a decision and optionally request clarification. This records the need for follow-up internally. A new analysis preserves prior results and reviews. No decision grants commercial authorization.

## Optional model service

A private SCOPE_CLASSIFIER Worker binding receives POST /classify with version scope-v1 and input entries containing item and clauses (id, category, text). Return model and one ordered result per item containing classification, support and conflict ID arrays, question and missing strings. See features/analysis/provider.ts for validation. The service supplies its own inference implementation. Quotations always come from storage.

The adapter requests a 12-second timeout and reserves hourly capacity before contacting the service. Enforce spending and concurrency limits at the provider before activation. Errors require explicit retry or a local or manual choice. No hosted service was configured. The fixture verifies the protocol only. Citation checks establish provenance, while human review determines whether the cited terms justify the conclusion.

## Rolling inference reservations

Migration 0009 imports earlier provider runs into an hourly usage ledger. Each provider attempt reserves capacity in one conditional insert. Failed and cancelled attempts count. A live reservation blocks another call for the same change sequence for 60 seconds. Three failures in one minute pause that organization until the rolling failure count drops. Automatic retries are disabled to avoid duplicate charges. Explicit retries still require capacity. Cancellation signals the private service, but a completed downstream action may still be recorded or billed.

Example Worker string variables use CLASSIFIER_HOURLY_LIMIT=30, CLASSIFIER_USER_LIMIT=15, CLASSIFIER_OFFLINE=false, CLASSIFIER_BUDGET_MICROS=0 and CLASSIFIER_CALL_MICROS=0. Zero monetary limits support free services only. Positive hourly budgets require a positive per-call ceiling. Units are millionths of a US dollar. Each binding request includes Idempotency-Key and X-Max-Cost-Micros. The private service must enforce the ceiling before spending. No paid service is authorized. Optional usage fields input_tokens, output_tokens and cost_micros are integers. When cost is unknown the full reservation counts for the hour. Invalid settings disable provider selection. Local and manual workflows remain independent.

The item editor proposes splits for simple lists and explicit actions. Qualifiers such as unless and without keep related actions together for human review. Language hints are heuristic. Each new result stores the original request, confirmed lines, per-item quantities, matching contractual limits, evidence IDs, questions and missing information. An additional quantity describes the requested increment. The application cannot infer remaining allowance from a cap alone. Guidance is advisory and never changes fees or approvals.

# Scope analysis

Open **Analyze scope** from a change request. Check the suggested split and edit the list to contain one action per line (up to ten). Keep quantities, deadlines, integrations and conditions with the work they qualify. The English parser recognizes a limited set of patterns.

Owners, editors and reviewers can request analysis. Owners and reviewers can also start manual review, including when no baseline was linked. Viewers can inspect history. Manual runs use insufficient evidence as a placeholder until the reviewer selects each label.

The server ranks reviewed terms from the published version linked at request creation. It fuses keyword results with optional browser MiniLM scores, then checks the top six candidates per item against persisted evidence. Scores are client supplied and advisory. The interface reports keyword fallback. Review the original text and location before deciding.

Local rules use term overlap, category, exclusions and comparable numeric limits. Conflicts or uncertain conditions can produce ambiguity. Silence yields insufficient evidence. Across items ambiguity takes precedence, then insufficient evidence. Mixed inclusion and exclusion yield partial coverage. No calibrated probability is available.

Confirm or correct each result and record a reason. Choose ambiguous or insufficient evidence to defer a decision and optionally request clarification. This records the need for follow-up internally. A new analysis preserves prior results and reviews. No decision grants commercial authorization.

## Optional model service

A private SCOPE_CLASSIFIER Worker binding receives POST /classify with version scope-v1 and input entries containing item and clauses (id, category, text). Return model and one ordered result per item containing classification, support and conflict ID arrays, question and missing strings. See features/analysis/provider.ts for validation. The service supplies its own inference implementation. Quotations always come from storage.

The adapter requests a 12-second timeout and checks for 30 saved provider runs per organization over the previous hour. Concurrent and failed requests can exceed this count. Enforce spending and concurrency limits at the provider before activation. Errors require explicit retry or a local or manual choice. No hosted service was configured. The fixture verifies the protocol only. Citation checks establish provenance, while human review determines whether the cited terms justify the conclusion.

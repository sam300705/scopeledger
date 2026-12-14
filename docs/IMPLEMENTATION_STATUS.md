# Implementation status

Phase 0 local audit and design recorded. Separate report comparison pending. Phase 1 starts with event history. Phases 2–10 pending.

## Phase 1 · local foundation

- 1341654 added the authorized history service, safe failure references and shared sample pricing.
- 30f57b8 introduced ActivityLog in both the workspace and request sheet, four-row dashboard history, targeted CI lint and a local browser check.
- 909c34b extracted request summaries with one pass over requests. Project and client maps replace repeated scans. Totals remain independent of filters.
- The hosted provider adapter was taken explicitly from #2 at c8f978f. No PR merge, public identity fallback, production migration or deployment.

### Remaining gates

Resolve overlapping work against #2 before bringing over the overview, project and request APIs. Its overview reads archived_at, approved_amount and other fields absent from 0000. Do not copy those queries into the pilot unchanged. Validate migration order on a disposable restored dataset, compare totals including partial deliveries, then switch the register to paged data with server-side search. Member lists and exports still need bounds. Benchmark representative tenant sizes on staging. The browser check covers activity only.

Phase 2 needs an approved issuer, redirect origin, session storage and recovery policy. Require a separate staging deployment and verified identity mapping before migrating accounts. Provider-specific work and downstream phases remain open.

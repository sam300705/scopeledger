# ScopeLedger RC2 accounting research

Public synthetic experiment for captain review. Node.js 24 with built-in SQLite and Git history including the pre-fix captain commit. No installation needed. From research/entitlement-v1/rc2/accounting run ./verify.sh or ./verify.sh --bench to include the separately timed benchmark. Use a clean checkout and allow disposable directories here. No external database configuration.

Start with [the model](MODEL-V2.md) and [integration proposal](INTEGRATION.md). index.mjs preserves project for RC1. For reviewed history use reconstruct and for view data use explain. Use samples.mjs for local examples. No implicit policy selection.

| Review question | Evidence |
|---|---|
| What changed since RC1? | [Audit](RC1-AUDIT.md), compatibility.mjs |
| How are lots, expiry, corrections and precision handled? | engine.mjs, domain.mjs, accounting.test.mjs |
| Which facts are visible, and when is a snapshot reusable? | history.mjs, history.test.mjs, engine.mjs |
| How do local retries and competing writes behave? | storage.mjs, storage.test.mjs |
| How was correctness checked? | [QA](QA.md), oracle.mjs, properties.mjs, mutation.mjs |
| What scales? | [Measurements](PERFORMANCE.md), benchmark.mjs |
| What remains for the captain? | [Boundaries](LIMITATIONS.md), types.d.ts, [status](STATUS.md) |

# ScopeLedger RC2 synthetic research candidate

Use a full Git checkout with Node 24, TypeScript 5.9, Node types, Python Playwright and /usr/bin/chromium. Put tsc on PATH and set TYPE_ROOTS to the directory containing @types/node (the @types directory). From research/entitlement-v1/rc2 run

```sh
bash check.sh
bash check.sh --full
node dashboard/build.mjs > /tmp/ScopeLedger-RC2.html
```

The full run additionally replays historical Git comparisons, generated accounting histories, Plus 2 reproduction and RC1 acceptance. The gate checks known exceptions exactly. A successful regression run does not imply unanimous benchmark agreement. release/manifest.json pins executable inputs, stored results, case decisions and the offline HTML. Regenerate with node release/manifest.mjs only after reviewing changes.

## Technical review

The API accepts trusted in-process callbacks and synthetic JSON. Access, scope and knowledge cutoffs precede disclosure. V1 uses the original engine. V2 handles clauses and V3 adds party bindings and quorum. Only review outcomes can show balances. Search and suggestions have no authority. Session history requires a separately trusted head and is neither durable nor authenticated. Never serve this dashboard with confidential inputs. All scenarios are embedded.

Advanced accounting runs as a differential check on single-owner examples. Commercial allocation, expiry and currency decisions remain outside the resolver. The glossary overlaps retrieval probes. No external accuracy claim follows.

## Review before promotion

Keep the original duplicate-source case scored as a mismatch. Its separate correction passes. Decide whether a redundant current-revision bridge and a survival instrument effective after delegation can ever be accepted. RC2 requests clarification in all three exploratory cases. The final Plus 1 delivery has passed integration checks. See release/REVIEW.md. The candidate is restricted to synthetic technical review. No human pilot, production use, payments or deployment.

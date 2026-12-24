# B1 pilot operations

Run from docs/entitlement-v1/campaign/B1/pilotops on a clean checkout using Python 3.11+ standard library. The kit is preparation material. No reviewer, identity system, study result or storage authorization is supplied.

## Build and route

```sh
python3 -B ../../../pilot/B1/preflight.py
python3 -B -m unittest -v test_ops
python3 -B build.py --release /tmp/scopeledger-new-kits
(cd /tmp/scopeledger-new-kits && sha256sum -c SHA256SUMS)
```

Choose a fresh output path each run. The public-inputs.json file pins 15 files from e3878ac1b46a8f3f61618572750176cdb1049dbc. The builder checks exact bytes, disallows links and rejects changed public templates before packaging. It does not read private study directories. These hashes detect changes relative to a trusted checkout, not malicious replacement of the program or manifest. Never regenerate them using populated files.

- Owner only: owner.zip contains all 48 operator assignments, instructions, blank forms and the proposed protocol. Open START.md first. For repository-relative references use the source tree. The original single-file command build.py OUTPUT.zip still works.
- Each writer gets only their own writer-X.zip or writer-Y.zip. These are commissioning briefs, not study cases.
- Each independent labeler gets a separate blank expert.zip and the custodian's authorized materials through private channels.
- Both reviewer roles get reviewer.zip plus separately assigned materials only. This ZIP intentionally excludes schedules, internal metrics, role assignment, checklist and keys. Never distribute the master folder.
- Assigning roles, verifying storage permissions, blinding, real capture and consent remain human procedures. Keep all completed forms outside Git. Do not upload responses to development chats.

## Local checks

```sh
python3 -B review.py readiness ../../../pilot/B1/READINESS.csv
python3 -B review.py aggregate aggregate-template.json
```

These public blanks intentionally return HOLD and INCONCLUSIVE respectively, both exit 1. Exit 2 indicates invalid input or usage. Exit 0 indicates a structurally reviewable input, never permission to launch. STOP takes precedence over missing data. The CLI reports only controlled states and names of pending controls. Use private copies with opaque codes, no identities. For verified controls provide owner, evidence-reference and approver codes (letters, digits, underscores or hyphens) and UTC YYYY-MM-DDTHH:MM:SSZ. Pending and blocked controls hold launch. Verification timestamps cannot be in the future or later than launch authorization. Human operators must inspect actual evidence and independence separately.

## Aggregate rules

Use SUMMARY.md for narrative context. The JSON is a minimal structural cross-check for already adjudicated, first-period human outcomes. It cannot establish labels, complete evidence, safety or consent. Use true/false for the first four flags and last flag. Set safety_stop for any incident including repeats. Leave unavailable observations null. Supply counts as integers. Paired is the number of first-period family pairs. The four correctness cells must sum to paired. Only A means checklist alone correct, only B means application-view reviewer alone correct. Missing timing counts paired families with unusable timing. Count the largest single adjudicated failure type across B families, not all errors added together. Count expensive families only when both active times reach 480000 ms. Time eligibility requires prior approval. For no flagged cases the final flag is vacuously true. Never pool repeat sessions. Do not use the analysis penalty as measured time.

A recurring problem or preapproved time threshold can trigger design review. Retain the checklist if it safely solved every flagged case in under 300000 elapsed ms. This cannot coexist with a qualifying time trigger. Do not infer any algorithm approval from a review outcome. Compare against the original codebook and resolve contradictions before deciding.

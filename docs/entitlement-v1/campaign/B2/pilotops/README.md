# B2 pilot operations · operator guide

Public fictional rehearsal only. Keep this entire directory out of both reviewer packages. No live services, participant information, new study cases, hidden answers or commercial decisions. The validator runs on Python 3.11+ with the standard library and the unchanged sibling ../../B1/budget.py. Run commands from this folder with the original directory layout.

## Try the existing public example

```sh
python -B review.py --demo
```

Open the printed 127.0.0.1 address on the same computer. Choose **Run check**. Expect one record and 2,002 source bytes from the public B1/test_views.py Editing vector. Its pin is generated for demonstration only. Reset clears the displayed result after confirmation. Stop the process with Ctrl+C. No files are uploaded. The page fetches only the local result, never a source document. Use an isolated computer since local processes may also contact this unauthenticated loopback port.

## Check disposable public files

1. Read [the format](SPEC.md). Copy the three blank JSON templates into a disposable directory outside Git. Use only small, trusted local files. Verify the authorized tenant, project, contract, service, unit, timezone, source revisions and original UTF-8 excerpts before entering them. Keep history and visible inputs separate. Use packet.utc_end on an ISO calendar date only after verifying UTC.
2. An independent checker freezes the expected visible snapshot from verified originals in fixed order. With its public copy named expected.json, compute the fingerprint using the command below. Put the resulting lowercase digest into the separately held pin with the expected scope. Never regenerate the pin from a disputed submission. If any scope or evidence is uncertain, stop.
3. Run the CLI on public copies. Replace uppercase arguments with paths. A successful check reports visible counts and digests. Exit 1 reports a fixed field or category error, exit 2 indicates incorrect arguments. No tool writes corrected data. Investigate the first mismatch and rerun from trusted originals. Do not truncate or discard contradictory evidence.
4. For matched views use the five-path form. Both candidates must match the same ordered visible history, request, demand and scope. Each has its own frozen presentation pin. The tool calls B1 matched_views on the pair. Check the summary's meaning, source neutrality and completeness independently. The single-view browser check does not perform this comparison.

```sh
python -B -c "import packet as p; print(p.digest(p.load('expected.json')))"
python -B packet.py PIN HISTORY PACKET
python -B packet.py PIN HISTORY PACKET OTHER_PIN OTHER_PACKET
python -B review.py PIN HISTORY PACKET
```

The local page rereads the selected paths on each run. Keep them stable during validation. It shows only counts or a fixed message. Paths, counts and digests are operator material. Never project the page into a session.

## Custody and integration

- Run `python -B custody.py` and use [the independent witness checklist](CUSTODY.md). The operator and witness must separately demonstrate access, revocation and disposal in the intended environment using synthetic records. Obtain owner decisions on [consent and retention](PRIVACY.md).
- B1 verifies the base, branch tip, changed paths and [tests](QA.md). Preserve B1's unchanged This request capture and verify actual UTC configuration. Compare visible records and all metadata with and without a future canary. P1 independently tests lock, load, timing and assignment. Do not feed packet text to screening or session logs.
- Only an independent custodian can sign the private controls. Use B1/pilotops/START.md and the original readiness process. After authorized collection, only disclosure-reviewed SUMMARY.md aggregates go to B1. This kit does not run a human pilot.

## Rollback

Stop the loopback service, close the profile, remove disposable public copies and withdraw the operator kit from assembly. Return to the base B1/budget.py and manual checks. Hold comparisons that depended on disputed results. Preserve incident evidence privately, repeat matched checks and require independent clearance. No schema migration, app changes or branch history rewrite is needed.

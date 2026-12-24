# ScopeLedger · B2 public rehearsal handoff

For B1 integration review only. Keep [operator checks](QA.md), [privacy findings](SECURITY.md), [status](STATUS.md), source fixtures and scripts outside both study arms. Only the blank worksheet assets are candidates for A. B receives none of them. The common response form remains separate.

## Open and print

1. From this directory open index.html locally with review.css and review.js beside it. If file navigation is restricted, run `python -B serve.py`, open the printed loopback URL and stop with Ctrl+C. This serves just those three assets. No internet, account or build is needed.
2. Use public fictional material only. Start blank for each event and reference. Enter UTC cutoffs and evidence manually. Check formats validates supplied UTC strings and byte range syntax only. It cannot determine permission or establish completeness. Keep the frozen authority text and P1 balance aid together for B1's timing rehearsal.
3. Print blank or use browser Print with scripts disabled. Entries are intentionally hidden in print. Disable browser headers and footers. Cancel reset to retain work, confirm to clear. Leaving the page or reloading discards entries with scripts enabled. Never rely on browser recovery or use the worksheet as a submission mechanism.

## Field mapping

All 19 pilot/B2/EVIDENCE.csv names are unchanged HTML control names. Transcribe manually. There is no automatic transfer.

| Group | Pilot columns | Local context only |
|---|---|---|
| Request | event_id, T_utc, K_utc | request_id, project, service, contract, target |
| Actor | actor, represented_party, valid_from_utc_inclusive, valid_until_utc_exclusive, mandate, limits | chain |
| Evidence | source_id, revision, utf8_start_byte_inclusive, utf8_end_byte_exclusive, exact_quote, polarity | issuer, support, adverse |
| Assessment | missing_facts, question, decision, reason | none |

Use source revision in revision. Contract revision is separate. Record supporting and opposing spans separately, including exceptions. Preserve unknown or denied findings with null quantities. Follow pilot/B1/INTEGRATION.md for independent versus inseparable requests. Only pass complete permitted material history at matching scope and cutoffs to P1. Proposed usability improvement for B1 timing review is a visible mobile jump link. The authority checklist wording is unchanged.

## Operator utilities

Run `python -B audit.py` in a checkout containing the base commit, or pass an alternative CSV path to check a copy. It compares parsed fields to Git and labels to the pilot QA table, independently checks the withdrawal boundary and reports B1 assumptions separately. It rejects any changed proof, including an otherwise plausible rewrite. It does not infer contractual meaning from prose.

Run `python -B cite.py` with one public JSON object on stdin per source revision. This example uses byte positions in the decoded JSON text.

```sh
printf '%s\n' '{"source_id":"public","revision":"R1","text":"é H7","references":[{"source_id":"public","revision":"R1","utf8_start_byte_inclusive":3,"utf8_end_byte_exclusive":5,"exact_quote":"H7"}]}' | python -B cite.py
```

Exact UTF-8 matches only. Preserve original line endings with JSON escapes. Never reconstruct original bytes from browser textareas, which may change newlines. A repeated span within one batch fails. The first error exits nonzero. No cross-run registry, digest verification or legal judgment. Use the verified original separately.

## Assembly and rollback

- [ ] B1 compare remote tip and base, verify only campaign/B2 changed, rerun QA. Keep operator tools and answers away from reviewers.
- [ ] Confirm matched neutral views, private access controls and combined timed rehearsal before requesting owner approval. No real trial or authorization is implied.
- [ ] If a check fails, withdraw this candidate, stop the local server, close the isolated profile and return to the frozen pilot/B1/MANUAL-A.md and pilot/B2/EVIDENCE.csv. Keep incident records private. No migrations, deployment, baseline changes or shared history edits are required.

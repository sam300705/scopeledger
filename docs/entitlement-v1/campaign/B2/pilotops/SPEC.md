# Public evidence packet v1

Initial rehearsal format. Three UTF-8 JSON objects, each with version "public-packet/1" and the identical scope below. Exact case-sensitive field sets. No duplicate JSON keys, extra metadata or inferred defaults. Blank files are intentionally incomplete. Use separate disposable copies. A new version and independent review are required for schema changes.

| Object | Other fields | Audience |
|---|---|---|
| pin.blank.json | sha256 | Independent custodian's locked expected snapshot |
| history.blank.json | records | Custodian only, authorized single-scope chronology in fixed source order |
| packet.blank.json | view | Operator candidate for an already filtered display |

Scope has tenant, project, contract, service and unit as opaque identifiers, timezone exactly UTC, cutoff (T) and known (K). IDs including source and revision are 1–64 ASCII letters, digits, dot, underscore or hyphen starting with a letter or digit. Scope applies to every record. Verify project and contract provenance externally before grouping since B1 records have no such columns. Never mix inventories. Demand uses the scoped unit. No unit conversion or determination of contractual power.

## Historical selection

Use canonical YYYY-MM-DDTHH:MM:SS.sssZ strings. For each historical date use 23:59:59.999Z in a verified UTC workspace. Reject offsets or rounding. Keep T and K independent. A record has exactly tenant, source, revision, effective, recorded and text. Tenant must match. Parse dates before use. Keep only recorded <= K and effective <= T inclusively from authorized history. A future record in the candidate fails. Invalid routing metadata stops preparation. Never use a private diagnostic as reviewer output.

Require a nonempty visible list, nonblank UTF-8 text, one visible revision per source ID and exact order. An earlier revision can remain visible while the later one is outside K. Once both qualify, hold for human resolution. Preserve distinct amendment instruments under their own original source IDs. Never pick a winner, rename a duplicate, drop opposing proof or infer completeness from a match.

## B1 compatibility

The view has exactly records, request (nonblank text), demand (integer 1 through 9007199254740991), highlights (array) and summary (string, empty allowed). Each highlight is a six-element JSON array in this order.

```text
[source, revision, start_byte, end_byte, exact_quote, polarity]
```

Polarity is support or oppose. Offsets are integer UTF-8 bytes on the original decoded text, zero based, start inclusive and end exclusive. Require a nonempty in-bounds slice matching the exact quoted bytes. Preserve CRLF, whitespace and combining marks. Split characters cannot equal a valid encoded quote. Reusing a range even with opposite polarity fails. Distinct overlapping spans count in full. Check limits before passing the view to B1/budget.py matched_views.

| Limit per view | Maximum |
|---|---:|
| Visible records | 20 |
| Sum of text bytes | 12000 |
| Highlights | 8 |
| Highlights per polarity | 4 |
| Sum of highlighted bytes | 2000 |
| Summary bytes | 1000 |

The B1 digest covers T, K and ordered records. The additional pin covers the entire expected candidate including scope and display fields using SHA-256 of UTF-8 JSON with sorted keys, no ASCII escaping and compact separators (packet.digest). Hash decoded strings without normalization. Never hash hidden records into a visible digest. Compare the independently frozen pin after validating visible history. Each distinct approved presentation needs its own pin. B1 compares the two views separately. A digest is neither authentication nor evidence that the inventory was complete.

## Disclosure boundary

Show only the assigned neutral request, demand, unit, approved fictional scope, T/K and visible source content and metadata through the frozen display. Highlights and summaries require independent neutrality and provenance review. Keep raw envelopes, internal tenant IDs, pin, history, inaccessible existence hints, operator counts, diagnostics, filenames, private chronology, comments, answer keys, author identity, strata, family mapping, participant identity, other responses and session logs off the display. Use fresh opaque exposure IDs externally. Do not infer safety from schema validation of free text.

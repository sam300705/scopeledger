# RC4 document intelligence

Offline synthetic review only. From research/entitlement-v1/rc4 use Python 3.12.14. The analyzer, report and simple TXT or DOCX integration use the standard library. Full verification also uses locally installed jsonschema 4.26.0 and the frozen RC3 PDF dependency pypdf 6.21.4. No downloads. Run

~~~sh
python3 document/fixtures.py | python3 document/analyze.py
python3 ../rc3/ingestion/fixtures.py pdf | python3 ../rc3/ingestion/ingest.py | python3 document/analyze.py
bash document/verify.sh
~~~

Open [inspection.html](inspection.html) locally for the public Atlas example. Expand a finding to see its evidence. Regenerate with python3 document/report.py. The example models RC3 output with page numbers 1 and 3. The original and canonical hashes in constructed examples use the same synthetic byte string. The three actual RC3 worker journeys exercise real original-byte hashes separately.

## Wire contract

One successful frozen RC3 Document in UTF-8 on stdin, then EOF. No paths or credentials. One JSON response on stdout. See [schema.json](schema.json), Draft 2020-12. Check ok first. INVALID rejects malformed shape, identity, duplicate keys, hash or block inconsistency and RC3 size violations. LIMIT rejects excessive analysis work. A failure has no source fields. Check the exact version rc4.document.1. The source object carries id, revision, rawSha256 and textSha256 for every citation. Match all four to the reviewed inventory before display. The raw hash is passed through after checking syntax. Only textSha256 is recomputable here.

Success always has authority false. The blocks array maps every RC3 block. Findings carry kind, certainty, attributes and citations. Each citation gives zero-based block, original one-based page or null, canonical half-open startByte and endByte and exact quote. Split only on LF within each block. Findings generally cite their complete line for context. Delimited cells retain their own spaces. Joining separators are never part of a cell. A warning affecting the whole file may anchor to its first block.

- sections gives heading title, level and parent index in sections. clauses gives literal number, parent index in clauses and section index. Null means no established parent. Hierarchy is structural, independent of legal applicability.
- references includes clause number and unique target index or null, amendment label, and referenced document plus revision. Missing or duplicate clause numbers produce warnings. Never follow a link automatically.
- proposals includes definition term and meaning, party role and name, effectiveDate literal, and quantity literal and unit. Literal numbers stay strings. Dates require explicit cues and calendar validity.
- tables gives delimitedCell coordinates using zero-based table, row and column. No implicit header semantics. warnings includes possibleContradiction with both citations and basis, repeated margins, layout and ambiguous interpretation notices.
- candidate signifies a matched rule, uncertain signals weaker or ambiguous evidence. These are qualitative flags. No calibrated probabilities or approval states. Array order is deterministic per detector. Sort a copy by citation start for reading order and preserve original indexes.

## Optional simple Word table adapter

Given the original public synthetic DOCX and corresponding RC3 Document, run

~~~sh
python3 document/docx_adapter.py original.docx < extracted.json
~~~

This separate rc4.cells.1 sidecar replays the original through the frozen RC3 CLI and requires equality of the entire extracted document. It then verifies every retained paragraph in traversal order. Each cells entry has table, row, column and citation with the same coordinate conventions. One nonblank paragraph per cell, rectangular grids, no merging or nesting. A rejected mapping returns ok false and UNVERIFIED_LAYOUT. Never use the sidecar on another source. The main CLI does not open originals.

See [QA.md](QA.md), [LIMITATIONS.md](LIMITATIONS.md) and [STATUS.md](STATUS.md).

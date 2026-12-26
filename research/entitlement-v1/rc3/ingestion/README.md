# Offline synthetic ingestion for RC3

Use Linux CPython 3.12.14 and local pypdf 6.21.4. From ingestion/ check the preinstalled copy or install an already provisioned local wheel in a private environment.

~~~sh
python3 -c 'import pypdf; assert pypdf.__version__ == "6.21.4"'
# Alternative with the matching wheel under ignored wheels/
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install --no-index --no-cache-dir --find-links=./wheels -r requirements.txt
~~~

Use strict UTF-8 for TXT, pypdf strict mode for page text, and Python zipfile and XML parsing for a bounded DOCX body subset. No office suite, renderer, OCR, network fetch or macro execution. Hash decoded input before conversion. The captain owns duplicate revision persistence and all review and authority decisions.

From research/entitlement-v1/rc3 run the following commands with the selected Python on PATH.

~~~sh
bash ingestion/verify.sh
python3 ingestion/fixtures.py txt | python3 ingestion/ingest.py
python3 ingestion/fixtures.py pdf | python3 ingestion/ingest.py
python3 ingestion/fixtures.py docx | python3 ingestion/ingest.py
~~~

Each fixture emits a complete Input line. Send one request and close stdin. Read one UTF-8 compact JSON line and check ok even on exit zero. A child parser works entirely in memory. The supervisor reads at most 8 MiB plus a sentinel byte and waits at most 9 seconds for its child. The caller owns stdin delivery and outer process deadlines. The child has 384 MiB address space and 5 CPU seconds. Core dumps and regular file writes are disabled through process limits. A Python audit hook rejects socket and process-launch events. No child output is forwarded on abnormal exit. The supervisor reaps the child on timeout.

The protocol is frozen in ../contracts/. Input has exactly v, id, revision, format and base64. Supply version 1, two 1–64 character ASCII identifiers using letters, digits, underscore or hyphen, and a lowercase format. The payload is canonical padded standard base64. Maximum decoded bytes 5 MiB. Duplicate JSON keys anywhere are invalid. The worker checks canonical bytes before hashing. The same bytes can legitimately recur under different identities. A caller must detect conflicting versions.

Document carries identity, rawSha256, textSha256, text and blocks. Each block identifies its zero-based index, original one-based PDF page or null, exact text and half-open UTF-8 byte interval. Normalize CRLF and CR, preserve surrounding whitespace, omit whitespace-only blocks and join with one LF. Canonical text includes join bytes and has a 1 MiB cap. Block spans exclude those joins. Failures contain only v, ok false and reason. INVALID covers malformed input, LIMIT covers exceeded budgets, UNSUPPORTED covers unsupported types or features and EMPTY covers no retained text.

See QA.md for measurements and LIMITATIONS.md for interpretation. Original bytes, extracted text and citations are synthetic research material only. Never derive authorization, approval or payment from this output.

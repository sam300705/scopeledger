# RC3 audit and review boundaries

Reviewed RC3 ingestion at 9a6ea1f, contracts and release/REVIEW.md. RC3 returns canonical text, identity, two digests and ordered blocks. Its byte ranges omit LF joins. PDF pages may skip blank pages. TXT lines and Word paragraphs both have null pages. Neither the original format nor Word cell coordinates survive. OCR, visual order, headers outside body content, list numbering and original binary coordinates cannot be recovered. Missing pages could be blank. The original digest cannot be recomputed from text.

RC3 technical review recorded negative retrieval hits on 30 of 60 negative queries. Retain human review for all suggestions. This layer never approves evidence, resolves precedence, sets balances or infers supersession. Do not feed these proposals directly into authority or retrieval decisions.

## Implemented recognition limits

Headings use Markdown, selected article or section labels and short uppercase lines. Clause parents use visible dotted numbering within the current section. Lettered lists, implicit hierarchy, wrapped paragraphs and numbering supplied by formatting can be missed. Number-leading prose may resemble a clause. Repeated first and last lines are retained as evidence and omitted from heading and clause detection. This can suppress legitimate repeated headings. Page-number variation is recognized only for selected labels.

Table inference requires at least two consecutive nonblank rows with the same delimiter and width, 2–64 nonempty columns on one page. Adjoining tables may merge. Literal pipes and tabs can be misclassified. Blank lines can disappear during RC3 extraction. No claims about geometry or merged cells. The separate DOCX adapter requires original bytes and assumes a trusted local fixture path.

Rules cover a small vocabulary across several languages. English, Spanish, German, French and Chinese examples test particular cues or units. No translation or general linguistic coverage. Quoted definitions, role labels, revision tokens and ISO effective dates can be missed or misread. Slash dates are flagged. Negative values, currencies, indirect references and number words have no reliable interpretation. Conflict detection compares the first observed explicit date, matching quantity labels and units, or exact opposed Allow/Deny phrases. It ignores applicability, exceptions and changes in scope. A warning can be a false positive. Silence does not establish consistency.

Input is bounded to 16 MiB of JSON and RC3 canonical limits. Local analysis caps are 20,000 nonblank lines, 20,000 findings and 4 MiB of repeated finding evidence. A line over 8,192 code points is retained in blocks with an explicit skipped-line warning. These guardrails do not replace an external process deadline or resource sandbox. The caller should handle transport failures separately. The independent schema is a local proposal. The sidecar and review flags need captain agreement before integration.

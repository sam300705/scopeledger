# Reviewing a scope baseline

1. Open **Evidence vault** and select the project. **Projects & scope → View scope → Open evidence vault** selects it directly. The original project description, budget, hourly rate and due date remain available.
2. As owner or editor, upload a UTF-8 TXT, text PDF or DOCX. Choose agreement, statement of work, proposal, amendment or approved change order. Select a predecessor only when revising an existing file. A second upload with identical bytes reuses the first record in that project, including its filename and type.
3. Open the source. Check the SHA-256 fingerprint and the extracted passages against the original. TXT uses source line numbers, DOCX uses body paragraph numbers and PDF uses page numbers and extracted line order. These are navigation aids. A PDF line may be a fragment of a legal clause.
4. As owner or reviewer, select a category for every passage, or choose Ignore. Suggestions use keywords. Verify deliverables, exclusions, assumptions, dependencies, acceptance criteria, quantity and revision limits, commercial terms and schedule. An incorrect extraction needs a corrected source. Never change the quotation to express an interpretation.
5. For amendments, retained terms carry forward. Select a prior term to replace it with a new passage, or explicitly retire the prior term without replacement. Document precedence in the review notes. Leave the version unpublished if documents conflict or the agreement is unsettled.
6. Set the effective date and save the reviewed draft. Inspect the added, modified, retained and removed terms. Save any edits, check the confirmation and publish. Only one draft may be open per project. Discarding it leaves the source and audit event in the vault. Unsaved selections do not persist across navigation.
7. A published snapshot is read-only through the application. Publish a further amendment to correct it. The current version is the highest published version whose effective date has arrived in UTC. Dates cannot move backwards. A subsequent review builds on the latest published version, including a scheduled one. Document revisions alone never change scope.
8. New requests record the version effective at creation. Open **View linked baseline** in request details to see that version later. Earlier requests without a baseline remain unlinked. The proposal copy retains original project scope and adds the baseline ID when present. Publication does not authorize work, revise money, or sign a contract.

## Processing and access

All organization roles may inspect documents, drafts and original files that passed extraction. There is no external client access. Uploads require owner or editor. Review, publication and draft discard require owner or reviewer. The same person may review and publish. This pilot has no mandatory two-person approval policy.

The server checks organization and project, bounds the upload and saves immutable source bytes and an upload event. It then extracts synchronously. Interrupted processing leaves an uploaded record with a retry action. Successful extraction sets ready. Rejected inputs are quarantined and unavailable for download or review. Status updates and business events share a D1 batch. The content digest supports deduplication and file comparison. It does not prove signatures or independent tamper resistance.

## Pilot limits

- Private application-controlled D1 storage. No R2 binding exists here. Limit 512 KiB per file and 50 sources per project including quarantined files. No large-file fallback or automated cleanup.
- Up to 50 PDF pages, 150 extracted passages and 60,000 characters per source. The same term and character limits apply to a baseline. Textless PDF pages require a checked OCR copy. Scanned regions on mixed pages can be missed. PDF coordinates, visual layout, images and table reconstruction are unavailable.
- DOCX reads word/document.xml only, up to 2 MB expanded and 500 archive entries. It rejects detected tracked edits and selected embedded content. Footnotes, headers, comments and other parts may be absent.
- Use trusted synthetic or approved test documents. Format checks and quarantine do not provide malware scanning. Production requires resource-isolated parsing, scanning, retention and deletion controls, storage quotas, backups and staging tests. Do not open an untrusted original just because text extraction succeeded.
- Optional private OCR is described in DEPLOYMENT_GUIDE.md. Scheduled processing is opt-in as described in DEPLOYMENT_GUIDE.md. Published versions support [local hybrid search](RETRIEVAL.md).

## Reproducing the checks

Apply migrations 0002_evidence_vault and 0003_request_baseline in order after 0001 using the saved local setup. Run node --test tests/integration.cjs. For browser acceptance, start the portable server, select a fresh fictional owner workspace, then run CHROMIUM_PATH=/usr/bin/chromium node --test --test-concurrency=1 tests/activity-browser.cjs tests/contracts-browser.cjs with Playwright installed. The contract test creates a persistent synthetic project, files, versions and a change request in local D1. Never point the test at live data.

Owners can use Remove unused source to delete a local source and its clauses together. DELETE /api/documents requires the project and workspace query parameters and the current id and sha256 in the JSON body. Draft or published baseline references and later revisions prevent removal. Earlier events, including filenames and hashes, remain in the audit trail. This does not purge database backups.

Additional kinds include software requirements and checked OCR text. Suggestions use English patterns for payment terms, warranties, maintenance, integrations, technical constraints, functional requirements, platforms and client obligations. These can overlap. Review the suggested category of each passage. OCR page confidence is supplied by the service and does not estimate contract coverage. No live OCR or scanner was used for local verification.

## Reviewing amendment impact

The version comparison follows explicit replacements and retirements. Highlighted spans run from the first changed word to the last. A changed category can have identical wording. Comparable simple limits show previous and replacement quantities. An explicit USD, GBP, EUR or INR figure may show a difference when each statement has one simple number and the currency matches. Check the billing unit, payment period and tax treatment manually. Changes never alter pricing automatically.

Up to ten possible conflicts appear above the comparison. The English heuristic flags overlapping deliverables and exclusions or differing limits with similar wording. It can miss paraphrases and flag unrelated terms. Verify dates, source links and priority before publishing. No automatic resolution is applied.

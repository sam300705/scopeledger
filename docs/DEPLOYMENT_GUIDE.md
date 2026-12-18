# Local development and release

Use the saved cloud install script for frozen dependencies and local Wrangler D1 migrations. Start pnpm run dev --host 127.0.0.1 from the checkout. Wait for localhost port 5173. Check the root, anonymous workspace denial and portable mock sign-in via /signin-with-chatgpt. Mock login requires loopback. Run the three README checks before review.

Production requires separate authorization. Preserve Sites project identity and DB binding. Use trusted dispatcher only. Verify staging migration inventory, backup restore, tenant checks, role journeys and rollback compatibility before any release. Follow DATA_MODEL recovery order. Never expose the Worker directly.

## Phase 5 · Scope analysis

Apply 0004_scope_analysis.sql after prior migrations. Leave SCOPE_CLASSIFIER unset for local and manual workflows. See [service contract](SCOPE_ANALYSIS.md) before provisioning. Only local D1 was migrated.

## Private document services

Apply migrations through 0007 in sequence. The local D1 pilot accepts up to 524288 bytes. Set DOCUMENT_LIMIT_BYTES to a smaller positive integer to lower the cap. Configure private Worker service bindings only after obtaining approval for processing the uploaded originals. Example Wrangler configuration fragment for a separately provisioned staging environment follows.

```toml
[vars]
DOCUMENT_LIMIT_BYTES = "524288"
DOCUMENT_SCAN_REQUIRED = "true"

[[services]]
binding = "DOCUMENT_SCANNER"
service = "approved-document-scanner"

[[services]]
binding = "DOCUMENT_OCR"
service = "approved-document-ocr"
```

Each service receives a binary POST with X-Content-SHA256 and must independently verify and return the same digest as sha256. The scanner path /scan returns a boolean clean. A negative verdict holds the document. A missing required scanner, malformed response or service error leaves it uploaded and retryable. Set the required flag before enabling production intake. Already extracted files are not rescanned automatically.

When a PDF page has no readable text, the optional /ocr service returns pages in source order with text and numeric confidence from zero to one per page. The count must match the PDF. Check the transcription against the original, including pages with tables and signatures. Service calls use a 15-second timeout signal. No service is provisioned by the application. Verify with approved synthetic originals and confirm a rejected scan, timeout, retry, exact digest, page labels and reviewed baseline before release.

## Scheduled document processing

Apply 0008_document_jobs.sql. Local defaults use D1 and synchronous extraction. To enable object storage, set DOCUMENT_STORAGE to r2 and bind PRIVATE_DOCUMENTS to a dedicated private R2 bucket. Old D1 records remain readable. Set DOCUMENT_BACKGROUND to true for asynchronous intake. Use the same D1, bucket, scanner policy, OCR and scanner bindings for both processes. A mismatch could apply different processing rules during manual retries. The example workers/wrangler.documents.jsonc uses a local database ID and requires a scanner. Supply separate authorized resources before staging.

Use these commands at the repository root to bundle without publishing and run a disposable emulator with a fictional text file. The test disables the scanner only inside that isolated instance.

```sh
pnpm exec wrangler deploy --dry-run --config workers/wrangler.documents.jsonc --outdir "$PWD/outputs/docworker"
node --test tests/document-worker.cjs
```

The scheduled worker runs every two minutes. It claims up to five uploads with three-minute leases, defers failed work with exponential backoff and stops automatic extraction after five attempts. Operators can retry from the vault. Avoid changing bindings while jobs are active. A source remains in D1 until the R2 upload, digest readback and extraction complete. Quarantined originals stay private. Successful offload clears the staged bytes. A failed object deletion leaves a durable cleanup entry. The worker retries up to ten cleanup entries per run.

Use Check storage as an owner to compare project records against the private prefix. Investigate missing originals, malformed clause lists, pending uploads and unlinked objects before taking corrective action. The check lists at most 1,000 objects and reports an error on truncation. It never deletes unexpected objects. Original reads also verify SHA-256. Search indexes are rebuilt locally from reviewed terms, with no persistent remote vector index to repair.

## Independent release runbooks

Use [environment setup](ENVIRONMENT_SETUP.md), [staging](STAGING_SETUP.md), [production](PRODUCTION_SETUP.md), [release evidence](DEPLOYMENT_CHECKLIST.md), [rollback](ROLLBACK_PLAN.md), [backup](BACKUP_RESTORE.md) and [costs](COST_ESTIMATION.md). The incremental migration notes above are historical. Apply the complete numbered chain through 0019 for this revision.

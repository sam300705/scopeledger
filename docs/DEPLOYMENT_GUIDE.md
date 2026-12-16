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

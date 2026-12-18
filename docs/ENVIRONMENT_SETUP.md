# Portable environment

Use Linux, Node ≥22.13 (tested 24.22.3), pnpm 11.25.0, Git and curl. Run from the checkout. Use a new isolated checkout for browser tests. The fixture creates and edits fictional organizations.

```sh
npm install --prefix "$HOME/.scopeledger-tools" pnpm@11.25.0
export PATH="$HOME/.scopeledger-tools/node_modules/.bin:$PATH"
export WRANGLER_SEND_METRICS=false
pnpm install --frozen-lockfile
pnpm exec wrangler d1 migrations apply DB --local --config workers/wrangler.documents.jsonc --persist-to "$PWD/.wrangler/state"
pnpm run dev --host 127.0.0.1
```

Open localhost port 5173, follow Sign in and choose Explore sample data. Portable local sign-in trusts the local fixture. Keep it on loopback. Never forward identity headers through an untrusted proxy. The build uses a separate generated Worker configuration. Leave .openai/hosting.json intact.

## Release profiles

```sh
pnpm run build
node --test tests/release-config.mjs
bash scripts/verify-release.sh
```

Verification writes example configs in ignored outputs, bundles two Workers per target, applies all SQL migrations to disposable emulator state and checks the compiled test Worker on 8794. No deployment. Local and test profiles use D1 originals, synchronous processing, placeholder OIDC, no remote queue or routes. Staging and production examples have deliberately unusable identity settings. Never deploy examples. The configured generator reads exported variables, not a sourced file.

|Input|Purpose|
|---|---|
|RELEASE_TARGET|Exact requested staging or production target|
|APP_ORIGIN|Canonical HTTPS custom domain with no path, port or credentials|
|OIDC_ISSUER, OIDC_CLIENT_ID|Exact provider issuer and client registration, unique for each environment|
|D1_ID|Actual isolated database UUID. Confirm database name scopeledger-TARGET|
|DOCUMENT_SCANNER_SERVICE|Required private scanner service name for both hosted Workers|
|DOCUMENT_OCR_SERVICE|Optional OCR service name on both Workers|
|SCOPE_CLASSIFIER_SERVICE|Optional private classifier binding on web only|
|NOTICE_SERVICE_NAME|Optional private notification transport on jobs only|
|OIDC_CLIENT_SECRET|Confidential OIDC only. Set as a Worker secret outside generated files|

Generated vars use AUTH_MODE=oidc, DOCUMENT_LIMIT_BYTES=524288 and hosted DOCUMENT_STORAGE=r2, DOCUMENT_BACKGROUND=true, DOCUMENT_SCAN_REQUIRED=true. DB is D1, PRIVATE_DOCUMENTS is the private bucket, DOCUMENT_QUEUE triggers jobs. DOCUMENT_SCANNER and optional DOCUMENT_OCR follow [the service contract](DEPLOYMENT_GUIDE.md). CLASSIFIER_OFFLINE=true, CLASSIFIER_USER_LIMIT=15, CLASSIFIER_HOURLY_LIMIT=30, CLASSIFIER_BUDGET_MICROS=0 and CLASSIFIER_CALL_MICROS=0 prevent unapproved inference spending. NOTICE_MODE=preview sends nothing. Binding a service alone does not enable transport or inference. Separate approvals and revised reviewed settings are needed to enable either. No Vectorize service is needed for the current per-baseline local index.

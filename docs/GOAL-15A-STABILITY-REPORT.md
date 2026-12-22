# Goal 15A • Application stability

Started from a636a3cfc306a85ab2f5b04391205bcb1764b911 on feature/scopeledger-ai-foundation. Implementation 2cf72da. Preserved the divergent local c14dee6 research history separately and reused the applicable stability fixes. No new research. Local Linux, Node 24.22.3 and pnpm 11.25.0. Frozen installation passed.

|Check|Checkpoint errors / warnings|Fixed before build|Fixed after build|
|---|---:|---:|---:|
|Package lint|72 / 22|0 / 0|0 / 0|
|Tracked TS, TSX, MJS and CJS|72 / 23|0 / 0|0 / 0|

The two lint views overlap. The extra tracked warning was the ignored authored build/sites-vite-plugin.ts. No generated Worker parsing error on the clean baseline. The original TypeScript check emitted no diagnostics. Final TypeScript and production build passed. Vinext warns that static analysis cannot classify some dynamic routes. Local development also logged client dependency optimization warnings. These are separate from ESLint.

|Failure and source|Repair and verification|
|---|---|
|app/workspace-app.tsx synchronous effect update, internal anchor and unused Wallet|Queue initial load with cleanup, abort superseded reads and guard all response state by serial. Use Next Link and remove unused import. Lint, types, build and workspace navigation passed. No separate race stress test.|
|70 CommonJS import errors in tests and unused bindings|eslint.config.mjs limits require exception to CJS tests, includes authored plugin, excludes generated paths and permits intentional rest omission in projection files. Removed unused callback index in research/annotation/form.mjs and unused import in tests/annotation-store.test.mjs. .github/workflows/ci.yml pins Node and gates full lint at zero warnings.|
|tests/activity-browser.cjs waited 10 seconds for Project created|Demo inserts projects directly. The project API writes the audit event. Initialize sample data if absent, create a unique project via UI, await 201 and refreshed project, verify matching row and exported action, project ID and detail. Keyboard, pagination, narrow layout and holds passed.|
|Sign-in link wait timed out after 12 seconds|Native POST under no-referrer produced null Origin, blocked by Vinext before the handler. Workspace uses same-origin POST with manual redirect and mode-specific navigation. No security header or authentication checks relaxed. Browser checks Origin, 303, return to sign-in and 401 before and after refresh. tests/integration.cjs verifies invalid origins leave OIDC session intact and revoked cookie replay returns 401.|

## Reproduction and results

Use docs/ENVIRONMENT_SETUP.md with disposable local migrations and loopback only. Playwright was supplied externally with system Chromium. An initial browser launch preceded server readiness and failed to connect. After HTTP readiness the original two focused browser tests both reproduced the timeouts. Run the repaired suite against an empty migrated database and an already initialized fictional demo.

```sh
pnpm install --frozen-lockfile
pnpm run lint
git ls-files -z '*.ts' '*.tsx' '*.mjs' '*.cjs' | xargs -0 pnpm exec eslint
pnpm exec tsc --noEmit
node --test tests/integration.cjs tests/restore.cjs tests/annotation-store.test.mjs tests/release-config.mjs
CHROMIUM_PATH=/usr/bin/chromium node --test tests/activity-browser.cjs
pnpm run build
pnpm run lint --max-warnings=0
git ls-files -z '*.ts' '*.tsx' '*.mjs' '*.cjs' | xargs -0 pnpm exec eslint --max-warnings=0
```

71 Node tests passed. Chromium passed 5/5 on fresh and 5/5 on reused data. Total 76 distinct passing tests, 81 successful executions, zero final failures or skips. The earlier 183-test figure covers different suites. No expensive AI benchmarks or full hosted CI run here.

Local stability criteria met. No outstanding reproduced defect in this scope. Hosted Sites identity, live OIDC, production infrastructure and unrelated workflows remain unverified. Portable Sites uses a local sign-in cookie. Server-side session deletion was exercised with the OIDC fixture. No deployment. Suggested next milestone is Research Goal 15 after reconciling existing offline work and obtaining authorization. See handoff/After-Goal-15A.txt.

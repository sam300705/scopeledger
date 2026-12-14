# Local evidence · 14 December 2026

Baseline 6ab8cda, Node 24.22.3 (CI targets 22), pnpm 11.25.0. Frozen install passed twice. node --test tests/integration.cjs passed 20/20 using SQLite and simulated identity. TypeScript --noEmit and pnpm run build passed with Vinext route classification advisory. Local Wrangler applied 0000 then reported no pending migration. Portable dev returned ScopeLedger HTML, anonymous workspace 401 and a workspace array after local mock sign-in. No hosted acceptance implied.

## Foundation branch

- node --test tests/integration.cjs passed 25/25, zero skipped. Added a 505-event tied timestamp fixture with concurrent insertion, tenant and entity isolation, invalid inputs, revoked access, reference-only logging, totals, all 100 role/from/to combinations, rounding and hosted identity normalization.
- pnpm exec eslint features/activity features/requests app/api/events lib/identity.ts and node node_modules/typescript/bin/tsc --noEmit passed. CI lints the feature directories and events handler. Full-repository lint was not run.
- pnpm run build passed. Vinext still reports static route classification limitations.
- CHROMIUM_PATH=/usr/bin/chromium node --test tests/activity-browser.cjs passed 1/1 using environment Playwright and Chromium with a labelled local sample workspace. The script requires Playwright available to Node and the portable dev server. It requests two rows per page from real local D1, moves forward and back by keyboard and checks document width at 390px. Early exploratory attempts acted before hydration. The saved test waits for workspace loading. Browser tooling is not pinned in this repo.

No hosted dispatcher, external client, cloud D1, performance SLA, accessibility audit, backup restore or production rollout verified.

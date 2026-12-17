# Defensive regression evidence

Local checkpoint 8a8bba8 uses Node, SQLite and a loopback Wrangler Worker with isolated temporary state. No live customer records or production identity services were involved.

|Command|Observed result|
|---|---|
|`node --test tests/integration.cjs tests/restore.cjs`|64 passed, 0 failed. Includes general application tests.|
|`pnpm exec eslint lib/server.ts next.config.ts`|Passed for these two files|
|`pnpm exec tsc --noEmit`|Passed|
|`pnpm run build`|Passed with the existing Vinext route classification advisory|
|`node --test tests/local-headers.cjs`|2 passed on the built Worker at loopback port 8794|

The integration suite includes split UTF-8 decoding at the character limit, bounded stream cancellation, JSON media handling, private response defaults, independent sign-in fixtures, role transitions, membership and proposal access, CSV handling, redacted errors, document retention, classifier reservations, concurrent decisions and personal account closure. The restore fixture compares synthetic databases in isolation.

The first built Worker returned the configured page headers on the portal only. After adding explicit page rules, the HTTP check confirmed status 200, referrer, content type, hardware permission and CSP directives on both routes. Reproduce after building with a local Worker in a separate terminal.

```sh
state=$(mktemp -d)
XDG_CONFIG_HOME="$state/config" WRANGLER_SEND_METRICS=false node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js dev --config dist/server/wrangler.json --local --persist-to "$state/state" --ip 127.0.0.1 --port 8794 --inspector-port 0
```

Stop the local Worker after the test. The check does not need a signed-in account. Staging and production response policy, live sign-in, dependency review, ingress limits and object recovery remain separate checks. See [release decisions](SECURITY_AUDIT.md).

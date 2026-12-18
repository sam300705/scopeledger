# Staging rehearsal

Only after authorization, use a separate account or dedicated staging resources, HTTPS zone, registered callback from [independent authentication](PHASE_2_AUTH.md), private scanner and least-privilege deployment identity. Record resource owners and verify D1 UUID against the inventory. Use no customer data. The following resource creation commands are operator instructions only. Do not run them for existing resources.

```sh
pnpm exec wrangler d1 create scopeledger-staging
pnpm exec wrangler r2 bucket create scopeledger-staging-private
pnpm exec wrangler queues create scopeledger-staging-documents
pnpm exec wrangler queues create scopeledger-staging-documents-dead
```

Keep the bucket private with no public domain. Export the nonsecret inputs in [environment setup](ENVIRONMENT_SETUP.md). Verify no production identifiers appear in the plan.

```sh
pnpm run build
node scripts/release-config.mjs staging --configured
d=outputs/staging-configured
pnpm exec wrangler deploy --config "$d/web.json" --dry-run
pnpm exec wrangler deploy --config "$d/jobs.json" --dry-run
```

For an approved release only, verify backup and scanner service first. Apply migrations before starting jobs. Use a public PKCE registration or securely provision the confidential secret before allowing ingress. Restrict the route at the edge during setup.

```sh
pnpm exec wrangler d1 migrations list DB --remote --config "$d/web.json"
pnpm exec wrangler d1 migrations apply DB --remote --config "$d/web.json"
pnpm exec wrangler deploy --config "$d/jobs.json"
pnpm exec wrangler deploy --config "$d/web.json"
```

Never put a secret on a command line. Use the provider secret manager or interactive wrangler secret put OIDC_CLIENT_SECRET with the web configuration if required. Confirm TLS, issuer, audience and ingress. Run [acceptance checks](DEPLOYMENT_CHECKLIST.md) using two fictional tenants and independent identities. Hosted commands have not been executed.

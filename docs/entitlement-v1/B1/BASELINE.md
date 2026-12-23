# Business 1 | ScopeLedger baseline

The planning base is `cc5ad3594a250a887ac328a66af65e3cd5bbc618` on research/sl-dispatch-v1. Its parent is `29853b3e3f2614f7e40ec3795efff7dc54ea59b4` on feature/scopeledger-ai-foundation. The dispatch adds eight documentation files. The application, dependencies and historical experiments are identical to the parent.

## History at verification

| Remote branch | Tip | Unique to branch | Unique to foundation |
|---|---|---:|---:|
| main | 6ab8cda | 0 | 155 |
| hardening/commercial-pilot | 9a7caef | 48 | 156 |
| hardening/production-gap-pass-2 | c8f978f | 134 | 156 |

Only main is an ancestor among these three. Counts overlap across comparisons. Inspect divergent work individually before any later reconciliation. Local revision lookup for c14dee6 failed. No conclusion about its contents or availability elsewhere follows.

## Four risks, in review order

| Risk | Evidence at foundation | Required control |
|---|---|---|
| Unsupported authority | research/linked/links.mjs lines 86–89 uses signed flags for authorization. Line 132 supplies a simulated attestation. | Require scoped, effective delegation independent of document authenticity. No numeric decision under material uncertainty. |
| Incorrect remaining balance | features/entitlements/preview.ts lines 67–80 and research/linked/links.mjs lines 74–89 allow only one adjustment per target. experiments/entitlements.mjs lines 4–20 clamps negative net availability to zero. | Track remaining amounts per target and reject overspend after each atomic event. Distinguish a second lawful release from a retry. |
| Misleading historical explanation | features/entitlements/preview.ts lines 34–66 filters by two dates but sorts ties by ID. docs/research-v2/READ-ONLY-PREVIEW.md lines 7–16 separates real unknown history from the fictional March example. db/schema.ts lines 184–194 stores change entries with sequence and currency. | Require reviewed history at both cutoffs. Keep later records out of every output field and use trusted order for competing events. Do not infer usage completeness from the change ledger. |
| Inflated research claims | docs/GOAL-15A-STABILITY-REPORT.md line 35 reports 71 Node checks and two executions of five browser checks. research/linked/links.mjs line 132 uses simulated inputs. | Separate regression, pilot and blinded study evidence. Count families and disclose assistance. No commercial or external performance claim from these tests. |

## Reproduction from the repository root

With the pinned checkout and installed dependencies, these checks were run for B1 on Node 24.22.3. Fetch the named refs first if the checkout is shallow or missing history.

```bash
git ls-remote --heads origin
for ref in origin/main origin/hardening/commercial-pilot origin/hardening/production-gap-pass-2
do
  git rev-list --left-right --count "$ref"...29853b3
done
git rev-parse --verify 'c14dee6^{commit}'
git diff --stat 29853b3 cc5ad35
sha256sum -c research/linked/FROZEN
sha256sum -c research/linked/G13
sha256sum -c research/linked/G14
node --test tests/entitlements.test.mjs
node_modules/.bin/tsx --test tests/entitlement-preview.test.ts tests/linked-*.test.mjs
```

All three manifests matched (7, 2 and 5 entries respectively). The two test commands passed 3 and 24 tests, with zero failures or skips. The unavailable revision is the only failed lookup. Browser, build, hosted services and independent scoring were outside this B1 run. The new contract remains a proposal. Existing tests do not validate its future implementation.

Keep app, features, db, migrations, packages, CI, historical research, accounts, customer information and commercial actions untouched. For B1 verify only three new Markdown paths under docs/entitlement-v1/B1 against the dispatch SHA before publishing. No new application dependency is required.

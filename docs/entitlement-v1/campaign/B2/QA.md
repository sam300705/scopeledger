# B2 public QA and accessibility report

## Reproduction

In docs/entitlement-v1/campaign/B2 with Python 3.12, installed Python Playwright, system Chromium and pdftotext, run without optimization. Browser assertions require normal Python execution.

```sh
python -B audit.py
python -B -m unittest -v
python -B browser.py
```

Run the cite.py pipe in README.md. Expected output is **1 exact span**. For an isolated replay of the existing suites from repository root on Node 24, use a new temporary directory under B2. Installation needs package registry access only for setup. No application manifest or lockfile change is required.

```sh
d=$(mktemp -d docs/entitlement-v1/campaign/B2/checks.XXXXXXXX)
git archive 3826233892564a6101798b1a1a21a6aac36550ca app features lib tests drizzle research experiments bench next.config.ts | tar -x -C "$d"
(
  cd "$d" || exit 1
  npm install --prefix . --ignore-scripts --no-save --no-audit --no-fund --fetch-retries=1 typescript@5.9.3 zod@3.25.76 @huggingface/tokenizers@0.2.0 onnxruntime-web@1.22.0 fflate@0.8.3 saxes@6.0.0 unpdf@2.2.3 pdf-lib@1.17.1 oauth4webapi@3.8.9 tsx@4.23.15
  node_modules/.bin/tsx --test tests/entitlement-preview.test.ts tests/entitlements.test.mjs tests/linked-graph.test.mjs
  node --test tests/integration.cjs
)
```

Discard only the temporary copy after reviewing results. The test run used a disposable .checks directory with these paths and versions. This targeted installation does not certify a full frozen-lockfile build.

## Results

- Five Python tests passed. Matrix checks include 17 negative mutations. Citation checks cover English, Hindi, accents, decomposed text, emoji, CRLF, whitespace, both split boundaries, empty and out-of-range selections, duplicate spans and JSON keys, wrong revision, source mismatch and incomplete data. Loopback allowlist and no-store checks passed.
- Node 24.22.3 passed 16 unit and graph checks and 66 integration checks. Zero failed or skipped on the final runs. Initially the checkout lacked tokenizers. The first temporary archive omitted experiments, bench and next.config.ts. Restoring the declared test packages and all fixture paths resolved those failures without modifying the suites.
- Chromium 156.0.8078.79 blocked file navigation with ERR_BLOCKED_BY_ADMINISTRATOR. The browser suite supplies the three assets in memory with networking offline and rejects unexpected requests. A separate real loopback smoke run opened the worksheet, requested just those assets and ran Check formats. No external requests or page errors observed. Local and session storage and cookies were empty after reload.
- All 28 controls started blank, labeled and keyboard reachable in order. The 19 pilot fields and checklist text matched. Literal markup stayed in the input. Invalid date and reversed range produced two messages with focus on the first invalid control. Correcting them left disposition blank. Cancel, Escape, confirmed reset and reload passed.
- Layout checks passed at 320, 390, 768, 1024 and 1440 CSS pixels without horizontal overflow. Desktop and phone renders inspected at 1280 and 390. The checklist initially pushed mobile entry below the fold. A visible narrow-screen jump link now focuses the first field. Tab outlines, native labels, fieldset legends, dialog focus, dark text on light backgrounds and a live status region support keyboard and assistive use.
- A4 print yielded three pages with and without JavaScript. All labels survived PDF extraction and the entered canary was absent. Print hides controls, leaving ruled space for handwriting. Physical printers, other browser engines, assistive technology announcements, user timing and formal accessibility conformance remain unverified.

## Independent case review

Reviewed the row texts, pilot/B2/QA.md and pilot/B1/INTEGRATION.md together. No label mismatches. The checks freeze these assumptions without implementing the conditional resolver.

| Cases | Independent check |
|---|---|
| D01–D04 | G covers the direct act. A witness bar and controlling prohibition each settle denial. D03 lacks proof even though attribution exists. |
| D05–D09 | Validity excludes the end. June 12 revocation binds. At fixed T, K moving one second to recording admits X at the act. The later effective withdrawal preserves the earlier act. |
| D10–D13 | B1 exclusivity covers Q and Print but G cannot widen to either. Five is inclusive, six exceeds the sole cap. |
| D14–D18 | Competing caps require priority. A split byte or missing parent cannot prove a path. D17 narrows through G and D. D18 overrides delegation at issuance with no alternative. |
| D19–D22 | Missing revision continuity, incomplete inventory, unverified attribution and disputed integrity each leave uncertainty. |
| D23–D27 | Start equality passes, one second later fails under exclusivity. A explicitly supersedes B. D26 requires the later of stated effect and verified receipt, which remains disputed. D27 leaves alternative paths open. |

B1 must ratify these public assumptions with the owner. Exact matrix instants are boundary fixtures. The pilot uses day-end UTC. No private observations or performance claims.

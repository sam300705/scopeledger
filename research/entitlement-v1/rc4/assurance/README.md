# Independent RC4 retrieval assurance

**Hold replacement.** Both candidates at 0d3195726a860308987b5972bfe428d544df398b were measured after remote freeze 5c955d61bb0981ad75dec290756ac163156dd411. See ASSESSMENT.md for paired changes and report.html for an offline interactive view. Save the HTML locally and open in a browser. Select a family for metrics, filter outcomes, search a question and expand it to see passages and both ranks. A dash represents an absent rank or undefined metric.

From research/entitlement-v1/rc4 with Node 24, Bash and GNU coreutils run

    bash assurance/verify.sh

For the additional offline UI smoke check with Playwright and Chromium installed run

    BROWSER_CHECK=1 bash assurance/verify.sh

No installation or network needed for the standard suite. CHROME can override /usr/bin/chromium. Verification checks both manifests, recreates cases in a temporary subdirectory, audits identities, exercises evaluator controls, repeats both measurements, compares exact result and HTML bytes and runs isolated mutations. A successful replay confirms the recorded outcome even when the replacement gate fails.

From assurance/ use node run.mjs to replay. The initial node run.mjs --record uses exclusive creation to preserve previous outputs. Do not overwrite observations. New campaigns require a separate version. SHA256SUMS covers the blind freeze. RESULTS.sha256 covers observed data, report and candidate dependencies.

Import evaluate from ./index.mjs for the synchronous seven-field RC3 Report. Use detailed(retrieve) for metrics, families and ordered details with hits. The callback gets only query, passages and k. Each details index addresses the same zero-based line in cases.jsonl, rc3.json and rc4.json. paired.json gives RC4 minus RC3, including per-case coverage, first reciprocal rank and negative hit changes. Null means inapplicable. PROTOCOL.md fixes all denominators and gates.

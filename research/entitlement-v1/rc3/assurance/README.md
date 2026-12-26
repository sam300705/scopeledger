# Independent RC3 assurance

Node 24 ESM, standard library only. From research/entitlement-v1/rc3 run

    bash assurance/verify.sh

The script checks the frozen manifest, regenerates data in a disposable subdirectory, audits spans and counts, tests scoring and isolation, compares the double report, applies isolated evaluator mutations and exercises both runner exit paths. It never imports a captain implementation.

When a trusted candidate is available in an integrated checkout run

    node assurance/run.mjs ./retrieval/index.mjs

The argument resolves from the current directory. The module must export synchronous retrieve. Standard output is JSON. Exit 1 on invalid calls. Inspect scope tests before accepting a run. The accepted flag indicates structural callback validity only. A valid abstainer can have zero recall. A runner import failure is an execution failure.

For the exact protocol Report import evaluate from ./assurance/index.mjs and call evaluate(retrieve). For diagnostics use breakdown from ./assurance/breakdown.mjs. Look up zero-based indices in cases.jsonl (one JSON record per line). Diagnostics never enter the callback. SHA256SUMS anchors the raw artifacts at commit 51cade40f319229e56f14314d385bad7358ea67d. Preserve them and record corrections separately.

## Pinned lead result

To replay candidate.json separately from self-tests, with Git access to the lead history, run from rc3

    git fetch origin research/sl-rc3-lead
    bash assurance/replay.sh

The replay uses only the candidate and two required imports from lead commit 8d3574910489d2f63be463bdb4e043c74591d854, checked by byte comparison of the complete result. It does not modify the checkout outside assurance.

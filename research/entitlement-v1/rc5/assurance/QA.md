# Independent QA record

Planning pin 2668bb6eebe4f1ebdec7dc6800a249723b348272. The dispatch and both contract files were read with git show before work began. Starting commit verified by ancestry. No RC5 implementation, scores or partner files inspected before checking the remote freeze against local HEAD. The benchmark uses the earlier RC4 guards and adaptations of earlier mutation tests. Questions are new. No expected answer changes after freeze.

|Audit|Count|
|---|---:|
|Grid questions|2460|
|Directly composed AI questions|250|
|Human-authored contributions|0|
|Questions after masking grid entities and assets|373|
|Exact prompt overlap with RC3 or RC4 assurance|0|
|Families / domains|66 / 45|
|Negative / one / two / three gold|600 / 1510 / 360 / 240|
|Temporal or amendment|480|
|Identity or role|600|
|Ambiguity or missing link tagged ambiguous|300|
|Mixed language|180|

The 41 generated families have 60 cases each. The 25 individually written memo groups have ten each. Multi-evidence and negatives are disjoint. All 300 tagged ambiguous cases are negatives. The 480 temporal or amendment cases include 120 negatives. Identity or role includes 120 negatives and 180 multi. The language group includes 60 signer role and 60 temporal questions. Counts reflect overlapping tags. All 2,950 gold identities resolve to the intended exact source bytes.

## Tests

Node 24.22.3 and Python 3.12.14. Frozen suite has 40 checks including wire shape, captured writes, wrong revision, shifted byte offsets, proxies, sparse lists, excess hits, duplicate identity, unknown and withheld identity, corrupt labels, full projection, arithmetic, oracle, bootstrap and gate boundaries. 55 evaluator changes and 11 gate changes were each applied in isolation. All 66 triggered assertion failures with the expected 31 core tests executed. No survivors. A non-unique edit anchor was narrowed during mutation-runner development. The first complete campaign and repeat runs had zero survivors.

Additional results suite has ten tests covering all five sets of raw hits, paired changes and latency order statistics. Independent Buffer slicing verifies source citations separately from the TextDecoder-based corpus audit. API calls receive only query, authorized passages and k. Withheld synthetic identities were rejected on every control. No withheld text entered a measured callback.

Each candidate ran in its own process with a separate pinned Git archive of required files. The local RC5 dependency setup passed 12 model and retrieval tests before measurement. Each score uses 2,710 calls and a second complete determinism pass. A fresh process replay checks serialized scores and paired results. The browser test loads the HTML bytes offline in Chromium via Playwright and checks pagination, filtering, search, candidate switching and exact expanded evidence including the R18 quotation. No shared browser session or external service required.

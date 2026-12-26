# RC5 verification evidence

The complete bash knowledge/verify.sh ran from research/entitlement-v1/rc5 at clean local checkpoint 4193524c5b0b6641ce31a2e12a3edc88c2e0a427. It exited 0 and left the checkout clean. The handoff commit adds documentation only. Linux, CPython 3.12.14, jsonschema 4.26.0, Playwright 1.62.0, Chromium 156.0.8078.79. Container cgroup memory maximum 34,359,738,368 bytes and CPU quota 400000/100000. No network dependency.

## Executed

- python3 -B -m unittest -q passed 23 focused tests with zero failures, errors or skips. Coverage includes invalid dates, block integrity, malformed schemas, duplicate JSON keys, identity conflict, inclusive independent cutoffs, hidden targets, empty results, endpoints, duplicate references, alias isolation, conditional obligations, numeric and date conflict witnesses, historical queries, incremental invalidation and caller mutation. Resource probes cover 8,192 and 8,193 character lines, reduced exact wire ceiling and injected MemoryError. Not every possible host exhaustion state was simulated.
- python3 -B cases.py passed 1,000 unique single-document synthetic texts (20 families × 50) and 200 related scenarios (10 templates × 20). Each has an expected semantic target, output schema validation, endpoint and source checks and a replay with reverse order and duplicate delivery. 15,750 citation occurrences verified against visible UTF-8 slices. Three fresh CLI runs of the demo with hash seeds 5, 82 and 910 matched canonical output. Combined generated output digest 33482cc9b2eae6229a8d02a6d8e9faa9ee18ce3274a617b22d9b3ce6edcbd0b6. These public templates are correlated and exercise selected expectations only.
- python3 -B mutate.py checked a passing clean copy then 34 individually compiled source changes in temporary copies. Identity, dates, evidence, validation, budgets, graph endpoints, ordering, reuse and relations covered. A failed unittest run after loading the suite counts as detection, including assertion failures and test errors. Initially 33 detected. The missing deep copy survived because a fresh node was changed in the test. The stronger check mutates cached evidence attributes and citations. Final 34 detected, zero survivors.
- python3 -B browser_test.py confirmed exact packaged HTML regeneration and offline Chromium interactions at widths 320, 768 and 1280. Covered source search, both filters, history, conflicts, clarification view, keyboard activation, path endpoints, overflow and embedded markup escaping. Managed file navigation returned ERR_BLOCKED_BY_ADMINISTRATOR. Tests use the generated HTML bytes via set_content in offline browser contexts. Direct file navigation remains unverified on this machine.
- python3 -B bench.py launched a separate Python process per size. Every cold graph matched canonical full output. One document changed and the index reused n−1 fragments. Every updated result matched a new full build.

## Timings from clean run

One measurement per operation and size, wall milliseconds. Peak Linux process RSS includes workload construction, both indexing strategies and equality checks. Full excludes JSON decoding and serialization. The separate serialization column is canonical string generation. Cold and changed include copying the complete response. Each document has one organization and one obligation with no cross-document links, giving n−1 disconnected warnings. This workload does not model dense linked components.

| Documents | Request bytes | Nodes | Edges | Full ms | Serialize ms | Cold index ms | Changed ms | Peak KiB |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|100|46,755|700|900|23.19|8.37|32.80|18.15|15,036|
|1,000|471,555|7,000|9,000|350.49|82.06|778.85|375.00|48,904|
|10,000|4,764,555|70,000|90,000|5,085.49|1,725.47|9,812.13|8,277.08|375,588|

A prior 10,000-document run measured 5,379.20 ms full and 7,590.68 ms changed. Neither measurement supports a large-scale speedup claim. There is no measured browser capacity guarantee.

## Development failures resolved

Initial RC4 grid adapter failed two checks with KeyError for sections. Initialized all RC4 result groups. One prior no-warning test failed after condition evidence questions were introduced. It now asserts the specific unresolved-condition code. Chromium initially exceeded the Unix socket path length. The test uses a short /proc path to the same temporary directory. Mobile path selectors overflowed at 320 pixels. Constrained grid tracks and reran all widths. See mutation and browser notes above for other failures.

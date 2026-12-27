# RC7 Captain status

Dispatch 0217958b920eb1fe74969a24bdc1c1bca05589b5 created all three branches from audited RC6. Shared contract passed TypeScript strict checking on Node 24.

Checkpoints 1 and 2 complete. Initial work on candidate generation is available in retrieval/shortlist.mjs. Run node --test tests/recovery.test.mjs from rc7. Seven tests passed. RC6 missed four new supported paraphrases. Partial word and character matching placed all four relevant sources in the first three positions among 24 passages even with reversed ordering. A naive top-three return also produced hits on all four unsupported requests, so it must never be used as a final answer. These are public development controls only.

The pre-freeze check bash verify.sh requires the future retrieval/index.mjs and fails closed until the public port exists and passes paired controls. It is a minimum smoke test. The full development matrix, partner integration, manifest and independent study are outstanding. No RC7 candidate frozen or release approved.

3–9 in progress. Pinned two public wording splits at df2afda before changing the ranker. Implemented partial lexical and character overlap, dictionary-based concepts, year and quantity scoring, direction and dependency promotion. The shortlist can contain distractors even on unsupported queries. Each nonempty shortlist reaches inspection. The public API returns only validated selections. Scope binding rechecks access before releasing any diagnostic output. Integrated the unchanged initial Plus 1 checkpoint 4198c30 with its narrow edit-permission rule. Broader inspector coverage and freeze are pending. RC6 development checks and stored audit reproduced.

Integrated partner language 70fd784 and chain rules 0a11504 unchanged. First run of the public development wording scored 32/32 supported and 0/32 unsupported returns. First run of the second wording split scored 11/32 supported and 0/32 unsupported returns. Sixteen unsupported forms, four French actor-prefix misses and one rate beyond the shortlist accounted for the remaining cases. Both sets are now exposed development controls. The four original recovery pairs failed partner-only inspection on unsupported forms.

The Captain wrapper calls the partner on every shortlist. It adds narrow evidence checks for previously unsupported question forms, plus equivalent phrasing for allowances, remaining balances, price and permission. French question-prefix removal retries a missing permission check against the same facts. It never accepts a missing permission directly. The full scope and original bytes remain available. Rate promotion prevents duplicate quantity distractors from crowding out the conversion. A conflict test caught “may not” parsing as “may”, now corrected.

After these changes, node release/development.mjs returned every exact set on both public splits and no unsupported hits. The partner-only known-set test and composed known-set test are reported separately. These scores are not blind performance.

10–14. Completed integration at Plus 1 commit 58a8cf9d37b197508c1074d4ba237e18695e1677. No RC7 assurance material accessed. Freeze Candidate 1 at this commit with release/manifest.json SHA-256 8d39996a0e25482370273b3d265825edb1d2d6c7e6ff0c33a63ef57a60ff375b. Only independent audit and decision remain.

bash verify.sh passed 28 Captain and 18 partner tests, four original recovery pairs, 128 public split cases, partner replay, public retrieval across 160 partner pairs, offline Chromium checks and profiling. The completed partner module improved its known-set score on the second wording split from 12 to 16 out of 32. See release/development.jsonl for stage counts. Both public splits are development evidence after iteration. No blind performance or release readiness claim.

After freeze, the fresh export reproduced the manifest and public checks. All 2,880 exposed RC6 queries reached inspection. Historical recall was 174/2,160, complete linked support 0/720 and false hits 0/720. [Handoff](diagnostics/README.md) records the limitations. The candidate remains unchanged. Checkpoint 15 requires Plus 2's independent freeze and results.

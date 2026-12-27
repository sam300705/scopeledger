# RC7 Captain status

Dispatch 0217958b920eb1fe74969a24bdc1c1bca05589b5 created all three branches from audited RC6. Shared contract passed TypeScript strict checking on Node 24.

Checkpoints 1 and 2 complete. Initial work on candidate generation is available in retrieval/shortlist.mjs. Run node --test tests/recovery.test.mjs from rc7. Seven tests passed. RC6 missed four new supported paraphrases. Partial word and character matching placed all four relevant sources in the first three positions among 24 passages even with reversed ordering. A naive top-three return also produced hits on all four unsupported requests, so it must never be used as a final answer. These are public development controls only.

The pre-freeze check bash verify.sh requires the future retrieval/index.mjs and fails closed until the public port exists and passes paired controls. It is a minimum smoke test. The full development matrix, partner integration, manifest and independent study are outstanding. No RC7 candidate frozen or release approved.

3–9 in progress. Pinned two public wording splits at df2afda before changing the ranker. Implemented partial lexical and character overlap, dictionary-based concepts, year and quantity scoring, direction and dependency promotion. The shortlist can contain distractors even on unsupported queries. Each nonempty shortlist reaches inspection. The public API returns only validated selections. Scope binding rechecks access before releasing any diagnostic output. Integrated the unchanged initial Plus 1 checkpoint 4198c30 with its narrow edit-permission rule. Broader inspector coverage and freeze are pending. RC6 development checks and stored audit reproduced.

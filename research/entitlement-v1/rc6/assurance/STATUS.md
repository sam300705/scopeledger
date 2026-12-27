# Plus 2 · local checkpoints

Fetched only the assigned ref with git fetch --no-tags origin research/sl-rc6-p2. Verified git rev-parse HEAD HEAD^ against dispatch 9b3707546d90759868dfd5c0910dca733babd8dd and RC5 6f787480b1444e8fff0fa200f7d3bd9e4c829ee2. Clean start, assurance path absent. Node v24.22.3. Reviewed README, dispatch, RC3 contract and RC5 release gates. No candidate or partner data access. Protocol committed before generation.

## Corpus and scorer

From assurance run `node build.mjs && node audit.mjs`. Passed with 2,880 distinct normalized questions, 36 families, 2,160 answerable (1,440 single, 576 two-source and 144 three-source), 720 unsupported. 720 reversal pairs. 15,264 distinct source records in 2,160 scopes, seven passages per query. Every case exercised against perfect, empty, shuffled, duplicate, bad offset, foreign, unknown and contract-breaking doubles. No failed checks.

Codex composed the topics, grammar, labels and code independently. All examples are deterministic synthetic expansions. No human labels. English activity and measure tokens persist in French and Spanish. Frames, names and related cases repeat. Template cues may remain. No comparison to older private data. Leakage checks cover schema, opaque identifiers, scope membership, uniform passage count and separation of label files from runner input. This is a trusted offline evaluation, not a security sandbox.

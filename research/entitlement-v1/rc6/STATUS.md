# RC6 Captain status

**Audit complete · Hold Candidate 1.** [Final evidence and decision](audit/README.md) supersede the pending items in the checkpoint log below. Plus 2 completed all four checkpoints. The paired live replay matched all six stored runs, the report and reason counts. RC6 abstained on every question. No production change.

## Historical checkpoints

1. Dispatch 9b3707546d90759868dfd5c0910dca733babd8dd pushed to all three branches. Account execution unconfirmed.
2. Run node --test release/gate.test.mjs from this directory. 12 tests passed on synthetic counts. assess() expects rank1, rank2 and rank3 to count answerable questions by first relevant rank, baselineHits to count RC3 questions with any relevant hit and complete to count fully covered multi-passage questions. See the test fixture for all fields. This checks aggregate thresholds only. Corpus independence, raw counts, family classification and provenance still require audit.

Next checkpoint is development fixtures. No RC6 candidate or benchmark is frozen. RC5 remains on hold.

3–6. Initial development pass. Run node --test tests/*.test.mjs release/*.test.mjs from rc6. 53 passed, including 13 supported/unsupported pairs and nine RC4 controls. Ranking tests isolate selection with a double. The public port withholds hits without the real inspector. The source callback validates exact bytes against trusted originals. Bare RC3 input only supports checking relative lengths, while authorization and document origin remain caller obligations. The first Plus 1 validation checkpoint has arrived. Awaiting the complete inspector before integration.

7–9. Integrated unchanged Plus 1 through 50959b6af1045d1cc5e3da105edfba15889532d5 (checkpoint 3). Final partner verification pending. Node tests across tests/, release/ and evidence/ passed 79/79, including real inspector tests for seven matched pairs, opposed terms and amendment chains. Corrected command punctuation and notice selection after integration failures. Unsupported language still abstains.

python3 -B lab/browser.py passed six cases at 320, 390, 768 and 1280 pixels with keyboard navigation, reasons, linked evidence and suppression. Local file navigation was blocked by Chromium policy, so Playwright loaded the generated HTML with set_content in an offline context. Run node lab/build.mjs to emit the self-contained page.

node release/profile.mjs measured 500 synthetic passages with 100 different warm queries. See release/profile.json for the sample. Cold includes indexing and first retrieval after module imports. Node performs all work without subprocesses, so Linux maxRSS covers the retrieval process tree. No model weights are used. This controlled workload cannot establish production latency or benchmark quality.

10. Candidate 1 incorporates unchanged Plus 1 e3c383c05fe5e9947754cc99bdf8148fc7112441. bash check.sh passed 70 Captain tests, 23 partner tests, paired development replay, offline browser checks and the 500-passage profile. No RC6 Plus 2 content accessed. Freeze the candidate at this commit. Do not adjust the code or thresholds against independent questions.

11. Historical checks reproduced RC5 and RC4 holds. RC3 --full including RC2 and original synthetic acceptance passed after exposing the repository's TypeScript bin directory on PATH. Independent RC6 replay and raw audit pending both pins.

12. Interim decision and commercial integration plan are in release/REVIEW.md. Frozen candidate 951405045f0d46ccf28b0c87db0e108b776789b3 passed bash check.sh again. A fresh git archive passed the documented manifest and development commands. The independent evaluation is outstanding. Keep RC3 as baseline and hold substitution.

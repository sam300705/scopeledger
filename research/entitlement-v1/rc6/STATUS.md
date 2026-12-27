# RC6 Captain status

1. Dispatch 9b3707546d90759868dfd5c0910dca733babd8dd pushed to all three branches. Account execution unconfirmed.
2. Run node --test release/gate.test.mjs from this directory. 12 tests passed on synthetic counts. assess() expects rank1, rank2 and rank3 to count answerable questions by first relevant rank, baselineHits to count RC3 questions with any relevant hit and complete to count fully covered multi-passage questions. See the test fixture for all fields. This checks aggregate thresholds only. Corpus independence, raw counts, family classification and provenance still require audit.

Next checkpoint is development fixtures. No RC6 candidate or benchmark is frozen. RC5 remains on hold.

3–6. Initial development pass. Run node --test tests/*.test.mjs release/*.test.mjs from rc6. 53 passed, including 13 supported/unsupported pairs and nine RC4 controls. Ranking tests isolate selection with a double. The public port withholds hits without the real inspector. The source callback validates exact bytes against trusted originals. Bare RC3 input only supports checking relative lengths, while authorization and document origin remain caller obligations. The first Plus 1 validation checkpoint has arrived. Awaiting the complete inspector before integration.

7–9. Integrated unchanged Plus 1 through 50959b6af1045d1cc5e3da105edfba15889532d5 (checkpoint 3). Final partner verification pending. Node tests across tests/, release/ and evidence/ passed 79/79, including real inspector tests for seven matched pairs, opposed terms and amendment chains. Corrected command punctuation and notice selection after integration failures. Unsupported language still abstains.

python3 -B lab/browser.py passed six cases at 320, 390, 768 and 1280 pixels with keyboard navigation, reasons, linked evidence and suppression. Local file navigation was blocked by Chromium policy, so Playwright loaded the generated HTML with set_content in an offline context. Run node lab/build.mjs to emit the self-contained page.

node release/profile.mjs measured 500 synthetic passages with 100 different warm queries. See release/profile.json for the sample. Cold includes indexing and first retrieval after module imports. Node performs all work without subprocesses, so Linux maxRSS covers the retrieval process tree. No model weights are used. This controlled workload cannot establish production latency or benchmark quality.

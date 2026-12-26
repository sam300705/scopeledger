# Checkpoints

01–06. Protocol specified. Five initial family fixtures passed uniqueness and size checks on a representative pair.

07–12. Generated and checked all 330 rows. Duplicate query and shifted byte negative controls both rejected.

13–18. Audited 330 cases, 270 answerable, 30 joint and 60 negative. Switched shuffle indexing to scaled high bits before freeze. Corrected a hand-test false positive that used a foreign identity. All 20 tests passed. SHA256SUMS locks raw cases, protocol, generator, evaluator and initial tests. No candidate measured.

19–24. Verified all three controls, 24 tests, 15 killed mutants with no survivors, both runner paths, deterministic regeneration and the separate pinned lead replay. Candidate had 30 negative hits and zero invalid calls. See QA.md for minimized examples and LIMITATIONS.md for remaining integration scope. Prior verified checkpoints 6293c06, 27d9780 and freeze 51cade4.

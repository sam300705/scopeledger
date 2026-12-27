# RC6 Plus 1 · evidence sufficiency

Starting object 9b3707546d90759868dfd5c0910dca733babd8dd verified against origin research/sl-rc6-p1, directly above RC5 6f787480b1444e8fff0fa200f7d3bd9e4c829ee2. Fresh synthetic development only. No Plus 2 artifacts accessed. No retrieval or authorization implementation.

1. node --test validate.test.mjs passed 5 tests. Supports exact keys, overlaps, Unicode and RC3 limits. No failures. Absolute source origin is an upstream requirement.

2. node --test *.test.mjs passed 11 tests. Detected and corrected a greedy asset capture swallowing a directional recipient during parser probes. Decimal comparison uses literal canonicalization to avoid floating point collisions. Next check multi-document dependencies.

3. node --test *.test.mjs passed 16 tests. Initial temporal cases exposed greedy actor capture of effective dates and auxiliary verbs. Switched to shortest matching actor. A branch fixture reused incompatible source coordinates and correctly failed validation. Assigned distinct amendment IDs, retained overlap check and reran.

4. bash evidence/verify.sh from rc6 on Node v24.22.3 passed 23 targeted tests, zero failures or skips. Two fresh processes matched. Each ran 160 pairs in 16 families, 2,240 calls including replay, shuffled ranking and immutability. False acceptance 0/160, false rejection 0/160, exact response mismatches 0. SHA-256 of fixture/result stream 1d4e70875d3727e274f46531534d164c93316eacf4fb79481cf7a98b55856b2f. Four extra development probes exposed false acceptance after the initial pairs passed. Corrected and covered in inspect.test.mjs. See FAILURE-ANALYSIS.md for observations and limits.

Checkpoints 9b37075 base, ab9aec5 validation, abc91e9 language, 50959b6 dated chains. Final tested SHA supplied separately after verifying git ls-remote origin refs/heads/research/sl-rc6-p1. All work is under evidence/. Next step is Captain integration and whole-tree freeze, with no benchmark exchange.
